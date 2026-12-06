// scripts/scaffold-resource.ts
import * as p from '@clack/prompts';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as process from 'node:process';

async function main() {
	let resource = process.argv[2]?.toLowerCase().trim();

	if (!resource) {
		p.intro('⚡ SuperSvelte — Scaffold Resource');
		const input = await p.text({
			message: 'Enter singular resource name (e.g. project, invoice, article):',
			placeholder: 'project',
			validate: (val) => {
				if (!val || !val.trim()) return 'Resource name is required';
				if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(val.trim())) {
					return 'Use alphanumeric characters starting with a letter';
				}
				return undefined;
			}
		});
		if (p.isCancel(input)) {
			p.cancel('Operation cancelled.');
			process.exit(0);
		}
		resource = input.toLowerCase().trim();
	}

	const PascalName = resource.charAt(0).toUpperCase() + resource.slice(1);
	const PluralName = resource.endsWith('s') ? resource : `${resource}s`;

	// 1. Generate Drizzle Schema
	const schemaPath = path.resolve(`src/lib/server/db/schema/${PluralName}.ts`);
	const schemaCode = `import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from '../schema';

export const ${PluralName} = pgTable('${PluralName}', {
	id: uuid('id').defaultRandom().primaryKey(),
	userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	description: text('description'),
	createdAt: timestamp('created_at').defaultNow().notNull(),
	updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export type ${PascalName} = typeof ${PluralName}.$inferSelect;
export type New${PascalName} = typeof ${PluralName}.$inferInsert;
`;

	// 2. Generate Native SvelteKit + Yaxa OpenAPI Route
	const routePath = path.resolve(`src/routes/api/${PluralName}/+server.ts`);
	const routeCode = `import { db } from '#lib/server/db/index.js';
import { ${PluralName} } from '#lib/server/db/schema/${PluralName}.js';
import { and, eq } from 'drizzle-orm';
import { requireAuth, yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

const insertSchema = z.object({
	name: z.string().min(2).max(100),
	description: z.string().optional()
});

export const GET = yaxaEndpoint({
	summary: 'List ${PluralName}',
	guards: [requireAuth()],
	handle: async ({ locals }) => {
		const items = await db
			.select()
			.from(${PluralName})
			.where(eq(${PluralName}.userId, locals.user!.id));
		return { items };
	}
});

export const POST = yaxaEndpoint({
	summary: 'Create ${resource}',
	guards: [requireAuth()],
	schema: {
		body: insertSchema
	},
	handle: async ({ body, locals }) => {
		const [created] = await db
			.insert(${PluralName})
			.values({ ...body, userId: locals.user!.id })
			.returning();
		return { item: created };
	}
});

export const DELETE = yaxaEndpoint({
	summary: 'Delete ${resource}',
	guards: [requireAuth()],
	schema: {
		query: z.object({
			id: z.string().min(1)
		})
	},
	handle: async ({ query, locals }) => {
		await db
			.delete(${PluralName})
			.where(and(eq(${PluralName}.id, query.id), eq(${PluralName}.userId, locals.user!.id)));
		return { success: true };
	}
});
`;

	fs.mkdirSync(path.dirname(schemaPath), { recursive: true });
	fs.mkdirSync(path.dirname(routePath), { recursive: true });

	fs.writeFileSync(schemaPath, schemaCode);
	fs.writeFileSync(routePath, routeCode);

	console.log(`✅ Generated Schema: ${schemaPath}`);
	console.log(`✅ Generated API Route: ${routePath}`);
}

main().catch((err) => {
	console.error('Fatal Scaffold Error:', err);
	process.exit(1);
});
