// src/routes/api/rate-limited-test/+server.ts
import { checkRateLimit } from '#lib/server/ratelimit.js';
import { yaxaEndpoint } from 'yaxa-svelte/server';

export const GET = yaxaEndpoint({
	summary: 'Rate limit test',
	tags: ['Diagnostics'],
	handle: async ({ request }) => {
		const forwarded = request.headers.get('x-forwarded-for');
		const ip = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';
		const result = await checkRateLimit(ip);

		return {
			message: `Allowed (${result.mode})`,
			remaining: result.remaining,
			limit: result.limit,
			reset: result.reset,
			mode: result.mode
		};
	}
});
