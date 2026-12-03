import assert from "node:assert/strict";
import test from "node:test";

import {
  EmailConfigurationError,
  buildActionUrl,
  resolveAppUrl,
  resolveMailConfig,
  senderAddress,
  senderDiffersFromMailbox,
} from "../../src/server/email/mail-config";

const base = {
  SMTP_USER: "ops@example.com",
  SMTP_APP_PASSWORD: "app-password",
  EMAIL_FROM: "MedOrch <ops@example.com>",
  APP_URL: "https://medorch.example.com",
};

test("resolveMailConfig reads every SMTP setting", () => {
  const config = resolveMailConfig({ ...base, NODE_ENV: "production" });

  assert.equal(config.host, "smtp.gmail.com");
  assert.equal(config.port, 465);
  assert.equal(config.secure, true);
  assert.equal(config.user, "ops@example.com");
  assert.equal(config.from, "MedOrch <ops@example.com>");
  assert.equal(config.appUrl, "https://medorch.example.com");
});

test("resolveMailConfig names every missing variable without echoing values", () => {
  assert.throws(
    () => resolveMailConfig({ APP_URL: base.APP_URL }),
    (error: unknown) => {
      assert.ok(error instanceof EmailConfigurationError);
      assert.deepEqual(error.missing, [
        "SMTP_USER",
        "SMTP_APP_PASSWORD",
        "EMAIL_FROM",
      ]);
      assert.match(error.message, /SMTP_USER, SMTP_APP_PASSWORD, EMAIL_FROM/);
      assert.doesNotMatch(error.message, /ops@example\.com/);
      return true;
    },
  );
});

test("resolveMailConfig honours a custom host and port", () => {
  const config = resolveMailConfig({
    ...base,
    SMTP_HOST: "smtp.eu.mailgun.org",
    SMTP_PORT: "587",
    NODE_ENV: "production",
  });

  assert.equal(config.host, "smtp.eu.mailgun.org");
  assert.equal(config.port, 587);
  assert.equal(config.secure, false);
});

test("resolveMailConfig rejects a port that is not a number", () => {
  assert.throws(
    () => resolveMailConfig({ ...base, SMTP_PORT: "smtp" }),
    /SMTP_PORT/,
  );
});

test("resolveAppUrl rejects a loopback origin in production", () => {
  assert.throws(
    () =>
      resolveAppUrl({
        NODE_ENV: "production",
        NEXTAUTH_URL: "http://localhost:3000",
      }),
    /Set APP_URL/,
  );
});

test("resolveAppUrl ignores a stale loopback value when Vercel supplies the host", () => {
  const appUrl = resolveAppUrl({
    NODE_ENV: "production",
    NEXTAUTH_URL: "http://localhost:3000",
    VERCEL_PROJECT_PRODUCTION_URL: "medorch.vercel.app",
    VERCEL_URL: "medorch-preview-123.vercel.app",
  });

  assert.equal(appUrl, "https://medorch.vercel.app");
});

test("resolveAppUrl prefers APP_URL over the other sources", () => {
  const appUrl = resolveAppUrl({
    NODE_ENV: "production",
    APP_URL: "https://app.medorch.example/rotating-path",
    NEXTAUTH_URL: "https://other.example",
  });

  assert.equal(appUrl, "https://app.medorch.example");
});

test("resolveAppUrl keeps the local origin during development", () => {
  assert.equal(
    resolveAppUrl({ NODE_ENV: "development", NEXTAUTH_URL: "http://localhost:3000" }),
    "http://localhost:3000",
  );
});

test("senderAddress normalises display-name senders", () => {
  assert.equal(senderAddress("MedOrch <Ops@Example.com>"), "ops@example.com");
  assert.equal(senderAddress("ops@example.com"), "ops@example.com");
});

test("senderDiffersFromMailbox flags a sender the mailbox does not own", () => {
  assert.equal(
    senderDiffersFromMailbox("MedOrch <onboarding@resend.dev>", "ops@example.com"),
    true,
  );
  assert.equal(
    senderDiffersFromMailbox("MedOrch <ops@example.com>", "ops@example.com"),
    false,
  );
});

test("buildActionUrl places the token on the public origin", () => {
  const url = buildActionUrl("https://medorch.example.com", "/verify-email", "abc123");

  assert.equal(url, "https://medorch.example.com/verify-email?token=abc123");
});
