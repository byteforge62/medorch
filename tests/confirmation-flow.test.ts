import "dotenv/config";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";
import { Pool } from "pg";
import { prisma } from "@/server/db/prisma";
import {
  createSchedule,
  createScheduleStaff,
} from "@/server/repositories/schedule.repository";
import {
  ConfirmationCooldownError,
  dispatchConfirmationReminders,
  respondToScheduleConfirmation,
} from "@/server/services/confirmations.service";
import { readLiveDataVersion } from "@/server/services/live.service";

after(async () => {
  await prisma.$disconnect();
});

test("confirmation flow: confirm, reject with reason, cooldown, no-op and admin alerts", async () => {
  const connectionString = process.env.DATABASE_URL;
  assert.ok(connectionString, "DATABASE_URL must be configured.");

  const pool = new Pool({ connectionString, max: 2 });
  const runId = randomUUID().replaceAll("-", "").slice(0, 12);

  const departmentId = randomUUID();
  const roomId = randomUUID();
  const patientId = randomUUID();
  const surgeonId = randomUUID();
  const staffOneId = randomUUID();
  const adminOneId = randomUUID();
  const adminTwoId = randomUUID();
  const adminSuspendedId = randomUUID();
  const userIds = [
    surgeonId,
    staffOneId,
    adminOneId,
    adminTwoId,
    adminSuspendedId,
  ];

  let scheduleId: string | undefined;

  try {
    const procedure = `Confirmation Flow ${runId}`;

    await prisma.department.create({
      data: {
        id: departmentId,
        name: `Confirmation Flow ${runId}`,
        isActive: true,
      },
    });
    await prisma.oTRoom.create({
      data: {
        id: roomId,
        name: "Confirmation Flow Room",
        code: `CF-${runId}`,
        departmentId,
        status: "AVAILABLE",
        isActive: true,
      },
    });
    await prisma.patient.create({
      data: {
        id: patientId,
        patientCode: `CF-${runId}`,
        name: "Confirmation Flow Patient",
      },
    });

    const users = [
      {
        id: surgeonId,
        suffix: "surgeon",
        name: "Confirmation Flow Surgeon",
        role: "DOCTOR" as const,
        status: "ACTIVE" as const,
      },
      {
        id: staffOneId,
        suffix: "staff-one",
        name: "Confirmation Flow Staff One",
        role: "OT_STAFF" as const,
        status: "ACTIVE" as const,
      },
      {
        id: adminOneId,
        suffix: "admin-one",
        name: "Confirmation Flow Admin One",
        role: "ADMIN" as const,
        status: "ACTIVE" as const,
      },
      {
        id: adminTwoId,
        suffix: "admin-two",
        name: "Confirmation Flow Admin Two",
        role: "ADMIN" as const,
        status: "ACTIVE" as const,
      },
      {
        id: adminSuspendedId,
        suffix: "admin-suspended",
        name: "Confirmation Flow Admin Suspended",
        role: "ADMIN" as const,
        status: "SUSPENDED" as const,
      },
    ];

    for (const user of users) {
      await prisma.user.create({
        data: {
          id: user.id,
          email: `confirmation-flow-${runId}-${user.suffix}@example.invalid`,
          passwordHash: "test-only-password-hash",
          name: user.name,
          role: user.role,
          status: user.status,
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
      scheduledDate: new Date("2031-07-10T00:00:00.000Z"),
      startTime: new Date("2031-07-10T10:00:00.000Z"),
      endTime: new Date("2031-07-10T11:30:00.000Z"),
    });
    scheduleId = schedule.id;

    await createScheduleStaff(
      { scheduleId, userId: staffOneId, role: "NURSE" },
      surgeonId,
    );

    const versionBeforeConfirm = await readLiveDataVersion();
    assert.equal(typeof versionBeforeConfirm, "string");
    assert.ok(versionBeforeConfirm.length > 0);

    await new Promise((resolve) => setTimeout(resolve, 5));

    const confirmed = await respondToScheduleConfirmation({
      scheduleId,
      userId: staffOneId,
      status: "CONFIRMED",
    });

    assert.equal(confirmed.changed, true);
    assert.equal(confirmed.confirmation.status, "CONFIRMED");
    assert.equal(confirmed.confirmation.note, null);
    assert.ok(confirmed.confirmation.respondedAt);
    assert.ok(confirmed.confirmation.lastActionAt);

    const versionAfterConfirm = await readLiveDataVersion();
    assert.notEqual(
      versionAfterConfirm,
      versionBeforeConfirm,
      "live version changes after a confirmation write",
    );

    const alertsAfterConfirm = await prisma.alert.findMany({
      where: { scheduleId },
    });
    assert.equal(alertsAfterConfirm.length, 0, "confirming sends no admin alert");

    const auditsAfterConfirm = await prisma.auditLog.findMany({
      where: {
        entity: "ScheduleConfirmation",
        entityId: confirmed.confirmation.id,
      },
    });
    assert.deepEqual(
      auditsAfterConfirm.map((audit) => audit.action),
      ["APPROVE"],
    );

    // Repeating the same answer is a no-op: no write, no audit, no alert.
    const repeatedConfirm = await respondToScheduleConfirmation({
      scheduleId,
      userId: staffOneId,
      status: "CONFIRMED",
    });
    assert.equal(repeatedConfirm.changed, false);
    assert.equal(repeatedConfirm.confirmation.id, confirmed.confirmation.id);
    assert.equal(
      repeatedConfirm.confirmation.respondedAt?.getTime(),
      confirmed.confirmation.respondedAt?.getTime(),
    );
    assert.equal(
      repeatedConfirm.confirmation.lastActionAt?.getTime(),
      confirmed.confirmation.lastActionAt?.getTime(),
    );
    assert.equal(
      await prisma.auditLog.count({
        where: {
          entity: "ScheduleConfirmation",
          entityId: confirmed.confirmation.id,
        },
      }),
      1,
    );

    // A changed answer within five minutes is refused by the cooldown.
    await assert.rejects(
      () =>
        respondToScheduleConfirmation({
          scheduleId: schedule.id,
          userId: staffOneId,
          status: "REJECTED",
          note: "Sterilisation delay",
        }),
      (error: unknown) => {
        assert.ok(error instanceof ConfirmationCooldownError);
        assert.equal(error.retryAfterMinutes >= 1, true);
        assert.equal(error.retryAfterMinutes <= 5, true);
        return true;
      },
    );

    const afterCooldownAttempt =
      await prisma.scheduleConfirmation.findUniqueOrThrow({
        where: {
          scheduleId_userId: { scheduleId, userId: staffOneId },
        },
      });
    assert.equal(afterCooldownAttempt.status, "CONFIRMED");
    assert.equal(afterCooldownAttempt.note, null);
    assert.equal(
      await prisma.alert.count({ where: { scheduleId } }),
      0,
      "a cooldown rejection writes no admin alert",
    );
    assert.equal(
      await prisma.auditLog.count({
        where: {
          entity: "ScheduleConfirmation",
          entityId: confirmed.confirmation.id,
        },
      }),
      1,
    );

    // Expire the cooldown, then reject with a reason.
    await prisma.scheduleConfirmation.update({
      where: {
        scheduleId_userId: { scheduleId, userId: staffOneId },
      },
      data: {
        lastActionAt: new Date(Date.now() - 5 * 60 * 1000 - 1000),
      },
    });
    await new Promise((resolve) => setTimeout(resolve, 5));

    const versionBeforeReject = await readLiveDataVersion();
    const rejected = await respondToScheduleConfirmation({
      scheduleId,
      userId: staffOneId,
      status: "REJECTED",
      note: "  Sterilisation delay  ",
    });

    assert.equal(rejected.changed, true);
    assert.equal(rejected.confirmation.status, "REJECTED");
    assert.equal(rejected.confirmation.note, "Sterilisation delay");
    assert.ok(rejected.confirmation.respondedAt);
    assert.ok(rejected.confirmation.lastActionAt);

    const versionAfterReject = await readLiveDataVersion();
    assert.notEqual(versionAfterReject, versionBeforeReject);

    const auditsAfterReject = await prisma.auditLog.findMany({
      where: {
        entity: "ScheduleConfirmation",
        entityId: rejected.confirmation.id,
      },
      orderBy: { createdAt: "asc" },
    });
    assert.deepEqual(
      auditsAfterReject.map((audit) => audit.action),
      ["APPROVE", "REJECT"],
    );

    const adminAlerts = await prisma.alert.findMany({
      where: {
        scheduleId,
        userId: {
          in: [adminOneId, adminTwoId, adminSuspendedId],
        },
      },
      orderBy: { userId: "asc" },
    });
    assert.equal(adminAlerts.length, 2, "each active admin gets one alert");
    for (const adminId of [adminOneId, adminTwoId]) {
      const alert = adminAlerts.find((item) => item.userId === adminId);
      assert.ok(alert, `active admin ${adminId} is notified`);
      assert.equal(alert.type, "SCHEDULE");
      assert.equal(alert.title, "Staff unavailable");
      assert.equal(alert.severity, "WARNING");
      assert.match(alert.message, new RegExp(procedure));
      assert.match(alert.message, /Reason: Sterilisation delay/);
    }
    assert.equal(
      adminAlerts.some((alert) => alert.userId === adminSuspendedId),
      false,
      "a suspended admin is not notified",
    );

    // Repeating the same rejected answer is also a no-op.
    const repeatedReject = await respondToScheduleConfirmation({
      scheduleId,
      userId: staffOneId,
      status: "REJECTED",
      note: "A different reason should not replace the first one",
    });
    assert.equal(repeatedReject.changed, false);
    assert.equal(repeatedReject.confirmation.note, "Sterilisation delay");
    assert.equal(
      await prisma.alert.count({
        where: {
          scheduleId,
          userId: { in: [adminOneId, adminTwoId, adminSuspendedId] },
        },
      }),
      2,
    );
  } finally {
    try {
      if (scheduleId) {
        await pool.query(
          `DELETE FROM "AuditLog"
           WHERE "entityId" = $1 OR "metadata"->>'scheduleId' = $1`,
          [scheduleId],
        );
        await pool.query(`DELETE FROM "Alert" WHERE "scheduleId" = $1`, [
          scheduleId,
        ]);
        await pool.query(`DELETE FROM "Schedule" WHERE "id" = $1`, [
          scheduleId,
        ]);
      }
      await pool.query(`DELETE FROM "Alert" WHERE "userId" = ANY($1::text[])`, [
        userIds,
      ]);
      await pool.query(
        `DELETE FROM "AuditLog" WHERE "userId" = ANY($1::text[])`,
        [userIds],
      );
      await pool.query(`DELETE FROM "Patient" WHERE "id" = $1`, [patientId]);
      await pool.query(`DELETE FROM "User" WHERE "id" = ANY($1::text[])`, [
        userIds,
      ]);
      await pool.query(`DELETE FROM "OTRoom" WHERE "id" = $1`, [roomId]);
      await pool.query(`DELETE FROM "Department" WHERE "id" = $1`, [
        departmentId,
      ]);
    } finally {
      await pool.end();
    }
  }
});

test("six-hour reminder sends once per active assigned person inside the window", async () => {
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
  const scheduleIds: string[] = [];

  try {
    const now = new Date("2032-06-15T08:00:00.000Z");
    const nearStart = new Date(now.getTime() + 5 * 60 * 60 * 1000);
    const nearEnd = new Date(nearStart.getTime() + 90 * 60 * 1000);
    const farStart = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const farEnd = new Date(farStart.getTime() + 90 * 60 * 1000);

    await prisma.department.create({
      data: {
        id: departmentId,
        name: `Reminder Window ${runId}`,
        isActive: true,
      },
    });
    await prisma.oTRoom.create({
      data: {
        id: roomId,
        name: "Reminder Window Room",
        code: `RW-${runId}`,
        departmentId,
        status: "AVAILABLE",
        isActive: true,
      },
    });
    await prisma.patient.create({
      data: {
        id: patientId,
        patientCode: `RW-${runId}`,
        name: "Reminder Window Patient",
      },
    });

    for (const user of [
      {
        id: surgeonId,
        suffix: "surgeon",
        name: "Reminder Window Surgeon",
        role: "DOCTOR" as const,
      },
      {
        id: staffOneId,
        suffix: "staff-one",
        name: "Reminder Window Staff One",
        role: "OT_STAFF" as const,
      },
      {
        id: staffTwoId,
        suffix: "staff-two",
        name: "Reminder Window Staff Two",
        role: "OT_STAFF" as const,
      },
    ]) {
      await prisma.user.create({
        data: {
          id: user.id,
          email: `reminder-window-${runId}-${user.suffix}@example.invalid`,
          passwordHash: "test-only-password-hash",
          name: user.name,
          role: user.role,
          status: "ACTIVE",
        },
      });
    }

    const nearSchedule = await createSchedule({
      patientId,
      departmentId,
      otRoomId: roomId,
      surgeonId,
      createdById: surgeonId,
      procedure: `Near-term reminder ${runId}`,
      scheduledDate: nearStart,
      startTime: nearStart,
      endTime: nearEnd,
    });
    const farSchedule = await createSchedule({
      patientId,
      departmentId,
      otRoomId: roomId,
      surgeonId,
      createdById: surgeonId,
      procedure: `Later reminder ${runId}`,
      scheduledDate: farStart,
      startTime: farStart,
      endTime: farEnd,
    });
    scheduleIds.push(nearSchedule.id, farSchedule.id);

    for (const schedule of [nearSchedule, farSchedule]) {
      await createScheduleStaff(
        { scheduleId: schedule.id, userId: staffOneId, role: "NURSE" },
        surgeonId,
      );
      await createScheduleStaff(
        { scheduleId: schedule.id, userId: staffTwoId, role: "ANESTHETIST" },
        surgeonId,
      );
    }

    const firstSent = await dispatchConfirmationReminders(now);
    assert.equal(
      firstSent,
      recipientIds.length,
      "one reminder per active assigned person inside six hours",
    );

    const nearAlerts = await prisma.alert.findMany({
      where: { scheduleId: nearSchedule.id },
      orderBy: { userId: "asc" },
    });
    assert.equal(nearAlerts.length, recipientIds.length);
    for (const recipientId of recipientIds) {
      const matching = nearAlerts.filter(
        (alert) => alert.userId === recipientId,
      );
      assert.equal(
        matching.length,
        1,
        `near-term recipient gets exactly one alert (${recipientId})`,
      );
      assert.equal(matching[0].title, "Confirm your availability");
      assert.equal(matching[0].type, "SCHEDULE");
      assert.equal(matching[0].severity, "WARNING");
      assert.match(matching[0].message, new RegExp(`Near-term reminder ${runId}`));
    }
    assert.equal(
      await prisma.alert.count({ where: { scheduleId: farSchedule.id } }),
      0,
      "a case more than six hours away is not reminded",
    );

    const nearConfirmations = await prisma.scheduleConfirmation.findMany({
      where: { scheduleId: nearSchedule.id },
    });
    assert.equal(nearConfirmations.length, recipientIds.length);
    for (const confirmation of nearConfirmations) {
      assert.equal(confirmation.status, "PENDING");
      assert.equal(confirmation.remindedAt?.getTime(), now.getTime());
    }

    const farConfirmations = await prisma.scheduleConfirmation.findMany({
      where: { scheduleId: farSchedule.id },
    });
    assert.equal(farConfirmations.length, recipientIds.length);
    for (const confirmation of farConfirmations) {
      assert.equal(confirmation.status, "PENDING");
      assert.equal(confirmation.remindedAt, null);
    }

    // The reminder is one-time: another dispatch in the same window sends none.
    const secondSent = await dispatchConfirmationReminders(now);
    assert.equal(secondSent, 0);
    assert.equal(
      await prisma.alert.count({ where: { scheduleId: nearSchedule.id } }),
      recipientIds.length,
    );
    assert.equal(
      await prisma.alert.count({ where: { scheduleId: farSchedule.id } }),
      0,
    );
    for (const confirmation of await prisma.scheduleConfirmation.findMany({
      where: { scheduleId: nearSchedule.id },
    })) {
      assert.equal(confirmation.remindedAt?.getTime(), now.getTime());
    }
  } finally {
    try {
      if (scheduleIds.length > 0) {
        await pool.query(
          `DELETE FROM "AuditLog"
           WHERE "entityId" = ANY($1::text[])
              OR "metadata"->>'scheduleId' = ANY($1::text[])`,
          [scheduleIds],
        );
        await pool.query(
          `DELETE FROM "Alert" WHERE "scheduleId" = ANY($1::text[])`,
          [scheduleIds],
        );
        await pool.query(
          `DELETE FROM "Schedule" WHERE "id" = ANY($1::text[])`,
          [scheduleIds],
        );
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
      await pool.query(`DELETE FROM "Department" WHERE "id" = $1`, [
        departmentId,
      ]);
    } finally {
      await pool.end();
    }
  }
});
