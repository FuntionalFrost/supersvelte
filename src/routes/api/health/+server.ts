// src/routes/api/health/+server.ts
import { db } from '#lib/server/db/index.js';
import { redis } from '#lib/server/ratelimit.js';
import { sql } from 'drizzle-orm';
import { createHealthHandler } from 'yaxa-svelte/server';

export const GET = createHealthHandler({
	version: '0.0.1',
	checks: {
		db: async () => {
			try {
				await db.execute(sql`SELECT 1`);
				return { ok: true };
			} catch (err) {
				return {
					ok: false,
					detail: err instanceof Error ? err.message : 'Database unreachable'
				};
			}
		},
		redis: async () => {
			if (!redis) {
				return { ok: true, detail: 'memory-fallback' };
			}
			try {
				await redis.ping();
				return { ok: true, detail: 'upstash' };
			} catch (err) {
				return {
					ok: false,
					detail: err instanceof Error ? err.message : 'Redis unreachable'
				};
			}
		}
	}
});
