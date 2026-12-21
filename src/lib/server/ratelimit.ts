// src/lib/server/ratelimit.ts
import { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, NODE_ENV } from '$app/env/private';
import { memoryRateLimitStore, upstashRateLimitStore } from '#lib/server/stores.js';
import { Redis } from '@upstash/redis';

// 1. Verify URL is an HTTP/HTTPS endpoint (Not redis://)
const url = UPSTASH_REDIS_REST_URL;
const token = UPSTASH_REDIS_REST_TOKEN;
const isUpstashConfigured = Boolean(
	url && token && (url.startsWith('https://') || url.startsWith('http://'))
);

// 2. Safely initialize Redis client (used by project cache & /api/health)
export const redis = isUpstashConfigured
	? new Redis({
			url: url!,
			token: token!
		})
	: null;

export async function checkRateLimit(ip: string) {
	// Bypass rate limiting during automated test execution
	if (process.env.NODE_ENV === 'test' || NODE_ENV === 'test') {
		return {
			success: true,
			limit: 1000,
			remaining: 1000,
			reset: 0,
			mode: 'Test Bypass'
		};
	}

	// --- MODE A: Live Upstash Redis Cloud ---
	if (upstashRateLimitStore) {
		try {
			const limit = 5;
			const result = await upstashRateLimitStore.consume(ip, limit, 10_000);
			console.log(
				`[RateLimiter] Upstash Cloud -> IP: ${ip}, Success: ${result.allowed}, Remaining: ${result.remaining}`
			);
			return {
				success: result.allowed,
				limit,
				remaining: result.remaining,
				reset: result.resetAt,
				mode: 'Upstash Redis (Cloud)'
			};
		} catch (err) {
			console.error('[RateLimiter] Upstash Redis Error, falling back to local memory:', err);
		}
	}

	// --- MODE B: Active In-Memory Store (30 requests / 10 sec for local dev) ---
	const limit = 30;
	const result = memoryRateLimitStore.consume(ip, limit, 10_000);

	console.log(
		`[RateLimiter] In-Memory -> IP: ${ip}, Remaining: ${result.remaining}/${limit}, Allowed: ${result.allowed}`
	);

	return {
		success: result.allowed,
		limit,
		remaining: result.remaining,
		reset: result.resetAt,
		mode: isUpstashConfigured ? 'In-Memory Fallback (Upstash Error)' : 'In-Memory (No Upstash Keys)'
	};
}
