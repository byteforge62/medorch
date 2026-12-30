import { prisma } from "@/server/db/prisma";
import { verifyPassword } from "@/server/auth/password";
import { UserRole, UserStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { randomUUID } from "node:crypto";

export async function findUsers() {
  return prisma.user.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      approvedAt: true,
      createdAt: true,
      updatedAt: true,
      doctorProfile: {
        select: {
          id: true,
        },
      },
    },

  })
}

export async function findUserById(id: string) {
  return prisma.user.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      approvedAt: true,
      createdAt: true,
      updatedAt: true,
    }
  })
}

export async function createUserRecord(data: {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  role: UserRole;
  status?: UserStatus;
}) {
  const status: UserStatus = data.status ?? "PENDING";

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      phone: data.phone,
      role: data.role,
      status,
      approvedAt: status === "ACTIVE" ? new Date() : null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      approvedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

type CreatePatientRegistrationRecordInput = {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  tokenHash: string;
  expiresAt: Date;
};

export async function createPatientRegistrationRecord(
  input: CreatePatientRegistrationRecordInput
) {
  const patientCode = `PAT-${randomUUID().replaceAll("-", "").toUpperCase()}`;

  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      phone: input.phone,
      role: UserRole.PATIENT,
      status: UserStatus.PENDING,
      patient: {
        create: {
          patientCode,
          name: input.name,
          email: input.email,
          phone: input.phone,
        },
      },
      emailVerificationTokens: {
        create: {
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });
}


export async function verifyPatientEmail(tokenHash: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const verificationToken = await tx.emailVerificationToken.findUnique({
      where: { tokenHash },
      select: {
        userId: true,
        expiresAt: true,
        user: {
          select: {
            emailVerifiedAt: true,
          },
        },
      },
    });

    if (!verificationToken) {
      return false;
    }

    if (verificationToken.expiresAt <= new Date()) {
      await tx.emailVerificationToken.deleteMany({
        where: { tokenHash },
      });

      return false;
    }

    const consumedToken = await tx.emailVerificationToken.deleteMany({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
      },
    });

    if (consumedToken.count === 0) {
      return false;
    }

    if (!verificationToken.user.emailVerifiedAt) {
      await tx.user.update({
        where: { id: verificationToken.userId },
        data: { emailVerifiedAt: new Date() },
      });
    }

    await tx.emailVerificationToken.deleteMany({
      where: { userId: verificationToken.userId },
    });

    return true;
  });
}


export async function approvePendingPatient(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      emailVerifiedAt: true,
    },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (user.role !== UserRole.PATIENT) {
    throw new Error("USER_NOT_PATIENT");
  }

  if (user.status !== UserStatus.PENDING) {
    throw new Error("USER_NOT_PENDING");
  }

  if (!user.emailVerifiedAt) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  const update = await tx.user.updateMany({
    where: {
      id: userId,
      role: UserRole.PATIENT,
      status: UserStatus.PENDING,
      emailVerifiedAt: { not: null },
    },
    data: {
      status: UserStatus.ACTIVE,
      approvedAt: new Date(),
    },
  });

  if (update.count !== 1) {
    const currentUser = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    throw new Error(currentUser ? "USER_NOT_PENDING" : "USER_NOT_FOUND");
  }

  return tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      emailVerifiedAt: true,
      approvedAt: true,
    },
  });
}



export async function createPatientResendVerificationToken(
  email: string,
  tokenHash: string,
  expiresAt: Date,
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
      },
    });

    if (
      !user ||
      user.role !== UserRole.PATIENT ||
      user.status !== UserStatus.PENDING ||
      user.emailVerifiedAt
    ) {
      return null;
    }

    await tx.emailVerificationToken.deleteMany({
      where: { userId: user.id },
    });

    await tx.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  });
}

type VerificationRequestPurpose =
  | "EMAIL_VERIFICATION"
  | "PASSWORD_RESET"
  | "PASSWORD_RESET_ATTEMPT"
  | "LOGIN_ATTEMPT"
  | "REGISTRATION"
  | "EMAIL_VERIFICATION_TOKEN"


export async function isLoginAttemptAllowed(
  emailHash: string,
  ipHash: string,
): Promise<boolean> {
  const windowStart = new Date(Date.now() - 15 * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    const lockKeys = [
      `LOGIN_ATTEMPT:email:${emailHash}`,
      `LOGIN_ATTEMPT:ip:${ipHash}`,
    ].sort();

    for (const lockKey of lockKeys) {
      await tx.$queryRaw`
        SELECT 1 AS locked
        FROM (
          SELECT pg_advisory_xact_lock(hashtext(${lockKey})::bigint)
        ) AS lock_query
      `;
    }

    const [emailAttempts, ipAttempts] = await Promise.all([
      tx.verificationEmailRequest.count({
        where: {
          purpose: "LOGIN_ATTEMPT",
          emailHash,
          createdAt: { gte: windowStart },
        },
      }),
      tx.verificationEmailRequest.count({
        where: {
          purpose: "LOGIN_ATTEMPT",
          ipHash,
          createdAt: { gte: windowStart },
        },
      }),
    ]);

    return emailAttempts < 5 && ipAttempts < 20;
  });
}

export async function recordVerificationEmailRequest(
  emailHash: string,
  ipHash: string,
  purpose: VerificationRequestPurpose = "EMAIL_VERIFICATION"
): Promise<boolean> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - 15 * 60 * 1000);
  const cleanupBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  return prisma.$transaction(async (tx) => {
    const lockKeys = [`${purpose}:email:${emailHash}`, `${purpose}:ip:${ipHash}`].sort();

    for (const lockKey of lockKeys) {
      await tx.$queryRaw`
    SELECT 1 AS locked
    FROM (
      SELECT pg_advisory_xact_lock(hashtext(${lockKey})::bigint)
    ) AS lock_query
  `;
    }

    await tx.verificationEmailRequest.deleteMany({
      where: { createdAt: { lt: cleanupBefore } },
    });

    const [emailRequests, ipRequests] = await Promise.all([
      tx.verificationEmailRequest.count({
        where: {
          purpose,
          emailHash,
          createdAt: { gte: windowStart },
        },
      }),
      tx.verificationEmailRequest.count({
        where: {
          purpose,
          ipHash,
          createdAt: { gte: windowStart },
        },
      }),
    ]);

    const emailLimit = purpose === "LOGIN_ATTEMPT" ? 5 : 3;
    const ipLimit = purpose === "LOGIN_ATTEMPT" ? 20 : 10;

    if (emailRequests >= emailLimit || ipRequests >= ipLimit) {
      return false;
    }

    await tx.verificationEmailRequest.create({
      data: { purpose, emailHash, ipHash },
    });

    return true;
  });
}


export async function createPasswordResetToken(
  email: string,
  tokenHash: string,
  expiresAt: Date,
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    if (!user) {
      return null;
    }

    await tx.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    await tx.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return user;
  });
}


export async function resetPasswordWithOtp(
  email: string,
  code: string,
  passwordHash: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      return false;
    }

    const resetTokens = await tx.$queryRaw<
      Array<{
        id: string;
        tokenHash: string;
        expiresAt: Date;
      }>
    >`
      SELECT "id", "tokenHash", "expiresAt"
      FROM "PasswordResetToken"
      WHERE "userId" = ${user.id}
      FOR UPDATE
    `;

    const now = new Date();
    let matched = false;

    for (const resetToken of resetTokens) {
      if (resetToken.expiresAt <= now) {
        continue;
      }

      if (await verifyPassword(code, resetToken.tokenHash)) {
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Remove codes that can no longer succeed, then refuse the attempt.
      await tx.passwordResetToken.deleteMany({
        where: { userId: user.id, expiresAt: { lte: now } },
      });

      return false;
    }

    await tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        sessionVersion: {
          increment: 1,
        },
      },
    });

    await tx.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    return true;
  });
}
