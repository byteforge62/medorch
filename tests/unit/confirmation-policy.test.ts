import assert from "node:assert/strict";
import test from "node:test";

import {
  CONFIRMATION_CHANGE_COOLDOWN_MS,
  CONFIRMATION_REMINDER_WINDOW_MS,
  getConfirmationCooldownRemainingMs,
  isConfirmationReminderDue,
  isTerminalScheduleStatus,
} from "../../src/lib/schedules/confirmation";

const NOW = new Date("2026-12-27T09:00:00.000Z");

test("reminders are due only inside the six-hour window before start", () => {
  assert.equal(
    isConfirmationReminderDue(
      new Date(NOW.getTime() + CONFIRMATION_REMINDER_WINDOW_MS),
      NOW,
    ),
    true,
  );
  assert.equal(
    isConfirmationReminderDue(
      new Date(NOW.getTime() + CONFIRMATION_REMINDER_WINDOW_MS + 1),
      NOW,
    ),
    false,
  );
  assert.equal(isConfirmationReminderDue(new Date(NOW), NOW), false);
  assert.equal(
    isConfirmationReminderDue(new Date(NOW.getTime() - 60_000), NOW),
    false,
  );
});

test("response changes wait out the cooldown and first answers are immediate", () => {
  assert.equal(getConfirmationCooldownRemainingMs(null, NOW), 0);
  assert.equal(getConfirmationCooldownRemainingMs(undefined, NOW), 0);

  assert.equal(
    getConfirmationCooldownRemainingMs(
      new Date(NOW.getTime() - CONFIRMATION_CHANGE_COOLDOWN_MS),
      NOW,
    ),
    0,
  );

  assert.equal(
    getConfirmationCooldownRemainingMs(
      new Date(NOW.getTime() - 60_000),
      NOW,
    ),
    CONFIRMATION_CHANGE_COOLDOWN_MS - 60_000,
  );
});

test("terminal statuses reject further responses", () => {
  assert.equal(isTerminalScheduleStatus("COMPLETED"), true);
  assert.equal(isTerminalScheduleStatus("CANCELLED"), true);
  assert.equal(isTerminalScheduleStatus("SCHEDULED"), false);
  assert.equal(isTerminalScheduleStatus("IN_PROGRESS"), false);
});
