// src/lib/server/openapi.ts
import * as checkout from '../../routes/api/checkout/+server';
import * as echo from '../../routes/api/echo/+server';
import * as projects from '../../routes/api/projects/+server';
import * as projectById from '../../routes/api/projects/[id]/+server';
import * as rateLimitedTest from '../../routes/api/rate-limited-test/+server';
import * as verifyLicense from '../../routes/api/v1/verify-license/+server';
import type { GenerateOpenApiOptions } from 'yaxa-svelte/server';

export const openApiConfig: GenerateOpenApiOptions = {
	title: 'SuperSvelte API Engine',
	version: '1.0.0',
	description: 'Zero-codegen OpenAPI 3.1 endpoints built with SvelteKit and Yaxa.',
	endpoints: {
		'/api/projects': {
			GET: projects.GET,
			POST: projects.POST
		},
		'/api/projects/{id}': {
			DELETE: projectById.DELETE
		},
		'/api/checkout': {
			POST: checkout.POST
		},
		'/api/v1/verify-license': {
			POST: verifyLicense.POST
		},
		'/api/echo': {
			POST: echo.POST
		},
		'/api/rate-limited-test': {
			GET: rateLimitedTest.GET
		}
	}
};
