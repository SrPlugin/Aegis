import process from 'node:process';
import { defineConfig } from 'drizzle-kit';

process.loadEnvFile();
export default defineConfig({
	schema: './src/core/database/schemas/main/**/*.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: process.env.POSTGRES_URL!,
	},
});
