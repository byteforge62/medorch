import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";

import nodemailer from "nodemailer";

import { resolveMailConfig } from "../../src/server/email/mail-config";
import { logMailFailure, sendVerificationEmail } from "../../src/server/email/registration-mail";

const productionEnv = {
  NODE_ENV: "production",
  APP_URL: "https://medorch.vercel.app",
  SMTP_USER: "ops@example.com",
  SMTP_APP_PASSWORD: "app-password",
  EMAIL_FROM: "MedOrch <ops@example.com>",
};

// Nodemailer's own stream transport: builds the real message, never opens a socket
function stubTransport() {
  const transport = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: "unix",
  });

  let delivered: string | undefined;

  return {
    sender: {
      sendMail: async (message: Parameters<typeof transport.sendMail>[0]) => {
        const info = await transport.sendMail(message);
        delivered = String(info.message);
        return info;
      },
    },
    // Quoted-printable wraps long lines and escapes '=' as '=3D'
    message: () =>
      (delivered ?? "").replace(/=\r?\n/g, "").replace(/=3D/g, "="),
  };
}

function captureConsole() {
  const lines: string[] = [];
  const render = (args: unknown[]) =>
    args
      .map((arg) => (typeof arg === "string" ? arg : JSON.stringify(arg)))
      .join(" ");

  const originalLog = console.log;
  const originalError = console.error;

  console.log = (...args: unknown[]) => lines.push(render(args));
  console.error = (...args: unknown[]) => lines.push(render(args));

  return {
    lines,
    restore: () => {
      console.log = originalLog;
      console.error = originalError;
    },
  };
}

test("registration verification email links to the production origin", async () => {
  const config = resolveMailConfig(productionEnv);
  const token = randomBytes(32).toString("hex");
  const stub = stubTransport();
  const captured = captureConsole();

  try {
    await sendVerificationEmail({
      flow: "registration verification email",
      email: "patient@example.com",
      name: "Sam Patel",
      token,
      config,
      sender: stub.sender,
    });
  } finally {
    captured.restore();
  }

  assert.equal(config.appUrl, "https://medorch.vercel.app");

  const message = stub.message();
  assert.match(message, /^To: patient@example\.com$/m);
  assert.match(message, /^From: MedOrch <ops@example\.com>$/m);
  assert.match(message, /^Subject: Verify your MedOrch email address$/m);
  assert.ok(
    message.includes(
      `https://medorch.vercel.app/verify-email?token=${token}`,
    ),
    "the body carries the tokenised link on the configured origin",
  );
  assert.match(message, /expires in 30 minutes/);
});

test("success log names the flow and host but never the token or link", async () => {
  const config = resolveMailConfig(productionEnv);
  const token = randomBytes(32).toString("hex");
  const stub = stubTransport();
  const captured = captureConsole();

  try {
    await sendVerificationEmail({
      flow: "registration verification email",
      email: "patient@example.com",
      name: "Sam Patel",
      token,
      config,
      sender: stub.sender,
    });
  } finally {
    captured.restore();
  }

  assert.equal(captured.lines.length, 1);

  const [line] = captured.lines;
  assert.match(line, /\[email\] registration verification email accepted/);
  assert.match(line, /"linkHost":"medorch\.vercel\.app"/);
  assert.match(line, /"recipient":"p\*\*\*@example\.com"/);
  assert.match(line, /"messageId":"</);

  for (const leaked of [token, "token=", "/verify-email", "https://"]) {
    assert.ok(
      !line.includes(leaked),
      `log line must not contain ${leaked.slice(0, 20)}`,
    );
  }
});

test("failure log keeps the token and link out of the output", async () => {
  const config = resolveMailConfig(productionEnv);
  const token = randomBytes(32).toString("hex");
  const captured = captureConsole();

  // Mirrors registerPatient: a send that fails is caught and logged, not rethrown
  try {
    await sendVerificationEmail({
      flow: "registration verification email",
      email: "patient@example.com",
      name: "Sam Patel",
      token,
      config,
      sender: {
        sendMail: async () => {
          throw Object.assign(new Error("Message failed"), {
            code: "EENVELOPE",
            responseCode: 550,
            command: "MAIL FROM",
          });
        },
      },
    }).catch((error: unknown) => {
      logMailFailure("registration verification email", "patient@example.com", error);
    });
  } finally {
    captured.restore();
  }

  assert.equal(captured.lines.length, 1);

  const [line] = captured.lines;
  assert.match(line, /\[email\] registration verification email was not sent\./);
  assert.match(line, /"responseCode":550/);
  assert.match(line, /"recipient":"p\*\*\*@example\.com"/);

  for (const leaked of [token, "token=", "/verify-email", "https://"]) {
    assert.ok(
      !line.includes(leaked),
      `failure log must not contain ${leaked.slice(0, 20)}`,
    );
  }
});
