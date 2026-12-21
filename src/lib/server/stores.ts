// src/lib/server/stores.ts
import { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, NODE_ENV } from '$app/env/private';
import {
	createUpstashBroadcaster,
	createUpstashIdempotencyStore,
	createUpstashRateLimitStore,
	globalBroadcaster,
	MemoryIdempotencyStore,
	MemoryRateLimitStore
} from 'yaxa-svelte/server';

const isTest = process.env.NODE_ENV === 'test' || NODE_ENV === 'test';
const isUpstashConfigured = Boolean(
	!isTest &&
	UPSTASH_REDIS_REST_URL &&
	UPSTASH_REDIS_REST_TOKEN &&
	(UPSTASH_REDIS_REST_URL.startsWith('https://') || UPSTASH_REDIS_REST_URL.startsWith('http://'))
);

export const idempotencyStore = isUpstashConfigured
	? createUpstashIdempotencyStore({
			url: UPSTASH_REDIS_REST_URL,
			token: UPSTASH_REDIS_REST_TOKEN,
			prefix: 'supersvelte:idem:'
		})
	: new MemoryIdempotencyStore();

export const realtimeBroadcaster = isUpstashConfigured
	? createUpstashBroadcaster({
			url: UPSTASH_REDIS_REST_URL,
			token: UPSTASH_REDIS_REST_TOKEN,
			prefix: 'supersvelte:sse:'
		})
	: globalBroadcaster;

export const memoryRateLimitStore = new MemoryRateLimitStore();

export const upstashRateLimitStore = isUpstashConfigured
	? createUpstashRateLimitStore({
			url: UPSTASH_REDIS_REST_URL,
			token: UPSTASH_REDIS_REST_TOKEN,
			prefix: 'app:ratelimit:'
		})
	: null;

export const rateLimitStore = upstashRateLimitStore ?? memoryRateLimitStore;
