// src/routes/api/echo/+server.ts
import { yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

export const POST = yaxaEndpoint({
	summary: 'Echo test',
	tags: ['Diagnostics'],
	schema: {
		body: z.object({
			message: z.string().optional()
		})
	},
	handle: async ({ body }) => {
		return {
			echo: body.message,
			length: body.message?.length ?? 0
		};
	}
});
