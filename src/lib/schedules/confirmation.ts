export type ConfirmationStatusValue = "PENDING" | "CONFIRMED" | "REJECTED";

/** Staff are reminded once, six hours before the case starts. */
export const CONFIRMATION_REMINDER_WINDOW_MS = 6 * 60 * 60 * 1000;

/** A submitted answer can be changed only after this cooldown. */
export const CONFIRMATION_CHANGE_COOLDOWN_MS = 5 * 60 * 1000;

// Only cases that have not started and fall inside the reminder window are due
export function isConfirmationReminderDue(startTime: Date, now: Date) {
  const untilStart = startTime.getTime() - now.getTime();

  return untilStart > 0 && untilStart <= CONFIRMATION_REMINDER_WINDOW_MS;
}

// Same answers never rewrite; a changed answer waits out the cooldown
export function getConfirmationCooldownRemainingMs(
  lastActionAt: Date | null | undefined,
  now: Date,
) {
  if (!lastActionAt) return 0;

  const elapsed = now.getTime() - lastActionAt.getTime();

  return Math.max(0, CONFIRMATION_CHANGE_COOLDOWN_MS - elapsed);
}

export function isTerminalScheduleStatus(status: string) {
  return status === "COMPLETED" || status === "CANCELLED";
}
