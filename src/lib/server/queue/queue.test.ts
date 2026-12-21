// src/lib/server/queue/queue.test.ts
import type { RequestEvent } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', async (importOriginal) => {
	const actual = await importOriginal<typeof import('$app/env/private')>();
	return {
		...actual,
		CRON_SECRET: 'test-cron-secret'
	};
});

vi.mock('yaxa-svelte/server', async (importOriginal) => {
	const actual = await importOriginal<typeof import('yaxa-svelte/server')>();
	return {
		...actual,
		waitUntil: vi.fn()
	};
});

vi.mock('#lib/server/email.js', () => ({
	sendEmail: vi.fn().mockResolvedValue({ data: { id: 'email-1' }, error: null }),
	sendLicenseConfirmationEmail: vi.fn().mockResolvedValue({ data: { id: 'email-2' }, error: null })
}));

vi.mock('#lib/server/db/index.js', () => ({
	db: {
		insert: vi.fn(),
		update: vi.fn(),
		select: vi.fn()
	}
}));

import { db } from '#lib/server/db/index.js';
import { sendEmail } from '#lib/server/email.js';
import { waitUntil } from 'yaxa-svelte/server';
import { GET as getCronJobs } from '../../../routes/api/cron/jobs/+server';
import { enqueueJob, processJobById } from './index';

function mockInsertReturning(row: Record<string, unknown>) {
	const returning = vi.fn().mockResolvedValue([row]);
	const values = vi.fn().mockReturnValue({ returning });
	vi.mocked(db.insert).mockReturnValue({ values } as unknown as ReturnType<typeof db.insert>);
	return { values, returning };
}

function mockUpdateSequence(results: Array<Array<Record<string, unknown>>>) {
	let call = 0;
	vi.mocked(db.update).mockImplementation(() => {
		const rows = results[call++] ?? [];
		const returning = vi.fn().mockResolvedValue(rows);
		const where = vi.fn().mockReturnValue({ returning });
		const set = vi.fn().mockReturnValue({ where });
		return { set } as unknown as ReturnType<typeof db.update>;
	});
}

describe('Drizzle Postgres Job Queue', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('rejects invalid job payloads via Zod validation', async () => {
		await expect(
			enqueueJob({
				type: 'email.transactional',
				payload: { to: 'not-an-email', subject: '', template: '' }
			})
		).rejects.toThrow();
		expect(db.insert).not.toHaveBeenCalled();
	});

	it('enqueues a pending job and calls waitUntil when event is provided and due now', async () => {
		const jobRow = {
			id: 'job-1',
			type: 'analytics.sync',
			payload: { userId: 'u1', event: 'ping', timestamp: 123 },
			status: 'pending',
			attempts: 0,
			maxAttempts: 3,
			lastError: null,
			runAt: new Date(),
			startedAt: null,
			completedAt: null,
			createdAt: new Date()
		};
		mockInsertReturning(jobRow);
		mockUpdateSequence([[]]);

		const fakeEvent = {} as RequestEvent;
		const job = await enqueueJob(
			{
				type: 'analytics.sync',
				payload: { userId: 'u1', event: 'ping', timestamp: 123 }
			},
			{ event: fakeEvent }
		);

		expect(job.id).toBe('job-1');
		expect(waitUntil).toHaveBeenCalledTimes(1);
		expect(waitUntil).toHaveBeenCalledWith(fakeEvent, expect.any(Promise));
	});

	it('does not call waitUntil when runAt is scheduled in the future', async () => {
		const future = new Date(Date.now() + 60_000);
		mockInsertReturning({ id: 'job-future', status: 'pending', runAt: future });

		await enqueueJob(
			{
				type: 'analytics.sync',
				payload: { userId: 'u1', event: 'later', timestamp: 123 }
			},
			{ event: {} as RequestEvent, runAt: future }
		);

		expect(waitUntil).not.toHaveBeenCalled();
	});

	it('marks a job completed on success', async () => {
		mockUpdateSequence([
			[
				{
					id: 'job-ok',
					type: 'email.transactional',
					payload: { to: 'user@example.com', subject: 'Hi', template: '<p>Hi</p>' },
					status: 'running',
					attempts: 1,
					maxAttempts: 3
				}
			],
			[]
		]);

		const res = await processJobById('job-ok');
		expect(res).toEqual({ status: 'completed', id: 'job-ok' });
		expect(sendEmail).toHaveBeenCalledTimes(1);
	});

	it('schedules retry with backoff when attempts < maxAttempts, and marks failed when exhausted', async () => {
		vi.mocked(sendEmail).mockResolvedValueOnce({
			data: null,
			error: new Error('SMTP timeout')
		});
		mockUpdateSequence([
			[
				{
					id: 'job-retry',
					type: 'email.transactional',
					payload: { to: 'user@example.com', subject: 'Hi', template: '<p>Hi</p>' },
					status: 'running',
					attempts: 1,
					maxAttempts: 3
				}
			],
			[]
		]);

		const retryRes = await processJobById('job-retry');
		expect(retryRes).toEqual({ status: 'retried', id: 'job-retry', error: 'SMTP timeout' });

		vi.mocked(sendEmail).mockResolvedValueOnce({
			data: null,
			error: new Error('Permanent failure')
		});
		mockUpdateSequence([
			[
				{
					id: 'job-fail',
					type: 'email.transactional',
					payload: { to: 'user@example.com', subject: 'Hi', template: '<p>Hi</p>' },
					status: 'running',
					attempts: 3,
					maxAttempts: 3
				}
			],
			[]
		]);

		const failRes = await processJobById('job-fail');
		expect(failRes).toEqual({ status: 'failed', id: 'job-fail', error: 'Permanent failure' });
	});

	it('protects /api/cron/jobs with CRON_SECRET and returns 401 when unauthorized', async () => {
		const url = new URL('http://localhost:5173/api/cron/jobs');
		const res = await getCronJobs({
			request: new Request(url, { method: 'GET' }),
			url
		} as unknown as RequestEvent);

		expect(res.status).toBe(401);
	});
});
