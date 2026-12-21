// src/lib/server/auth/policies.test.ts
import { describe, expect, it } from 'vitest';
import { projectPolicy } from './policies';

describe('projectPolicy', () => {
	const personalProject = { userId: 'user-1', organizationId: null };
	const orgProject = { userId: 'user-1', organizationId: 'org-1' };

	it('allows the project owner to update and delete personal projects', async () => {
		const owner = { id: 'user-1', role: 'user', activeOrganizationId: null };
		expect(await projectPolicy.can('update', owner, personalProject)).toBe(true);
		expect(await projectPolicy.can('delete', owner, personalProject)).toBe(true);
		await expect(
			projectPolicy.authorize('delete', owner, personalProject)
		).resolves.toBeUndefined();
	});

	it('allows active organization members to manage organization projects', async () => {
		const orgMember = { id: 'user-2', role: 'member', activeOrganizationId: 'org-1' };
		expect(await projectPolicy.can('update', orgMember, orgProject)).toBe(true);
		expect(await projectPolicy.can('delete', orgMember, orgProject)).toBe(true);
	});

	it('allows admins to manage any project', async () => {
		const admin = { id: 'admin-1', role: 'admin', activeOrganizationId: null };
		expect(await projectPolicy.can('update', admin, personalProject)).toBe(true);
		expect(await projectPolicy.can('delete', admin, orgProject)).toBe(true);
	});

	it('denies unauthorized users and throws a 403 Response on authorize()', async () => {
		const outsider = { id: 'user-999', role: 'user', activeOrganizationId: 'org-2' };
		expect(await projectPolicy.can('delete', outsider, orgProject)).toBe(false);
		expect(await projectPolicy.can('delete', outsider, personalProject)).toBe(false);

		try {
			await projectPolicy.authorize('delete', outsider, personalProject);
			expect.unreachable('Expected projectPolicy.authorize to throw a 403 Response');
		} catch (err) {
			expect(err).toBeInstanceOf(Response);
			expect((err as Response).status).toBe(403);
		}
	});
});
