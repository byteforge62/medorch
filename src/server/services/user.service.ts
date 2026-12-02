import "server-only";

import { createHash, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";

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
  resetPasswordWithToken,
} from "@/server/repositories/user.repository";
import type { UserRole, UserStatus } from "@/generated/prisma/enums";
import { hashPassword } from "@/server/auth/password";
import { recordAudit } from "@/server/services/audit.service";
import type { PatientRegistrationInput } from "@/server/validation/user.validation";
import { prisma } from "@/server/db/prisma";
import { createAuditLog } from "@/server/repositories/audit.repository";

/* Verification and reset tokens are separate kinds with separate lifetimes, so
   each gets its own generator rather than a shared "token(options)" helper. */
const EMAIL_VERIFICATION_EXPIRY_MINUTES = 30;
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

function generatePasswordResetToken(): string {
  return randomBytes(32).toString("hex");
}

function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function getPasswordResetExpiry(): Date {
  return new Date(Date.now() + PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000);
}

/* One transport for both messages. Configuration is checked here rather than at
   module load so a missing SMTP setting only fails the send, not the whole app. */
function createMailContext() {
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_APP_PASSWORD;
  const emailFrom = process.env.EMAIL_FROM;
  const appUrl = process.env.NEXTAUTH_URL;

  if (!smtpUser || !smtpPassword || !emailFrom || !appUrl) {
    throw new Error("Email configuration is incomplete.");
  }

  return {
    transporter: nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: smtpUser, pass: smtpPassword },
    }),
    emailFrom,
    appUrl,
  };
}

async function sendVerificationEmail(
  email: string,
  name: string,
  token: string,
): Promise<void> {
  const { transporter, emailFrom, appUrl } = createMailContext();
  const verificationUrl = new URL("/verify-email", appUrl);
  verificationUrl.searchParams.set("token", token);

  await transporter.sendMail({
    from: emailFrom,
    to: email,
    subject: "Verify your MedOrch email address",
    text: [
      `Hello ${name},`,
      "",
      "Thank you for registering with MedOrch.",
      "",
      "Verify your email address using the following link:",
      verificationUrl.toString(),
      "",
      `This link expires in ${EMAIL_VERIFICATION_EXPIRY_MINUTES} minutes.`,
      "",
      "After verification, your account will remain pending",
      "until an administrator approves it.",
      "",
      "If you did not register for MedOrch, ignore this email.",
      "",
      "MedOrch Team",
    ].join("\n"),
  });
}

async function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string,
): Promise<void> {
  const { transporter, emailFrom, appUrl } = createMailContext();
  const resetUrl = new URL("/reset-password", appUrl);
  resetUrl.searchParams.set("token", token);

  await transporter.sendMail({
    from: emailFrom,
    to: email,
    subject: "Reset your MedOrch password",
    text: [
      `Hello ${name},`,
      "",
      "We received a request to reset your MedOrch password.",
      `Reset your password using this link: ${resetUrl.toString()}`,
      "",
      `This link expires in ${PASSWORD_RESET_EXPIRY_MINUTES} minutes.`,
      "If you did not request this reset, you can ignore this email.",
    ].join("\n"),
  });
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

  /* A failed SMTP call must not discard a valid registration. The account is
     already created; the user can request another verification email. */
  let emailSent = true;

  try {
    await sendVerificationEmail(user.email, user.name, token);
  } catch (error) {
    emailSent = false;
    console.error("Registration verification email failed:", error);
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

/* Approval touches both the account and its audit entry. Wrapping them in one
   transaction avoids an approved patient with no record of who approved them. */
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

/* Resend always answers "accepted", whether or not the address exists. The
   response is a delivery receipt, not an account lookup. */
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
    try {
      await sendVerificationEmail(user.email, user.name, token);
    } catch (error) {
      console.error("Resend verification email failed:", error);
    }
  }

  return { accepted: true, rateLimited: false };
}

/* Same enumeration guard as resend: a stranger cannot use this endpoint to
   learn which emails are registered. */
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

  const token = generatePasswordResetToken();
  const tokenHash = hashPasswordResetToken(token);
  const expiresAt = getPasswordResetExpiry();

  const user = await createPasswordResetToken(
    normalizedEmail,
    tokenHash,
    expiresAt,
  );

  if (user) {
    try {
      await sendPasswordResetEmail(user.email, user.name, token);
    } catch (error) {
      console.error("Failed to send password reset email:", error);
    }
  }

  return { accepted: true, rateLimited: false };
}

export async function completePasswordReset(
  token: string,
  newPassword: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return { reset: false };
  }

  const passwordHash = await hashPassword(newPassword);
  const tokenHash = hashPasswordResetToken(token);

  const reset = await resetPasswordWithToken(tokenHash, passwordHash);

  return { reset };
}
