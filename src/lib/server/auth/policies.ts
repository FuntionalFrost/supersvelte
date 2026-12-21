// src/lib/server/auth/policies.ts
import { definePolicy } from 'yaxa-svelte/server';

export interface ProjectActor {
	id: string;
	role?: string | null;
	activeOrganizationId?: string | null;
}

export interface ProjectResource {
	userId: string | null;
	organizationId: string | null;
}

function canManageProject(actor: ProjectActor, project: ProjectResource): boolean {
	if (actor.role === 'admin') {
		return true;
	}
	if (actor.activeOrganizationId) {
		return project.organizationId === actor.activeOrganizationId;
	}
	return project.userId === actor.id;
}

export const projectPolicy = definePolicy<ProjectActor, ProjectResource>({
	update: canManageProject,
	delete: canManageProject
});
