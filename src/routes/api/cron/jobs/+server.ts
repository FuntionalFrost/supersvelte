// src/routes/api/cron/jobs/+server.ts
import { CRON_SECRET } from '$app/env/private';
import { processDueJobs } from '#lib/server/queue/index.js';
import { createCronHandler } from 'yaxa-svelte/server';

export const GET = createCronHandler({
	secret: CRON_SECRET || undefined,
	tasks: {
		jobs: async () => processDueJobs(25)
	}
});

export const POST = GET;
