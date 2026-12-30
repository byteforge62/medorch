import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { createAuditLog } from "@/server/repositories/audit.repository";

const confirmationSelect = {
  id: true,
  scheduleId: true,
  userId: true,
  status: true,
  note: true,
  respondedAt: true,
  remindedAt: true,
  lastActionAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
} satisfies Prisma.ScheduleConfirmationSelect;

export type confirmationRecord = Prisma.ScheduleConfirmationGetPayload<{
  select: typeof confirmationSelect;
}>;

// Assignment context is read before a response so access is checked server-side
export async function findScheduleForConfirmation(scheduleId: string) {
  return prisma.schedule.findUnique({
    where: { id: scheduleId },
    select: {
      id: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
      endTime: true,
      status: true,
      surgeonId: true,
      departmentId: true,
      staff: {
        select: {
          userId: true,
          role: true,
        },
      },
    },
  });
}

export async function findConfirmationForUser(
  scheduleId: string,
  userId: string,
) {
  return prisma.scheduleConfirmation.findUnique({
    where: {
      scheduleId_userId: { scheduleId, userId },
    },
    select: confirmationSelect,
  });
}

export async function writeConfirmationResponse(input: {
  scheduleId: string;
  userId: string;
  status: "CONFIRMED" | "REJECTED";
  note: string | null;
  actorRole: string;
  actorName: string;
  procedure: string;
  now: Date;
}) {
  return prisma.$transaction(async (tx) => {
    const confirmation = await tx.scheduleConfirmation.upsert({
      where: {
        scheduleId_userId: {
          scheduleId: input.scheduleId,
          userId: input.userId,
        },
      },
      create: {
        scheduleId: input.scheduleId,
        userId: input.userId,
        status: input.status,
        note: input.note,
        respondedAt: input.now,
        lastActionAt: input.now,
      },
      update: {
        status: input.status,
        note: input.note,
        respondedAt: input.now,
        lastActionAt: input.now,
      },
      select: confirmationSelect,
    });

    await createAuditLog(
      {
        userId: input.userId,
        action: input.status === "CONFIRMED" ? "APPROVE" : "REJECT",
        entity: "ScheduleConfirmation",
        entityId: confirmation.id,
        description:
          input.status === "CONFIRMED"
            ? `${input.actorName} confirmed availability for "${input.procedure}".`
            : `${input.actorName} rejected availability for "${input.procedure}".`,
        metadata: {
          scheduleId: input.scheduleId,
          userId: input.userId,
          status: input.status,
          role: input.actorRole,
          ...(input.note ? { note: input.note } : {}),
        },
      },
      tx,
    );

    // A rejection notifies every active administrator once, inside the same write
    if (input.status === "REJECTED") {
      const admins = await tx.user.findMany({
        where: { role: "ADMIN", status: "ACTIVE" },
        select: { id: true },
      });

      if (admins.length > 0) {
        const alerts: Prisma.AlertCreateManyInput[] = admins.map((admin) => ({
          userId: admin.id,
          scheduleId: input.scheduleId,
          type: "SCHEDULE",
          title: "Staff unavailable",
          message: `${input.actorName} marked themselves unavailable for "${input.procedure}".${
            input.note ? ` Reason: ${input.note}` : ""
          }`,
          severity: "WARNING",
        }));

        await tx.alert.createMany({ data: alerts });
      }
    }

    return confirmation;
  });
}

// Another case this person already accepted that shares the same time window
export async function findAcceptedOverlappingSchedules(input: {
  scheduleId: string;
  userId: string;
  startTime: Date;
  endTime: Date;
}) {
  return prisma.schedule.findMany({
    where: {
      id: { not: input.scheduleId },
      startTime: { lt: input.endTime },
      endTime: { gt: input.startTime },
      status: { notIn: ["CANCELLED", "COMPLETED"] },
      OR: [
        { surgeonId: input.userId },
        { staff: { some: { userId: input.userId } } },
      ],
      AND: [
        {
          OR: [
            { status: { in: ["CONFIRMED", "IN_PROGRESS"] } },
            {
              confirmations: {
                some: { userId: input.userId, status: "CONFIRMED" },
              },
            },
          ],
        },
      ],
    },
    select: {
      id: true,
      procedure: true,
      startTime: true,
      endTime: true,
    },
    orderBy: { startTime: "asc" },
  });
}

export async function findSchedulesDueForConfirmationReminder(now: Date, until: Date) {
  return prisma.schedule.findMany({
    where: {
      status: { notIn: ["COMPLETED", "CANCELLED"] },
      startTime: { gt: now, lte: until },
    },
    select: {
      id: true,
      procedure: true,
      startTime: true,
      surgeon: {
        select: { id: true, name: true, status: true },
      },
      staff: {
        select: {
          userId: true,
          user: { select: { id: true, name: true, status: true } },
        },
      },
    },
  });
}

export async function ensureConfirmation(scheduleId: string, userId: string) {
  return prisma.scheduleConfirmation.upsert({
    where: {
      scheduleId_userId: { scheduleId, userId },
    },
    create: { scheduleId, userId },
    update: {},
    select: {
      id: true,
      status: true,
      remindedAt: true,
    },
  });
}

// Conditional claim keeps the reminder one-per-schedule-and-person under races
export async function markReminderSentAndNotify(input: {
  confirmationId: string;
  scheduleId: string;
  userId: string;
  procedure: string;
  message: string;
  now: Date;
}) {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.scheduleConfirmation.updateMany({
      where: {
        id: input.confirmationId,
        status: "PENDING",
        remindedAt: null,
      },
      data: { remindedAt: input.now },
    });

    if (claimed.count !== 1) return false;

    const alert = await tx.alert.create({
      data: {
        userId: input.userId,
        scheduleId: input.scheduleId,
        type: "SCHEDULE",
        title: "Confirm your availability",
        message: input.message,
        severity: "WARNING",
      },
      select: { id: true },
    });

    await createAuditLog(
      {
        action: "UPDATE",
        entity: "ScheduleConfirmation",
        entityId: input.confirmationId,
        description: `Availability reminder sent for "${input.procedure}".`,
        metadata: {
          scheduleId: input.scheduleId,
          userId: input.userId,
          alertId: alert.id,
        },
      },
      tx,
    );

    return true;
  });
}
