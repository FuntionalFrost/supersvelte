import { defineConfig } from 'drizzle-kit';

try {
	process.loadEnvFile();
} catch {
	// .env may not exist in CI or production environments
}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	dialect: 'postgresql',
	dbCredentials: { url: process.env.DATABASE_URL },
	verbose: true,
	strict: true
});
