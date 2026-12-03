// Settings are read per send, so a gap fails that send, not module load

export type MailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
  appUrl: string;
};

export class EmailConfigurationError extends Error {
  readonly missing: readonly string[];

  constructor(message: string, missing: readonly string[] = []) {
    super(message);
    this.name = "EmailConfigurationError";
    this.missing = missing;
  }
}

const DEFAULT_SMTP_HOST = "smtp.gmail.com";
const DEFAULT_SMTP_PORT = 465;

type Env = Record<string, string | undefined>;

function read(env: Env, name: string): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]" ||
    hostname.endsWith(".local")
  );
}

function parseAbsoluteUrl(candidate: string): URL | null {
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

// Verification and reset links must reach the public site
export function resolveAppUrl(env: Env = process.env): string {
  const vercelHost =
    read(env, "VERCEL_PROJECT_PRODUCTION_URL") ?? read(env, "VERCEL_URL");

  const candidates = [
    read(env, "APP_URL"),
    read(env, "NEXTAUTH_URL"),
    read(env, "AUTH_URL"),
    vercelHost ? `https://${vercelHost}` : undefined,
  ].filter((value): value is string => Boolean(value));

  const isProduction = read(env, "NODE_ENV") === "production";
  let loopbackOrigin: string | undefined;

  for (const candidate of candidates) {
    const url = parseAbsoluteUrl(candidate);

    if (!url) continue;

    if (isLoopbackHost(url.hostname)) {
      loopbackOrigin ??= url.origin;
      continue;
    }

    return url.origin;
  }

  if (isProduction) {
    throw new EmailConfigurationError(
      loopbackOrigin
        ? `Email links would point at ${loopbackOrigin}. Set APP_URL to the public production origin.`
        : "Email links need a public application URL. Set APP_URL to the production origin.",
      ["APP_URL"],
    );
  }

  if (loopbackOrigin) {
    return loopbackOrigin;
  }

  throw new EmailConfigurationError(
    "Email links need an application URL. Set APP_URL or NEXTAUTH_URL.",
    ["APP_URL"],
  );
}

export function resolveMailConfig(env: Env = process.env): MailConfig {
  const user = read(env, "SMTP_USER");
  const password = read(env, "SMTP_APP_PASSWORD");
  const from = read(env, "EMAIL_FROM");

  const missing: string[] = [];
  if (!user) missing.push("SMTP_USER");
  if (!password) missing.push("SMTP_APP_PASSWORD");
  if (!from) missing.push("EMAIL_FROM");

  if (!user || !password || !from) {
    throw new EmailConfigurationError(
      `Email is not configured; missing ${missing.join(", ")}.`,
      missing,
    );
  }

  const port = Number(read(env, "SMTP_PORT") ?? DEFAULT_SMTP_PORT);

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new EmailConfigurationError(
      "SMTP_PORT must be a valid TCP port number.",
      ["SMTP_PORT"],
    );
  }

  return {
    host: read(env, "SMTP_HOST") ?? DEFAULT_SMTP_HOST,
    port,
    // 465 submits over implicit TLS; every other port is upgraded in-band.
    secure: port === 465,
    user,
    password,
    from,
    appUrl: resolveAppUrl(env),
  };
}

/* `MedOrch <ops@example.com>` and `ops@example.com` both name the sender. */
export function senderAddress(from: string): string {
  const angled = /<([^<>]+)>/.exec(from);
  return (angled?.[1] ?? from).trim().toLowerCase();
}

// Gmail rejects a sender the account does not own unless it is a verified alias
export function senderDiffersFromMailbox(
  from: string,
  smtpUser: string,
): boolean {
  return senderAddress(from) !== smtpUser.trim().toLowerCase();
}

export function buildActionUrl(
  appUrl: string,
  pathname: string,
  token: string,
): string {
  const url = new URL(pathname, `${appUrl}/`);
  url.searchParams.set("token", token);
  return url.toString();
}
