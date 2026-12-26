import nodemailer, { type Transporter } from "nodemailer";

import {
  buildActionUrl,
  senderAddress,
  senderDiffersFromMailbox,
  type MailConfig,
} from "@/server/email/mail-config";
import { verificationEmail } from "@/server/email/email-templates";

export const EMAIL_VERIFICATION_EXPIRY_MINUTES = 30;

// Anything with sendMail works: the real SMTP transporter, or a local stub in tests
export type MailSender = Pick<Transporter, "sendMail">;

let senderMismatchLogged = false;

// Built per send so a missing setting fails that send with the variable names
export function createSmtpTransport(config: MailConfig): Transporter {
  if (
    config.host.endsWith("gmail.com") &&
    senderDiffersFromMailbox(config.from, config.user) &&
    !senderMismatchLogged
  ) {
    senderMismatchLogged = true;
    console.warn(
      "[email] EMAIL_FROM is not the authenticated SMTP mailbox; Gmail rejects senders the account does not own unless the address is a verified alias.",
      { host: config.host, sender: senderAddress(config.from) },
    );
  }

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.password },
    // Bounded timeouts so a hung SMTP handshake cannot outlive the invocation
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

function maskEmail(address: string): string {
  const [local, domain] = address.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

// Logs the fix an operator needs, never the token, link or credentials
export function logMailFailure(
  flow: string,
  recipient: string,
  error: unknown,
): void {
  if (error instanceof Error && "missing" in error) {
    const configError = error as Error & { missing?: readonly string[] };
    console.error(`[email] ${flow} was not sent: configuration problem.`, {
      flow,
      missing: configError.missing,
      reason: configError.message,
    });
    return;
  }

  const detail = error as {
    code?: string;
    responseCode?: number;
    command?: string;
    message?: string;
  };

  console.error(`[email] ${flow} was not sent.`, {
    flow,
    recipient: maskEmail(recipient),
    code: detail?.code,
    responseCode: detail?.responseCode,
    command: detail?.command,
    message: detail?.message,
  });
}

// The server-side receipt: the SMTP server took responsibility for the message
export function logMailAccepted(
  flow: string,
  recipient: string,
  appUrl: string,
  info: unknown,
): void {
  const result = info as {
    messageId?: string;
    accepted?: unknown[];
    rejected?: unknown[];
  };

  console.log(`[email] ${flow} accepted by the mail server.`, {
    flow,
    recipient: maskEmail(recipient),
    linkHost: new URL(appUrl).host,
    messageId: result?.messageId,
    accepted: result?.accepted?.length ?? 0,
    rejected: result?.rejected?.length ?? 0,
  });
}

export async function sendVerificationEmail({
  flow,
  email,
  name,
  token,
  config,
  sender,
}: {
  flow: string;
  email: string;
  name: string;
  token: string;
  config: MailConfig;
  sender: MailSender;
}): Promise<void> {
  const verificationUrl = buildActionUrl(config.appUrl, "/verify-email", token);
  const message = verificationEmail({
    name,
    url: verificationUrl,
    expiryMinutes: EMAIL_VERIFICATION_EXPIRY_MINUTES,
  });

  const info = await sender.sendMail({
    from: config.from,
    to: email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });

  logMailAccepted(flow, email, config.appUrl, info);
}
