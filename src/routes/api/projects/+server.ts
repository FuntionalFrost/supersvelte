// src/routes/api/projects/+server.ts
import { db } from '#lib/server/db/index.js';
import { getProjects, invalidateProjectsCache } from '#lib/server/db/queries.js';
import { projects } from '#lib/server/db/schema.js';
import { idempotencyStore } from '#lib/server/stores.js';
import { requireAuth, yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

const CreateProjectInputSchema = z.object({
	name: z.string().optional(),
	slug: z.string().optional()
});

export const GET = yaxaEndpoint({
	summary: 'Get all projects for authenticated user or active organization',
	tags: ['Projects'],
	handle: async ({ locals }) => {
		const { data, source } = await getProjects(
			locals.user?.id,
			locals.session?.activeOrganizationId
		);
		return { projects: data, source };
	}
});

export const POST = yaxaEndpoint({
	summary: 'Create project',
	tags: ['Projects'],
	guards: [requireAuth()],
	idempotency: { store: idempotencyStore },
	schema: {
		body: CreateProjectInputSchema
	},
	handle: async ({ body, locals }) => {
		const user = locals.user!;
		const session = locals.session;
		const name = body.name || 'New Project';
		const slug =
			body.slug ||
			name
				.toLowerCase()
				.trim()
				.replace(/[\s\W-]+/g, '-')
				.concat('-', crypto.randomUUID().slice(0, 8));

		const [newProject] = await db
			.insert(projects)
			.values({
				name,
				slug,
				userId: user.id,
				organizationId: session?.activeOrganizationId ?? null
			})
			.returning();

		await invalidateProjectsCache(user.id, session?.activeOrganizationId);
		return { success: true, project: newProject };
	}
});
