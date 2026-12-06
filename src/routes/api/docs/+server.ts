// src/routes/api/docs/+server.ts
import { openApiConfig } from '#lib/server/openapi.js';
import { createApiDocsHandler } from 'yaxa-svelte/server';

export const GET = createApiDocsHandler({
	...openApiConfig,
	theme: 'scalar'
});
