// src/routes/test/+page.ts
import { createApiClient } from '#lib/api-client.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url, data }) => {
	const rpc = createApiClient(fetch, url.origin);

	let initialRpcStatus: string;
	let initialRpcCount = 0;

	try {
		const res = await rpc['/api/projects'].get();

		if (res.ok) {
			initialRpcStatus = '200 OK (Loaded via +page.ts)';
			initialRpcCount = res.data.projects?.length ?? 0;
		} else {
			initialRpcStatus = `Error ${res.status}: ${res.error.title}`;
		}
	} catch (err: unknown) {
		initialRpcStatus = err instanceof Error ? err.message : 'Network failure';
	}

	return {
		...data,
		rpcDiagnostics: {
			status: initialRpcStatus,
			count: initialRpcCount
		}
	};
};
