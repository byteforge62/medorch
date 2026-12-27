import "dotenv/config";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { Pool } from "pg";
import { prisma } from "@/server/db/prisma";
import { createSchedule, createScheduleStaff, updateSchedule } from "@/server/repositories/schedule.repository";
import { getAlerts } from "@/server/services/alerts.service";
import { respondToScheduleConfirmation } from "@/server/services/confirmations.service";

test("near-term reminders send once, keep ignored answers pending, and restart after a move", async () => {
  const connectionString = process.env.DATABASE_URL;
  assert.ok(connectionString, "DATABASE_URL must be configured.");

  const pool = new Pool({ connectionString, max: 2 });
  const runId = randomUUID().replaceAll("-", "").slice(0, 12);

  const departmentId = randomUUID();
  const roomId = randomUUID();
  const patientId = randomUUID();
  const surgeonId = randomUUID();
  const staffOneId = randomUUID();
  const staffTwoId = randomUUID();
  const recipientIds = [surgeonId, staffOneId, staffTwoId];

  let scheduleId: string | undefined;

  const alertsForSchedule = () =>
    prisma.alert.findMany({
      where: { scheduleId },
      orderBy: { createdAt: "asc" },
    });

  const confirmationsForSchedule = () =>
    prisma.scheduleConfirmation.findMany({
      where: { scheduleId },
      orderBy: { userId: "asc" },
    });

  try {
    const baseNow = Math.floor(Date.now() / 1000) * 1000;
    const firstStart = new Date(baseNow + 2 * 60 * 60 * 1000);
    const firstEnd = new Date(firstStart.getTime() + 90 * 60 * 1000);
    const movedStart = new Date(baseNow + 4 * 60 * 60 * 1000);
    const movedEnd = new Date(movedStart.getTime() + 90 * 60 * 1000);
    const procedure = `Reminder E2E ${runId}`;

    await prisma.department.create({
      data: {
        id: departmentId,
        name: `Reminder E2E ${runId}`,
        isActive: true,
      },
    });
    await prisma.oTRoom.create({
      data: {
        id: roomId,
        name: "Reminder E2E Room",
        code: `REM-${runId}`,
        departmentId,
        status: "AVAILABLE",
        isActive: true,
      },
    });
    await prisma.patient.create({
      data: {
        id: patientId,
        patientCode: `REM-${runId}`,
        name: "Reminder E2E Patient",
      },
    });

    for (const user of [
      { id: surgeonId, suffix: "surgeon", name: "Reminder Surgeon", role: "DOCTOR" as const },
      { id: staffOneId, suffix: "staff-one", name: "Reminder Staff One", role: "OT_STAFF" as const },
      { id: staffTwoId, suffix: "staff-two", name: "Reminder Staff Two", role: "OT_STAFF" as const },
    ]) {
      await prisma.user.create({
        data: {
          id: user.id,
          email: `reminder-${runId}-${user.suffix}@example.invalid`,
          passwordHash: "test-only-password-hash",
          name: user.name,
          role: user.role,
          status: "ACTIVE",
        },
      });
    }

    const schedule = await createSchedule({
      patientId,
      departmentId,
      otRoomId: roomId,
      surgeonId,
      createdById: surgeonId,
      procedure,
      scheduledDate: firstStart,
      startTime: firstStart,
      endTime: firstEnd,
    });
    scheduleId = schedule.id;

    await createScheduleStaff(
      { scheduleId, userId: staffOneId, role: "NURSE" },
      surgeonId,
    );
    await createScheduleStaff(
      { scheduleId, userId: staffTwoId, role: "ANESTHETIST" },
      surgeonId,
    );

    // Each assigned person starts pending and has no reminder yet.
    const initialConfirmations = await confirmationsForSchedule();
    assert.equal(initialConfirmations.length, recipientIds.length);
    for (const confirmation of initialConfirmations) {
      assert.equal(confirmation.status, "PENDING");
      assert.equal(confirmation.remindedAt, null);
    }
    assert.equal((await alertsForSchedule()).length, 0);

    // Reading alerts triggers the reminder dispatch, like the dashboard does.
    const staffAlerts = await getAlerts(
      {},
      { id: staffOneId, role: "OT_STAFF" },
    );
    assert.equal(
      staffAlerts.filter(
        (alert) =>
          alert.scheduleId === scheduleId &&
          alert.title === "Confirm your availability",
      ).length,
      1,
      "the staff member receives the reminder in their alert list",
    );

    const alertsAfterFirstDispatch = await alertsForSchedule();
    assert.equal(alertsAfterFirstDispatch.length, recipientIds.length);
    for (const recipientId of recipientIds) {
      const matching = alertsAfterFirstDispatch.filter(
        (alert) => alert.userId === recipientId,
      );
      assert.equal(
        matching.length,
        1,
        `each assigned person receives exactly one alert (${recipientId})`,
      );
      assert.equal(matching[0].type, "SCHEDULE");
      assert.equal(matching[0].severity, "WARNING");
      assert.match(matching[0].message, new RegExp(procedure));
    }

    const firstConfirmations = await confirmationsForSchedule();
    assert.equal(firstConfirmations.length, recipientIds.length);
    for (const confirmation of firstConfirmations) {
      assert.equal(confirmation.status, "PENDING");
      assert.ok(confirmation.remindedAt, "reminder timestamp is recorded");
      assert.equal(confirmation.respondedAt, null);
      assert.equal(confirmation.lastActionAt, null);
    }
    const firstRemindedAt = new Map(
      firstConfirmations.map((confirmation) => [
        confirmation.userId,
        confirmation.remindedAt!.getTime(),
      ]),
    );

    // Repeated reads do not send duplicate reminders or change pending answers.
    await getAlerts({}, { id: staffTwoId, role: "OT_STAFF" });
    assert.equal((await alertsForSchedule()).length, recipientIds.length);
    for (const confirmation of await confirmationsForSchedule()) {
      assert.equal(confirmation.status, "PENDING");
      assert.equal(
        confirmation.remindedAt!.getTime(),
        firstRemindedAt.get(confirmation.userId),
      );
    }

    // One person confirms; another ignores the reminder.
    const response = await respondToScheduleConfirmation({
      scheduleId,
      userId: staffOneId,
      status: "CONFIRMED",
    });
    assert.equal(response.changed, true);
    assert.equal(response.confirmation.status, "CONFIRMED");

    const afterResponse = await confirmationsForSchedule();
    const confirmedRow = afterResponse.find(
      (confirmation) => confirmation.userId === staffOneId,
    );
    const ignoredRow = afterResponse.find(
      (confirmation) => confirmation.userId === staffTwoId,
    );
    assert.ok(confirmedRow);
    assert.ok(ignoredRow);
    assert.equal(confirmedRow.status, "CONFIRMED");
    assert.equal(ignoredRow.status, "PENDING", "ignored reminder stays pending");
    assert.ok(ignoredRow.remindedAt, "ignored reminder was sent once");
    assert.equal((await alertsForSchedule()).length, recipientIds.length);

    // Move the case to another slot inside the six-hour window.
    const moved = await updateSchedule(
      scheduleId,
      { scheduledDate: movedStart, startTime: movedStart, endTime: movedEnd },
      surgeonId,
    );
    assert.equal(moved.startTime.getTime(), movedStart.getTime());

    const afterMove = await confirmationsForSchedule();
    assert.equal(afterMove.length, recipientIds.length);
    for (const confirmation of afterMove) {
      assert.equal(confirmation.status, "PENDING");
      assert.equal(confirmation.note, null);
      assert.equal(confirmation.respondedAt, null);
      assert.equal(confirmation.remindedAt, null);
      assert.equal(confirmation.lastActionAt, null);
    }

    // The moved case sends a fresh reminder to every assigned person.
    await getAlerts({}, { id: surgeonId, role: "DOCTOR" });
    const alertsAfterMove = await alertsForSchedule();
    assert.equal(alertsAfterMove.length, recipientIds.length * 2);
    for (const recipientId of recipientIds) {
      assert.equal(
        alertsAfterMove.filter((alert) => alert.userId === recipientId).length,
        2,
        `each assigned person gets one fresh alert (${recipientId})`,
      );
    }

    const afterFreshReminder = await confirmationsForSchedule();
    for (const confirmation of afterFreshReminder) {
      assert.equal(confirmation.status, "PENDING");
      assert.ok(confirmation.remindedAt, "fresh reminder timestamp is recorded");
      assert.ok(
        confirmation.remindedAt.getTime() > firstRemindedAt.get(confirmation.userId)!,
        "fresh reminder has a new timestamp",
      );
    }
    const ignoredAfterFresh = afterFreshReminder.find(
      (confirmation) => confirmation.userId === staffTwoId,
    );
    assert.ok(ignoredAfterFresh);
    assert.equal(
      ignoredAfterFresh.status,
      "PENDING",
      "an ignored fresh reminder still stays pending",
    );

    // A repeated read after the move does not send a third round.
    await getAlerts({}, { id: staffOneId, role: "OT_STAFF" });
    assert.equal((await alertsForSchedule()).length, recipientIds.length * 2);
  } finally {
    try {
      if (scheduleId) {
        await pool.query(
          `DELETE FROM "AuditLog"
           WHERE "entityId" = $1 OR "metadata"->>'scheduleId' = $1`,
          [scheduleId],
        );
        await pool.query(`DELETE FROM "Alert" WHERE "scheduleId" = $1`, [scheduleId]);
        await pool.query(`DELETE FROM "Schedule" WHERE "id" = $1`, [scheduleId]);
      }
      await pool.query(`DELETE FROM "Alert" WHERE "userId" = ANY($1::text[])`, [
        recipientIds,
      ]);
      await pool.query(
        `DELETE FROM "AuditLog" WHERE "userId" = ANY($1::text[])`,
        [recipientIds],
      );
      await pool.query(`DELETE FROM "Patient" WHERE "id" = $1`, [patientId]);
      await pool.query(`DELETE FROM "User" WHERE "id" = ANY($1::text[])`, [
        recipientIds,
      ]);
      await pool.query(`DELETE FROM "OTRoom" WHERE "id" = $1`, [roomId]);
      await pool.query(`DELETE FROM "Department" WHERE "id" = $1`, [departmentId]);
    } finally {
      await pool.end();
      await prisma.$disconnect();
    }
  }
});
