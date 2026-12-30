import "server-only";

import { createHash, randomBytes, randomInt } from "node:crypto";

import {
  createUserRecord,
  findUserById,
  findUsers,
  createPatientRegistrationRecord,
  verifyPatientEmail,
  approvePendingPatient,
  createPatientResendVerificationToken,
  recordVerificationEmailRequest,
  createPasswordResetToken,
  resetPasswordWithOtp,
} from "@/server/repositories/user.repository";
import type { UserRole, UserStatus } from "@/generated/prisma/enums";
import { hashPassword } from "@/server/auth/password";
import { recordAudit } from "@/server/services/audit.service";
import { resolveMailConfig } from "@/server/email/mail-config";
import { passwordResetEmail } from "@/server/email/email-templates";
import {
  EMAIL_VERIFICATION_EXPIRY_MINUTES,
  createSmtpTransport,
  logMailAccepted,
  logMailFailure,
  sendVerificationEmail as sendVerificationEmailWith,
} from "@/server/email/registration-mail";
import type { PatientRegistrationInput } from "@/server/validation/user.validation";
import { prisma } from "@/server/db/prisma";
import { createAuditLog } from "@/server/repositories/audit.repository";

const PASSWORD_RESET_EXPIRY_MINUTES = 15;

function generateEmailVerificationToken(): string {
  return randomBytes(32).toString("hex");
}

function hashEmailVerificationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function getEmailVerificationExpiry(): Date {
  return new Date(
    Date.now() + EMAIL_VERIFICATION_EXPIRY_MINUTES * 60 * 1000,
  );
}

// Six digits: short enough to type, hard enough to guess under the attempt limit
function generatePasswordResetCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function getPasswordResetExpiry(): Date {
  return new Date(Date.now() + PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000);
}

async function sendVerificationEmail(
  flow: string,
  email: string,
  name: string,
  token: string,
): Promise<void> {
  const config = resolveMailConfig();

  await sendVerificationEmailWith({
    flow,
    email,
    name,
    token,
    config,
    sender: createSmtpTransport(config),
  });
}

async function sendPasswordResetEmail(
  flow: string,
  email: string,
  name: string,
  code: string,
): Promise<void> {
  const config = resolveMailConfig();
  const transporter = createSmtpTransport(config);
  const resetUrl = new URL("/reset-password", `${config.appUrl}/`);
  resetUrl.searchParams.set("email", email);

  const message = passwordResetEmail({
    name,
    code,
    url: resetUrl.toString(),
    expiryMinutes: PASSWORD_RESET_EXPIRY_MINUTES,
  });

  const info = await transporter.sendMail({
    from: config.from,
    to: email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });

  logMailAccepted(flow, email, config.appUrl, info);
}

export async function getUsers() {
  return findUsers();
}

export async function getUserById(id: string) {
  return findUserById(id);
}

export async function createUser(
  data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role: UserRole;
    status?: UserStatus;
  },
  actorUserId: string,
) {
  const passwordHash = await hashPassword(data.password);

  const user = await createUserRecord({
    name: data.name,
    email: data.email,
    passwordHash,
    phone: data.phone,
    role: data.role,
    status: data.status,
  });

  await recordAudit({
    userId: actorUserId,
    action: "CREATE",
    entity: "User",
    entityId: user.id,
    description: `User "${user.email}" was created.`,
    metadata: {
      role: user.role,
      status: user.status,
    },
  });

  return user;
}

export async function registerPatient(input: PatientRegistrationInput) {
  const passwordHash = await hashPassword(input.password);

  const token = generateEmailVerificationToken();
  const tokenHash = hashEmailVerificationToken(token);
  const expiresAt = getEmailVerificationExpiry();

  const user = await createPatientRegistrationRecord({
    name: input.name,
    email: input.email,
    passwordHash,
    phone: input.phone,
    tokenHash,
    expiresAt,
  });

  // A failed SMTP call must not discard a valid registration
  let emailSent = true;
  const flow = "registration verification email";

  try {
    await sendVerificationEmail(flow, user.email, user.name, token);
  } catch (error) {
    emailSent = false;
    logMailFailure(flow, user.email, error);
  }

  return {
    id: user.id,
    email: user.email,
    status: user.status,
    emailSent,
    message: emailSent
      ? "Registration successful. Check your email to verify your account."
      : "Registration successful, but the verification email could not be sent. Please request another verification email.",
  };
}

export async function verifyPatientEmailToken(token: string) {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return { verified: false };
  }

  const tokenHash = hashEmailVerificationToken(token);
  const verified = await verifyPatientEmail(tokenHash);

  return { verified };
}

// Approval touches both the account and its audit entry
export async function approvePatient(
  patientUserId: string,
  actorUserId: string,
) {
  return prisma.$transaction(async (tx) => {
    const patient = await approvePendingPatient(tx, patientUserId);

    await createAuditLog(
      {
        userId: actorUserId,
        action: "UPDATE",
        entity: "User",
        entityId: patient.id,
        description: `Patient "${patient.email}" was approved.`,
        metadata: {
          role: patient.role,
          status: patient.status,
          approvedAt: patient.approvedAt?.toISOString() ?? null,
        },
      },
      tx,
    );

    return patient;
  });
}

// Resend always answers "accepted", whether or not the address exists
export async function resendPatientVerificationEmail(
  email: string,
  ipAddress: string,
) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || normalizedEmail.length > 254) {
    return { accepted: true, rateLimited: false };
  }

  const emailHash = createHash("sha256")
    .update(normalizedEmail)
    .digest("hex");

  const ipHash = createHash("sha256")
    .update(ipAddress || "unknown")
    .digest("hex");

  const allowed = await recordVerificationEmailRequest(
    emailHash,
    ipHash,
    "EMAIL_VERIFICATION",
  );

  if (!allowed) {
    return {
      accepted: true,
      rateLimited: true,
    };
  }

  const token = generateEmailVerificationToken();
  const tokenHash = hashEmailVerificationToken(token);
  const expiresAt = getEmailVerificationExpiry();

  const user = await createPatientResendVerificationToken(
    normalizedEmail,
    tokenHash,
    expiresAt,
  );

  if (user) {
    const flow = "resend verification email";

    try {
      await sendVerificationEmail(flow, user.email, user.name, token);
    } catch (error) {
      logMailFailure(flow, user.email, error);
    }
  }

  return { accepted: true, rateLimited: false };
}

// Same guard as resend: this endpoint cannot probe for accounts
export async function requestPasswordReset(
  email: string,
  ipAddress: string,
) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || normalizedEmail.length > 254) {
    return { accepted: true, rateLimited: false };
  }

  const emailHash = createHash("sha256")
    .update(normalizedEmail)
    .digest("hex");

  const ipHash = createHash("sha256")
    .update(ipAddress || "unknown")
    .digest("hex");

  const allowed = await recordVerificationEmailRequest(
    emailHash,
    ipHash,
    "PASSWORD_RESET",
  );

  if (!allowed) {
    return { accepted: true, rateLimited: true };
  }

  const code = generatePasswordResetCode();
  const tokenHash = await hashPassword(code);
  const expiresAt = getPasswordResetExpiry();

  const user = await createPasswordResetToken(
    normalizedEmail,
    tokenHash,
    expiresAt,
  );

  if (user) {
    const flow = "password reset email";

    try {
      await sendPasswordResetEmail(flow, user.email, user.name, code);
    } catch (error) {
      logMailFailure(flow, user.email, error);
    }
  }

  return { accepted: true, rateLimited: false };
}

export async function completePasswordReset(
  email: string,
  code: string,
  newPassword: string,
) {
  if (!/^\d{6}$/.test(code)) {
    return { reset: false };
  }

  const passwordHash = await hashPassword(newPassword);

  const reset = await resetPasswordWithOtp(
    email.trim().toLowerCase(),
    code,
    passwordHash,
  );

  return { reset };
}
