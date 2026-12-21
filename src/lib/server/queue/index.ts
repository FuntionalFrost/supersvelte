// src/lib/server/queue/index.ts
import { db } from '#lib/server/db/index.js';
import { jobs, type JobRecord } from '#lib/server/db/schema.js';
import { sendEmail, sendLicenseConfirmationEmail } from '#lib/server/email.js';
import type { RequestEvent } from '@sveltejs/kit';
import { and, asc, eq, lte, sql } from 'drizzle-orm';
import { waitUntil } from 'yaxa-svelte/server';
import { z } from 'zod';

export const jobSchemas = {
	'email.transactional': z.object({
		to: z.string().email(),
		subject: z.string().min(1),
		template: z.string().min(1)
	}),
	'email.license_confirmation': z.object({
		to: z.string().email(),
		licenseKey: z.string().min(1),
		transactionId: z.string().min(1),
		actionUrl: z.string().optional()
	}),
	'analytics.sync': z.object({
		userId: z.string().min(1),
		event: z.string().min(1),
		timestamp: z.number()
	})
} as const;

export type JobType = keyof typeof jobSchemas;

export type QueueEvent = {
	[K in JobType]: {
		type: K;
		payload: z.infer<(typeof jobSchemas)[K]>;
	};
}[JobType];

export interface EnqueueJobOptions {
	runAt?: Date;
	maxAttempts?: number;
	event?: RequestEvent;
}

export async function executeJobPayload(event: QueueEvent): Promise<void> {
	switch (event.type) {
		case 'email.transactional': {
			const result = await sendEmail({
				to: event.payload.to,
				subject: event.payload.subject,
				html: event.payload.template
			});
			if (result.error) {
				throw result.error;
			}
			return;
		}
		case 'email.license_confirmation': {
			const result = await sendLicenseConfirmationEmail(event.payload);
			if (result.error) {
				throw result.error;
			}
			return;
		}
		case 'analytics.sync': {
			console.log('[Job Queue] Analytics event synced:', event.payload);
			return;
		}
	}
}

export async function processJobById(jobId: string) {
	const [claimed] = await db
		.update(jobs)
		.set({
			status: 'running',
			attempts: sql`${jobs.attempts} + 1`,
			startedAt: new Date()
		})
		.where(and(eq(jobs.id, jobId), eq(jobs.status, 'pending')))
		.returning();

	if (!claimed) {
		return { status: 'skipped' as const };
	}

	try {
		const jobType = claimed.type as JobType;
		const schema = jobSchemas[jobType];
		if (!schema) {
			throw new Error(`Unknown job type: ${claimed.type}`);
		}
		const payload = schema.parse(claimed.payload);
		await executeJobPayload({ type: jobType, payload } as QueueEvent);

		await db
			.update(jobs)
			.set({
				status: 'completed',
				completedAt: new Date(),
				lastError: null
			})
			.where(eq(jobs.id, claimed.id));

		return { status: 'completed' as const, id: claimed.id };
	} catch (err: unknown) {
		const message = err instanceof Error ? err.message : String(err);

		if (claimed.attempts < claimed.maxAttempts) {
			const backoffMs = Math.pow(2, claimed.attempts) * 30_000;
			const nextRunAt = new Date(Date.now() + backoffMs);
			await db
				.update(jobs)
				.set({
					status: 'pending',
					runAt: nextRunAt,
					lastError: message
				})
				.where(eq(jobs.id, claimed.id));

			return { status: 'retried' as const, id: claimed.id, error: message };
		}

		await db
			.update(jobs)
			.set({
				status: 'failed',
				lastError: message
			})
			.where(eq(jobs.id, claimed.id));

		return { status: 'failed' as const, id: claimed.id, error: message };
	}
}

export async function enqueueJob(
	event: QueueEvent,
	options?: EnqueueJobOptions
): Promise<JobRecord> {
	const validatedPayload = jobSchemas[event.type].parse(event.payload);
	const runAt = options?.runAt ?? new Date();

	const [job] = await db
		.insert(jobs)
		.values({
			type: event.type,
			payload: validatedPayload as Record<string, unknown>,
			status: 'pending',
			maxAttempts: options?.maxAttempts ?? 3,
			runAt
		})
		.returning();

	if (options?.event && runAt.getTime() <= Date.now()) {
		waitUntil(options.event, processJobById(job.id));
	}

	return job;
}

export async function dispatchEvent(event: QueueEvent, requestEvent?: RequestEvent) {
	return enqueueJob(event, { event: requestEvent });
}

export async function processDueJobs(limit = 20) {
	const dueJobs = await db
		.select({ id: jobs.id })
		.from(jobs)
		.where(and(eq(jobs.status, 'pending'), lte(jobs.runAt, new Date())))
		.orderBy(asc(jobs.runAt))
		.limit(limit);

	let completed = 0;
	let retried = 0;
	let failed = 0;

	for (const job of dueJobs) {
		const res = await processJobById(job.id);
		if (res.status === 'completed') completed++;
		else if (res.status === 'retried') retried++;
		else if (res.status === 'failed') failed++;
	}

	return {
		processed: dueJobs.length,
		completed,
		retried,
		failed
	};
}
