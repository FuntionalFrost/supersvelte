// netlify/functions/cron-jobs.mts
export default async function handler() {
	const origin = (process.env.ORIGIN || process.env.URL || '').replace(/\/$/, '');

	if (!origin) {
		console.warn('[Cron] ORIGIN/URL not set; skipping /api/cron/jobs sweep.');
		return;
	}

	const headers: Record<string, string> = {};
	if (process.env.CRON_SECRET) {
		headers.Authorization = `Bearer ${process.env.CRON_SECRET}`;
	}

	const res = await fetch(`${origin}/api/cron/jobs`, {
		method: 'POST',
		headers
	});

	if (!res.ok) {
		console.error(`[Cron] /api/cron/jobs failed with status ${res.status}`);
		return;
	}

	const data = await res.json();
	console.log('[Cron] /api/cron/jobs completed:', data);
}

export const config = {
	schedule: '*/5 * * * *'
};
