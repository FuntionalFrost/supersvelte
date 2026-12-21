// src/routes/api/checkout/+server.ts
import { ORIGIN } from '$app/env/private';
import { polar } from '#lib/server/polar.js';
import { idempotencyStore } from '#lib/server/stores.js';
import { problemResponse, yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

const CheckoutInputSchema = z.object({
	productId: z.string().min(1)
});

export const POST = yaxaEndpoint({
	summary: 'Create Polar checkout session',
	tags: ['Billing'],
	idempotency: { store: idempotencyStore },
	schema: {
		body: CheckoutInputSchema
	},
	handle: async ({ body, locals, url }) => {
		const origin = ORIGIN || url.origin;

		try {
			const checkout = await polar.checkouts.create({
				products: [body.productId],
				success_url: `${origin}/welcome?checkout_id={CHECKOUT_ID}`,
				customer_email: locals.user?.email ?? undefined,
				metadata: {
					userId: locals.user?.id ?? 'anonymous'
				}
			});

			return { url: checkout.url };
		} catch (err: unknown) {
			console.error('Polar checkout session error:', err);
			const message = err instanceof Error ? err.message : 'Internal server error';
			throw problemResponse({
				status: 500,
				title: 'Checkout Session Error',
				detail: message
			});
		}
	}
});
