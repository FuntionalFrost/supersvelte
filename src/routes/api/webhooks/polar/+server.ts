// src/routes/api/webhooks/polar/+server.ts
import { POLAR_WEBHOOK_SECRET, ORIGIN } from '$app/env/private';
import { db } from '#lib/server/db/index.js';
import { customers, generateLicenseKey, purchases, user } from '#lib/server/db/schema.js';
import { sendLicenseConfirmationEmail } from '#lib/server/email.js';
import { enqueueJob } from '#lib/server/queue/index.js';
import { webhooks } from '@polar-sh/sdk/2026-10';
import type { RequestHandler } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';

interface OrderData {
	id: string;
	customer?: { id?: string; email?: string };
	email?: string;
	customerId?: string;
	customer_id?: string;
	productId?: string;
	product_id?: string;
	productPriceId?: string;
	product_price_id?: string;
	priceId?: string;
	subscriptionId?: string | null;
	subscription_id?: string | null;
	metadata?: {
		userId?: string;
		githubUsername?: string;
		[key: string]: unknown;
	};
}

interface SubscriptionData {
	id: string;
	status?: string;
	[key: string]: unknown;
}

export const POST: RequestHandler = async ({ request }) => {
	const rawBody = await request.text();
	const webhookSecret = POLAR_WEBHOOK_SECRET;

	const headers: Record<string, string> = {
		'webhook-id': request.headers.get('webhook-id') ?? '',
		'webhook-timestamp': request.headers.get('webhook-timestamp') ?? '',
		'webhook-signature': request.headers.get('webhook-signature') ?? ''
	};

	let event;
	try {
		event = await webhooks.validateEvent(rawBody, headers, webhookSecret);
	} catch (err) {
		console.error('Polar Webhook Signature Verification Failed:', err);
		return Response.json({ error: 'Invalid signature' }, { status: 400 });
	}

	// Handle lifecycle events
	switch (event.type) {
		case 'order.created': {
			const order = event.data as unknown as OrderData;
			const customerEmail = order.customer?.email ?? order.email ?? '';
			const customerId = order.customerId ?? order.customer_id ?? order.customer?.id ?? order.id;
			const productId = order.productId ?? order.product_id ?? '';
			let resolvedUserId: string | null =
				order.metadata?.userId && order.metadata.userId !== 'anonymous'
					? order.metadata.userId
					: null;

			// Fallback: If userId was not passed in checkout metadata, resolve user by email
			if (!resolvedUserId && customerEmail) {
				const [matchedUser] = await db
					.select({ id: user.id })
					.from(user)
					.where(eq(user.email, customerEmail))
					.limit(1);
				if (matchedUser) {
					resolvedUserId = matchedUser.id;
				}
			}

			// 1. Upsert Customer in Neon DB
			if (customerId && customerEmail) {
				await db
					.insert(customers)
					.values({
						customerId,
						userId: resolvedUserId,
						email: customerEmail
					})
					.onConflictDoUpdate({
						target: customers.customerId,
						set: {
							userId: resolvedUserId,
							updatedAt: new Date()
						}
					});
			}

			// 2. Idempotency check: skip duplicate key generation & email on webhook retries
			const [existingPurchase] = await db
				.select({
					transactionId: purchases.transactionId,
					licenseKey: purchases.licenseKey
				})
				.from(purchases)
				.where(eq(purchases.transactionId, order.id))
				.limit(1);

			if (existingPurchase) {
				await db
					.update(purchases)
					.set({
						status: 'active',
						...(resolvedUserId ? { userId: resolvedUserId } : {})
					})
					.where(eq(purchases.transactionId, order.id));
				break;
			}

			// 3. Generate Unique License Key & Insert New Purchase Record
			const licenseKey = generateLicenseKey();

			await db.insert(purchases).values({
				transactionId: order.id,
				customerId,
				userId: resolvedUserId,
				subscriptionId: order.subscriptionId ?? order.subscription_id ?? null,
				priceId: order.productPriceId ?? order.product_price_id ?? order.priceId ?? null,
				productId,
				licenseKey,
				status: 'active'
			});

			console.log(
				`[Polar] Order fulfilled: ${order.id} for ${customerEmail} (License: ${licenseKey})`
			);

			// 4. Send Transactional Fulfillment Email directly; enqueue durable retry on failure
			if (customerEmail) {
				const actionUrl = `${ORIGIN || 'https://supersvelte.netlify.app'}/dashboard/billing`;
				try {
					const emailRes = await sendLicenseConfirmationEmail({
						to: customerEmail,
						licenseKey,
						transactionId: order.id,
						actionUrl
					});
					if (emailRes.error) {
						throw emailRes.error;
					}
				} catch (err) {
					console.warn('[Polar] Direct fulfillment email failed, queueing durable retry:', err);
					try {
						await enqueueJob({
							type: 'email.license_confirmation',
							payload: {
								to: customerEmail,
								licenseKey,
								transactionId: order.id,
								actionUrl
							}
						});
					} catch (queueErr) {
						console.error('[Polar] Failed to enqueue retry job:', queueErr);
					}
				}
			}

			break;
		}

		case 'subscription.created':
		case 'subscription.updated': {
			const subscription = event.data as unknown as SubscriptionData;
			console.log(`[Polar] Subscription active: ${subscription.id} (${subscription.status})`);

			if (subscription.id) {
				await db
					.update(purchases)
					.set({ status: subscription.status || 'active' })
					.where(eq(purchases.subscriptionId, subscription.id));
			}
			break;
		}

		case 'subscription.revoked': {
			const subscription = event.data as unknown as SubscriptionData;
			console.log(`[Polar] Subscription revoked: ${subscription.id}`);

			if (subscription.id) {
				await db
					.update(purchases)
					.set({ status: 'revoked' })
					.where(eq(purchases.subscriptionId, subscription.id));
			}
			break;
		}

		default:
			break;
	}

	return Response.json({ received: true });
};
