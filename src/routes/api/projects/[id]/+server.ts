// src/routes/api/projects/[id]/+server.ts
import { projectPolicy } from '#lib/server/auth/policies.js';
import { db } from '#lib/server/db/index.js';
import { invalidateProjectsCache } from '#lib/server/db/queries.js';
import { projects } from '#lib/server/db/schema.js';
import { eq } from 'drizzle-orm';
import { problemResponse, requireAuth, yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

export const DELETE = yaxaEndpoint({
	summary: 'Delete project',
	tags: ['Projects'],
	guards: [requireAuth()],
	schema: {
		params: z.object({
			id: z.string()
		})
	},
	handle: async ({ params, locals }) => {
		const user = locals.user!;
		const session = locals.session;
		const { id } = params;

		const [existing] = await db
			.select({
				id: projects.id,
				userId: projects.userId,
				organizationId: projects.organizationId
			})
			.from(projects)
			.where(eq(projects.id, id))
			.limit(1);

		if (!existing) {
			throw problemResponse({
				status: 404,
				title: 'Not Found',
				detail: 'Project not found.'
			});
		}

		await projectPolicy.authorize(
			'delete',
			{
				id: user.id,
				role: user.role,
				activeOrganizationId: session?.activeOrganizationId ?? null
			},
			existing
		);

		await db.delete(projects).where(eq(projects.id, id));
		await invalidateProjectsCache(user.id, session?.activeOrganizationId);
		return { success: true, deletedId: id };
	}
});
