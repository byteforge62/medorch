import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

const databaseUrl = env('DATABASE_URL');

// Prisma 7 allows one datasource URL: migrations use the direct endpoint, the app keeps DATABASE_URL
const migrationUrl = process.env.DIRECT_URL ?? databaseUrl;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed:"tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl,
  },
});
