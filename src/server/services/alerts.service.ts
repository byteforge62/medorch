import {
  findAlerts,
  findAlertById,
  createAlert as createAlertRecord,
  updateAlert as updateAlertRecord,
  markAlertAsRead as markAlertAsReadRecord,
  markAllAlertsAsReadForUser,
  deleteAlert as deleteAlertRecord,
  type FindAlertsFilter,
} from "@/server/repositories/alerts.repository";
import type { AlertType, AlertSeverity, UserRole } from "@/generated/prisma/client";
import { findUserById } from "@/server/repositories/user.repository";
import { findScheduleById } from "@/server/repositories/schedule.repository";
import { runConfirmationReminderDispatch } from "@/server/services/confirmations.service";

export async function getAlerts(
  filter: FindAlertsFilter,
  requestingUser: { id: string; role: UserRole },
) {
  // A caller may filter by read state or severity, but never by someone else's user id
  const effectiveFilter = { ...filter };
  if (requestingUser.role !== "ADMIN") {
    effectiveFilter.userId = requestingUser.id;
  }

  // Dashboard and alert reads also deliver any six-hour confirmation reminders
  await runConfirmationReminderDispatch();

  return findAlerts(effectiveFilter);
}

export async function getAlertById(
  id: string,
  requestingUser: { id: string; role: UserRole },
) {
  const alert = await findAlertById(id);

  if (!alert) {
    throw new Error("ALERT_NOT_FOUND");
  }

  if (
    requestingUser.role !== "ADMIN" &&
    alert.userId !== requestingUser.id
  ) {
    throw new Error("FORBIDDEN_ALERT_ACCESS");
  }

  return alert;
}

export async function createAlert(
  data: {
    userId: string;
    scheduleId?: string | null;
    type: AlertType;
    title: string;
    message: string;
    severity?: AlertSeverity;
  },
  requestingUser: { id: string; role: UserRole },
) {
  // Only an administrator may address an alert to another account
  const targetUserId =
    requestingUser.role === "ADMIN" ? data.userId : requestingUser.id;

  const targetUser = await findUserById(targetUserId);
  if (!targetUser) {
    throw new Error("USER_NOT_FOUND");
  }

  if (data.scheduleId) {
    const schedule = await findScheduleById(data.scheduleId);
    if (!schedule) {
      throw new Error("SCHEDULE_NOT_FOUND");
    }
  }

  return createAlertRecord(
    { ...data, userId: targetUserId },
    requestingUser.id,
    targetUser.name || targetUser.email,
  );
}

export async function updateAlertById(
  id: string,
  data: {
    title?: string;
    message?: string;
    severity?: AlertSeverity;
    isRead?: boolean;
  },
  requestingUser: { id: string; role: UserRole },
) {
  const alert = await findAlertById(id);

  if (!alert) {
    throw new Error("ALERT_NOT_FOUND");
  }

  if (
    requestingUser.role !== "ADMIN" &&
    alert.userId !== requestingUser.id
  ) {
    throw new Error("FORBIDDEN_ALERT_ACCESS");
  }

  const updateData = { ...data };

  // IsRead drives the filters; readAt is the timestamp the register shows
  if (data.isRead !== undefined) {
    Object.assign(updateData, {
      readAt: data.isRead ? new Date() : null,
    });
  }

  const updatedAlert = await updateAlertRecord(
    id,
    updateData,
    requestingUser.role === "ADMIN" ? undefined : requestingUser.id,
    requestingUser.id,
  );

  if (!updatedAlert) {
    throw new Error("ALERT_NOT_FOUND");
  }

  return updatedAlert;
}

export async function markAlertAsReadById(
  id: string,
  requestingUser: { id: string; role: UserRole },
) {
  const alert = await findAlertById(id);

  if (!alert) {
    throw new Error("ALERT_NOT_FOUND");
  }

  if (
    requestingUser.role !== "ADMIN" &&
    alert.userId !== requestingUser.id
  ) {
    throw new Error("FORBIDDEN_ALERT_ACCESS");
  }

  // Already-read alerts skip the write, so repeat clicks do not churn the audit trail
  if (alert.isRead) {
    return alert;
  }

  const updatedAlert = await markAlertAsReadRecord(
    id,
    requestingUser.id,
    requestingUser.role === "ADMIN" ? undefined : requestingUser.id,
  );

  if (!updatedAlert) {
    throw new Error("ALERT_NOT_FOUND");
  }
  return updatedAlert;
}

export async function markAllAlertsAsRead(
  targetUserId: string,
  requestingUser: { id: string; role: UserRole },
) {
  if (
    requestingUser.role !== "ADMIN" &&
    targetUserId !== requestingUser.id
  ) {
    throw new Error("FORBIDDEN_ALERT_ACCESS");
  }

  return markAllAlertsAsReadForUser(targetUserId, requestingUser.id);
}

export async function deleteAlertById(
  id: string,
  requestingUser: { id: string; role: UserRole },
) {
  const alert = await findAlertById(id);

  if (!alert) {
    throw new Error("ALERT_NOT_FOUND");
  }

  if (requestingUser.role !== "ADMIN" && alert.userId !== requestingUser.id) {
    throw new Error("FORBIDDEN_ALERT_ACCESS");
  }

  const deletedAlert = await deleteAlertRecord(
    id,
    requestingUser.id,
    requestingUser.role === "ADMIN" ? undefined : requestingUser.id,
  );

  if (!deletedAlert) {
    throw new Error("ALERT_NOT_FOUND");
  }

  return { success: true };
}
