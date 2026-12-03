import "server-only";

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

import { resolvePoolSettings } from "@/server/db/pool";

// In development Next re-evaluates modules on every hot reload
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// `next build` imports this module while collecting page data, so the build image may lack DATABASE_URL
const BUILD_PLACEHOLDER =
  "postgresql://database-url-not-configured.invalid:5432/unset";

const configuredConnectionString = process.env.DATABASE_URL?.trim();

const connectionString =
  configuredConnectionString ||
  (process.env.NEXT_PHASE === "phase-production-build"
    ? BUILD_PLACEHOLDER
    : undefined);

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Configure the PostgreSQL connection string for this environment.",
  );
}

// Size the pool by endpoint: a direct Neon connection gets one slot per instance
const adapter = new PrismaPg({
  connectionString,
  ...resolvePoolSettings(connectionString),
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}