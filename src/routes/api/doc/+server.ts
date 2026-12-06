// src/routes/api/doc/+server.ts
import { openApiConfig } from '#lib/server/openapi.js';
import type { RequestHandler } from '@sveltejs/kit';
import { generateOpenApiSpec } from 'yaxa-svelte/server';

export const GET: RequestHandler = () => {
	return Response.json(generateOpenApiSpec(openApiConfig));
};
