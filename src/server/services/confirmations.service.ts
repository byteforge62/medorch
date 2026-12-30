import {
  CONFIRMATION_REMINDER_WINDOW_MS,
  getConfirmationCooldownRemainingMs,
  isTerminalScheduleStatus,
} from "@/lib/schedules/confirmation";
import {
  ensureConfirmation,
  findAcceptedOverlappingSchedules,
  findConfirmationForUser,
  findScheduleForConfirmation,
  findSchedulesDueForConfirmationReminder,
  markReminderSentAndNotify,
  writeConfirmationResponse,
} from "@/server/repositories/confirmations.repository";
import { findUserById } from "@/server/repositories/user.repository";
import { getDoctorDepartmentId } from "@/server/services/doctor.service";

export type ConfirmationOverlap = {
  id: string;
  procedure: string;
  startTime: Date;
  endTime: Date;
};

export class ConfirmationOverlapError extends Error {
  conflicts: ConfirmationOverlap[];

  constructor(conflicts: ConfirmationOverlap[]) {
    super("CONFIRMATION_OVERLAP");
    this.name = "ConfirmationOverlapError";
    this.conflicts = conflicts;
  }
}

export class ConfirmationCooldownError extends Error {
  retryAfterMinutes: number;

  constructor(retryAfterMinutes: number) {
    super("CONFIRMATION_COOLDOWN");
    this.name = "ConfirmationCooldownError";
    this.retryAfterMinutes = retryAfterMinutes;
  }
}

function formatReminderSlot(startTime: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(startTime);
}

export async function respondToScheduleConfirmation(input: {
  scheduleId: string;
  userId: string;
  status: "CONFIRMED" | "REJECTED";
  note?: string;
}) {
  const schedule = await findScheduleForConfirmation(input.scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  const staffAssignment = schedule.staff.find(
    (assignment) => assignment.userId === input.userId,
  );
  const actorRole =
    schedule.surgeonId === input.userId
      ? "SURGEON"
      : (staffAssignment?.role ?? null);

  if (!actorRole) {
    throw new Error("NOT_ASSIGNED_TO_SCHEDULE");
  }

  // A doctor only responds to cases inside their own department
  const doctorDepartmentId = await getDoctorDepartmentId(input.userId);

  if (doctorDepartmentId && schedule.departmentId !== doctorDepartmentId) {
    throw new Error("NOT_ASSIGNED_TO_SCHEDULE");
  }

  if (isTerminalScheduleStatus(schedule.status)) {
    throw new Error("SCHEDULE_CLOSED");
  }

  const existing = await findConfirmationForUser(schedule.id, input.userId);

  // Repeating the same answer is a no-op: no write, no audit, no alert
  if (existing && existing.status === input.status) {
    return { confirmation: existing, changed: false };
  }

  // Accepting a case that overlaps an already accepted case is not allowed
  if (input.status === "CONFIRMED") {
    const overlapping = await findAcceptedOverlappingSchedules({
      scheduleId: schedule.id,
      userId: input.userId,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
    });

    if (overlapping.length > 0) {
      throw new ConfirmationOverlapError(overlapping);
    }
  }

  const now = new Date();

  // Changing a submitted answer waits out the cooldown to prevent write churn
  if (existing && existing.status !== "PENDING") {
    const remaining = getConfirmationCooldownRemainingMs(
      existing.lastActionAt,
      now,
    );

    if (remaining > 0) {
      throw new ConfirmationCooldownError(Math.ceil(remaining / 60_000));
    }
  }

  const actor = await findUserById(input.userId);
  const actorName = actor?.name ?? actor?.email ?? "Staff member";

  const confirmation = await writeConfirmationResponse({
    scheduleId: schedule.id,
    userId: input.userId,
    status: input.status,
    note: input.status === "REJECTED" ? (input.note?.trim() || null) : null,
    actorRole,
    actorName,
    procedure: schedule.procedure,
    now,
  });

  return { confirmation, changed: true };
}

export async function dispatchConfirmationReminders(now = new Date()) {
  const until = new Date(now.getTime() + CONFIRMATION_REMINDER_WINDOW_MS);
  const schedules = await findSchedulesDueForConfirmationReminder(now, until);

  let sent = 0;

  for (const schedule of schedules) {
    const recipients = new Map<string, string>();

    if (schedule.surgeon.status === "ACTIVE") {
      recipients.set(schedule.surgeon.id, schedule.surgeon.name);
    }

    for (const staff of schedule.staff) {
      if (staff.user.status === "ACTIVE") {
        recipients.set(staff.user.id, staff.user.name);
      }
    }

    for (const userId of recipients.keys()) {
      const confirmation = await ensureConfirmation(schedule.id, userId);

      if (confirmation.status !== "PENDING" || confirmation.remindedAt) {
        continue;
      }

      const sentNow = await markReminderSentAndNotify({
        confirmationId: confirmation.id,
        scheduleId: schedule.id,
        userId,
        procedure: schedule.procedure,
        message: `You are assigned to "${schedule.procedure}" on ${formatReminderSlot(
          schedule.startTime,
        )}. Confirm or decline your availability before the case starts.`,
        now,
      });

      if (sentNow) sent += 1;
    }
  }

  return sent;
}

// Reminder delivery is best-effort and must never break a dashboard read
export async function runConfirmationReminderDispatch() {
  try {
    return await dispatchConfirmationReminders();
  } catch (error) {
    console.error("[confirmations] reminder dispatch failed:", error);
    return 0;
  }
}
