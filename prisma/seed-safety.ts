export type SeedMode = "development" | "production";

export type SeedWriteDecision =
  | { action: "create" }
  | { action: "reuse"; update: boolean }
  | { action: "conflict" };

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const TERMINAL_SCHEDULE_STATUSES = new Set(["CANCELLED", "COMPLETED"]);

/**
 * Production never rewrites a row it did not create; development keeps the
 * upsert semantics that `npm run dev` depends on.
 */
export function planSeedWrite(input: {
  mode: SeedMode;
  existingId?: string | null;
  expectedId: string;
  allowForeignId?: boolean;
}): SeedWriteDecision {
  const { mode, existingId, expectedId, allowForeignId = false } = input;

  if (!existingId) return { action: "create" };
  if (mode === "production") return { action: "reuse", update: false };
  if (existingId !== expectedId && !allowForeignId) return { action: "conflict" };

  return { action: "reuse", update: true };
}

export type ScheduleSlot = {
  id: string;
  patientId: string;
  otRoomId: string;
  surgeonId: string;
  startTime: Date;
  endTime: Date;
  status: string;
};

// Half-open intervals, mirroring the btree_gist exclusion constraints
export function schedulesOverlap(
  left: Pick<ScheduleSlot, "startTime" | "endTime">,
  right: Pick<ScheduleSlot, "startTime" | "endTime">,
) {
  return (
    left.startTime.getTime() < right.endTime.getTime() &&
    right.startTime.getTime() < left.endTime.getTime()
  );
}

export function findScheduleConflicts(
  candidate: ScheduleSlot,
  others: ScheduleSlot[],
): ScheduleSlot[] {
  if (TERMINAL_SCHEDULE_STATUSES.has(candidate.status)) return [];

  return others.filter(
    (other) =>
      other.id !== candidate.id &&
      !TERMINAL_SCHEDULE_STATUSES.has(other.status) &&
      schedulesOverlap(candidate, other) &&
      (other.otRoomId === candidate.otRoomId ||
        other.surgeonId === candidate.surgeonId ||
        other.patientId === candidate.patientId),
  );
}

export function isProductionSeedConfirmed(value: string | undefined) {
  const normalised = value?.trim().toLowerCase();

  return normalised === "1" || normalised === "true" || normalised === "yes";
}

export function isDryRunRequested(value: string | undefined) {
  return isProductionSeedConfirmed(value);
}

// Demo refresh runs on Vercel production builds, or when explicitly requested.
export function shouldRefreshDemoData(
  env: Record<string, string | undefined> = process.env,
) {
  if (isProductionSeedConfirmed(env.SEED_REFRESH_DYNAMIC)) return true;

  return env.VERCEL === "1" && env.VERCEL_ENV === "production";
}

// Missing demo config skips the postbuild refresh instead of failing a deploy.
export function demoRefreshConfigWarning(
  env: Record<string, string | undefined> = process.env,
) {
  const password = env.DEMO_SEED_PASSWORD;

  if (!password || !password.trim()) {
    return "DEMO_SEED_PASSWORD is not set";
  }

  if (password.length < 12) {
    return "DEMO_SEED_PASSWORD must be at least 12 characters";
  }

  return null;
}

export type DatabaseTarget = { host: string; database: string };

/**
 * Refuses a connection that cannot be the intended production database. The
 * message never echoes the URL because it carries credentials.
 */
export function assertSeedDatabaseTarget(
  url: string | undefined,
  options: { mode: SeedMode; expectedHost?: string },
): DatabaseTarget {
  if (!url) throw new Error("DATABASE_URL is not configured.");

  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new Error("DATABASE_URL is not a valid connection string.");
  }

  const host = parsed.hostname;
  const database = parsed.pathname.replace(/^\//, "");

  if (!database) throw new Error("DATABASE_URL does not name a database.");

  if (url === process.env.TEST_DATABASE_URL || /_test$/.test(database)) {
    throw new Error("Refusing to seed a test database.");
  }

  if (options.mode === "production" && LOOPBACK_HOSTS.has(host)) {
    throw new Error(
      `Refusing to seed production against loopback host "${host}".`,
    );
  }

  const expected = options.expectedHost?.trim();

  if (expected && expected !== host) {
    throw new Error(
      `Refusing to seed: DATABASE_URL host "${host}" does not match SEED_EXPECTED_HOST "${expected}".`,
    );
  }

  return { host, database };
}
