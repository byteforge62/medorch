export type PoolSettings = {
  max: number;
  connectionTimeoutMillis: number;
  idleTimeoutMillis: number;
};

const DEFAULT_POOLED_MAX = 10;
const DEFAULT_DIRECT_MAX = 1;
const CONNECTION_TIMEOUT_MILLIS = 10_000;
// Idle connections are released so an idle instance stops holding a slot
const IDLE_TIMEOUT_MILLIS = 10_000;

export function isPooledConnection(connectionString: string): boolean {
  try {
    const url = new URL(connectionString);

    return url.port === "6543" || url.hostname.includes("-pooler");
  } catch {
    return false;
  }
}

export function resolvePoolSettings(
  connectionString: string,
  env: Record<string, string | undefined> = process.env,
): PoolSettings {
  const configured = env.DATABASE_POOL_MAX?.trim();

  const settings = {
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MILLIS,
    idleTimeoutMillis: IDLE_TIMEOUT_MILLIS,
  };

  if (configured) {
    const max = Number(configured);

    if (!Number.isInteger(max) || max < 1 || max > 50) {
      throw new Error(
        "DATABASE_POOL_MAX must be an integer between 1 and 50.",
      );
    }

    return { ...settings, max };
  }

  return {
    ...settings,
    max: isPooledConnection(connectionString)
      ? DEFAULT_POOLED_MAX
      : DEFAULT_DIRECT_MAX,
  };
}
