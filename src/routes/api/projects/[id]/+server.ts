// src/routes/api/projects/[id]/+server.ts
import { db } from '#lib/server/db/index.js';
import { invalidateProjectsCache } from '#lib/server/db/queries.js';
import { projects } from '#lib/server/db/schema.js';
import { and, eq } from 'drizzle-orm';
import { requireAuth, yaxaEndpoint } from 'yaxa-svelte/server';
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

		// Ensure user only deletes their own project or active organization's project
		const whereClause = session?.activeOrganizationId
			? and(eq(projects.id, id), eq(projects.organizationId, session.activeOrganizationId))
			: and(eq(projects.id, id), eq(projects.userId, user.id));

		await db.delete(projects).where(whereClause);
		await invalidateProjectsCache(user.id, session?.activeOrganizationId);
		return { success: true, deletedId: id };
	}
});
