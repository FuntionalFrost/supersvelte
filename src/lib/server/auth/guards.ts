// src/lib/server/auth/guards.ts
import { hasPlanAccess } from '#lib/server/db/queries.js';
import { createProblemDetails, type Guard } from 'yaxa-svelte/server';

export type PlanTier = 'standard' | 'pro';

export function requirePlan(requiredPlan: PlanTier): Guard {
	return async (event) => {
		const user = event.locals.user;

		if (!user?.id) {
			return createProblemDetails({
				status: 401,
				title: 'Unauthorized',
				detail: 'Authentication required.'
			});
		}

		const hasAccess = await hasPlanAccess(user, requiredPlan);

		if (!hasAccess) {
			return createProblemDetails({
				status: 403,
				title: 'Upgrade Required',
				detail: `This feature requires a ${requiredPlan.toUpperCase()} license.`,
				requiredPlan
			});
		}
	};
}
