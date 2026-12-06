// src/lib/api-client.ts
import { createApiClient as createYaxaApiClient } from 'yaxa-svelte';

export type AppApi = {
	'/api/projects': typeof import('../routes/api/projects/+server');
	'/api/projects/[id]': typeof import('../routes/api/projects/[id]/+server');
	'/api/checkout': typeof import('../routes/api/checkout/+server');
	'/api/v1/verify-license': typeof import('../routes/api/v1/verify-license/+server');
	'/api/echo': typeof import('../routes/api/echo/+server');
	'/api/rate-limited-test': typeof import('../routes/api/rate-limited-test/+server');
};

/**
 * Creates a typed Yaxa + SvelteKit RPC client instance.
 * @param customFetch Pass `event.fetch` when calling from SvelteKit loaders or actions.
 * @param origin Pass `event.url.origin` if calling during SSR.
 */
export function createApiClient(customFetch?: typeof fetch, origin?: string) {
	const baseUrl =
		origin ??
		(typeof window !== 'undefined'
			? window.location.origin
			: process.env.ORIGIN || 'http://localhost:5173');

	return createYaxaApiClient<AppApi>({ baseUrl, fetch: customFetch });
}

// Default client-side RPC instance (browser only)
export const client = createApiClient();
