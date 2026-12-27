import assert from "node:assert/strict";
import test from "node:test";

import { DEMO_SEED_CONFIG } from "../../prisma/demo-data";
import {
  runDemoSeed,
  stableId,
  type SeedTransactionHost,
} from "../../prisma/demo-seed";
import {
  createFakeDatabase,
  type FakeDatabase,
  type FakePrisma,
  type Row,
} from "../helpers/fake-prisma";

const ANCHOR = new Date("2026-01-05T00:00:00.000Z");

// The double implements the calls the seed makes, not Prisma's full surface
const host = (prisma: FakePrisma) => prisma as unknown as SeedTransactionHost;
const PRODUCTION_PASSWORD = "portfolio-demo-password";

const expectedCreates = {
  users: DEMO_SEED_CONFIG.users.length,
  departments: DEMO_SEED_CONFIG.departments.length,
  doctorProfiles: DEMO_SEED_CONFIG.doctorProfiles.length,
  patients: DEMO_SEED_CONFIG.patients.length,
  otRooms: DEMO_SEED_CONFIG.rooms.length,
  equipment: DEMO_SEED_CONFIG.equipment.length,
  schedules: DEMO_SEED_CONFIG.schedules.length,
  scheduleStaff: DEMO_SEED_CONFIG.schedules.reduce(
    (total, schedule) => total + schedule.staffAssignments.length,
    0,
  ),
  scheduleEquipment: DEMO_SEED_CONFIG.schedules.reduce(
    (total, schedule) => total + schedule.equipmentKeys.length,
    0,
  ),
  scheduleNotes: DEMO_SEED_CONFIG.schedules.reduce(
    (total, schedule) => total + schedule.notes.length,
    0,
  ),
  alerts: DEMO_SEED_CONFIG.alerts.length,
  auditLogs: DEMO_SEED_CONFIG.auditLogs.length,
};

function rowCounts(db: FakeDatabase) {
  return Object.fromEntries(
    Object.entries(db).map(([table, rows]) => [table, rows.length]),
  );
}

function idsOf(db: FakeDatabase, table: string) {
  return new Set((db[table] ?? []).map((row) => String(row.id)));
}

function rowsOf(db: FakeDatabase, table: string): Row[] {
  return db[table] ?? [];
}

const existingAdmin = (overrides: Row = {}): Row => ({
  id: "00000000-0000-4000-8000-000000000001",
  email: "owner@medorch.example",
  name: "Clinic Owner",
  phone: null,
  role: "ADMIN",
  status: "ACTIVE",
  passwordHash: "existing-production-hash",
  approvedAt: new Date("2025-06-01T00:00:00.000Z"),
  createdAt: new Date("2025-06-01T00:00:00.000Z"),
  updatedAt: new Date("2025-06-01T00:00:00.000Z"),
  emailVerifiedAt: null,
  sessionVersion: 0,
  ...overrides,
});

test("a first run creates the demo dataset with resolvable relationships", async () => {
  const { db, prisma } = createFakeDatabase();

  const summary = await runDemoSeed({ client: host(prisma), anchor: ANCHOR });

  assert.equal(summary.rolledBack, false);
  assert.deepEqual(summary.created, expectedCreates);
  assert.deepEqual(summary.skipped, []);

  const patients = idsOf(db, "patient");
  const departments = idsOf(db, "department");
  const rooms = idsOf(db, "oTRoom");
  const users = idsOf(db, "user");
  const schedules = idsOf(db, "schedule");
  const equipment = idsOf(db, "equipment");

  for (const schedule of rowsOf(db, "schedule")) {
    assert.ok(patients.has(String(schedule.patientId)), "patient exists");
    assert.ok(departments.has(String(schedule.departmentId)), "department exists");
    assert.ok(rooms.has(String(schedule.otRoomId)), "theatre exists");
    assert.ok(users.has(String(schedule.surgeonId)), "surgeon exists");
    assert.ok(users.has(String(schedule.createdById)), "creator exists");
  }

  for (const staff of rowsOf(db, "scheduleStaff")) {
    assert.ok(schedules.has(String(staff.scheduleId)), "staff schedule exists");
    assert.ok(users.has(String(staff.userId)), "staff user exists");
  }

  for (const assignment of rowsOf(db, "scheduleEquipment")) {
    assert.ok(schedules.has(String(assignment.scheduleId)), "equipment schedule exists");
    assert.ok(equipment.has(String(assignment.equipmentId)), "equipment exists");
  }

  for (const room of rowsOf(db, "oTRoom")) {
    assert.ok(departments.has(String(room.departmentId)), "theatre department exists");
  }
});

test("a second run creates nothing and leaves every table unchanged", async () => {
  const { db, prisma } = createFakeDatabase();

  await runDemoSeed({ client: host(prisma), anchor: ANCHOR });
  const before = rowCounts(db);

  const second = await runDemoSeed({ client: host(prisma), anchor: ANCHOR });

  assert.deepEqual(second.created, {});
  assert.deepEqual(rowCounts(db), before);
  assert.deepEqual(second.skipped, []);
  // Development keeps rewriting its own rows, but only in place
  assert.equal(second.updated.schedules, DEMO_SEED_CONFIG.schedules.length);
  assert.equal(second.updated.alerts, DEMO_SEED_CONFIG.alerts.length);
  assert.equal(rowCounts(db).user, DEMO_SEED_CONFIG.users.length);
  assert.equal(rowCounts(db).schedule, DEMO_SEED_CONFIG.schedules.length);
  assert.equal(rowCounts(db).auditLog, DEMO_SEED_CONFIG.auditLogs.length);
});

test("production reuses the existing administrator without touching credentials", async () => {
  const { db, prisma } = createFakeDatabase({ user: [existingAdmin()] });

  const summary = await runDemoSeed({
    client: host(prisma),
    mode: "production",
    userPassword: PRODUCTION_PASSWORD,
    anchor: ANCHOR,
  });

  const admins = rowsOf(db, "user").filter((row) => row.role === "ADMIN");

  assert.equal(admins.length, 1, "no second administrator is created");
  assert.equal(admins[0].id, existingAdmin().id);
  assert.equal(admins[0].passwordHash, "existing-production-hash");
  assert.equal(admins[0].status, "ACTIVE");
  assert.equal(summary.created.users, DEMO_SEED_CONFIG.users.length - 1);
  assert.equal(
    rowCounts(db).user,
    DEMO_SEED_CONFIG.users.length,
    "the demo admin is not created when production already has one",
  );
});

test("production reuses a matching record instead of overwriting it", async () => {
  const { db, prisma } = createFakeDatabase({
    user: [existingAdmin()],
    department: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "General Surgery",
        description: "Manually curated department",
        headDoctorId: null,
        isActive: false,
        createdAt: new Date("2025-02-01T00:00:00.000Z"),
        updatedAt: new Date("2025-02-01T00:00:00.000Z"),
      },
    ],
  });

  const summary = await runDemoSeed({
    client: host(prisma),
    mode: "production",
    userPassword: PRODUCTION_PASSWORD,
    anchor: ANCHOR,
  });

  const departments = rowsOf(db, "department").filter(
    (row) => row.name === "General Surgery",
  );

  assert.equal(departments.length, 1, "no duplicate department");
  assert.equal(departments[0].description, "Manually curated department");
  assert.equal(departments[0].isActive, false);
  assert.equal(summary.reused.departments, 1);
  assert.equal(
    summary.created.departments,
    DEMO_SEED_CONFIG.departments.length - 1,
  );
});

test("production skips a demo case whose slot is already taken", async () => {
  const { db, prisma } = createFakeDatabase();

  await runDemoSeed({ client: host(prisma), anchor: ANCHOR });

  const target = rowsOf(db, "schedule").find(
    (row) => row.procedure === "Neurosurgical Consultation Procedure",
  );
  assert.ok(target, "demo case exists after the first run");

  await prisma.schedule.deleteMany({ where: { id: target.id } });

  const otherPatient = rowsOf(db, "patient")[0];

  rowsOf(db, "schedule").push({
    id: "99999999-9999-4999-8999-999999999999",
    patientId: otherPatient.id,
    departmentId: target.departmentId,
    otRoomId: target.otRoomId,
    surgeonId: target.surgeonId,
    createdById: target.createdById,
    procedure: "Live case holding the theatre",
    scheduledDate: target.scheduledDate,
    startTime: target.startTime,
    endTime: target.endTime,
    status: "CONFIRMED",
    priority: "URGENT",
    clinicalNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const summary = await runDemoSeed({
    client: host(prisma),
    mode: "production",
    userPassword: PRODUCTION_PASSWORD,
    anchor: ANCHOR,
  });

  assert.ok(
    summary.skipped.some(
      (entry) =>
        entry.entity === "schedules" &&
        entry.key === "schedule-neurosurgery-scheduled",
    ),
    "the blocked demo case is reported",
  );
  assert.equal(
    rowsOf(db, "schedule").filter(
      (row) => row.procedure === "Neurosurgical Consultation Procedure",
    ).length,
    0,
    "the demo case is not forced into a taken slot",
  );

  const activeInRoom = rowsOf(db, "schedule").filter(
    (row) =>
      row.otRoomId === target.otRoomId &&
      row.status !== "CANCELLED" &&
      row.status !== "COMPLETED",
  );

  assert.equal(activeInRoom.length, 1, "the theatre keeps one active case");
});

test("refresh moves demo dates to the new day and keeps accounts and IDs stable", async () => {
  const { db, prisma } = createFakeDatabase({ user: [existingAdmin()] });

  await runDemoSeed({
    client: host(prisma),
    mode: "production",
    userPassword: PRODUCTION_PASSWORD,
    anchor: ANCHOR,
  });

  const usersBefore = rowsOf(db, "user").map((row) => ({
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    status: row.status,
  }));
  const scheduleIdsBefore = rowsOf(db, "schedule")
    .map((row) => row.id)
    .sort();
  const countsBefore = rowCounts(db);

  const later = new Date("2026-03-15T00:00:00.000Z");
  const summary = await runDemoSeed({
    client: host(prisma),
    mode: "production",
    refresh: true,
    userPassword: PRODUCTION_PASSWORD,
    anchor: later,
  });

  assert.equal(summary.refresh, true);
  assert.deepEqual(summary.created, {});
  assert.deepEqual(summary.skipped, []);
  assert.deepEqual(
    rowsOf(db, "user").map((row) => ({
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      role: row.role,
      status: row.status,
    })),
    usersBefore,
  );
  assert.deepEqual(
    rowsOf(db, "schedule")
      .map((row) => row.id)
      .sort(),
    scheduleIdsBefore,
  );
  const countsAfter = Object.fromEntries(
    Object.entries(rowCounts(db)).filter(
      ([table]) => table !== "scheduleConfirmation",
    ),
  );
  assert.deepEqual(countsAfter, countsBefore);

  const today = rowsOf(db, "schedule").find(
    (row) => row.id === stableId("schedule:schedule-general-confirmed"),
  );
  assert.ok(today);
  assert.equal(
    new Date(today.startTime as Date).toISOString(),
    "2026-03-15T09:00:00.000Z",
  );

  const past = rowsOf(db, "schedule").find(
    (row) => row.id === stableId("schedule:schedule-general-completed"),
  );
  assert.ok(past);
  assert.equal(
    new Date(past.startTime as Date).toISOString(),
    "2026-03-05T09:00:00.000Z",
  );

  const equipment = rowsOf(db, "equipment").find(
    (row) => row.id === stableId("equipment:equipment-anaesthesia"),
  );
  assert.ok(equipment);
  assert.equal(
    new Date(equipment.maintenanceDueAt as Date).toISOString(),
    "2026-04-14T00:00:00.000Z",
  );

  const alert = rowsOf(db, "alert").find(
    (row) => row.id === stableId("alert:alert-admin-schedule"),
  );
  assert.ok(alert);
  assert.equal(
    new Date(alert.createdAt as Date).toISOString(),
    "2026-03-15T00:00:00.000Z",
  );
});

test("a dry run reports the plan and keeps nothing", async () => {
  const { db, prisma } = createFakeDatabase();

  const summary = await runDemoSeed({
    client: host(prisma),
    dryRun: true,
    anchor: ANCHOR,
  });

  assert.equal(summary.rolledBack, true);
  assert.deepEqual(summary.created, expectedCreates);
  assert.deepEqual(rowCounts(db), {});
});

test("production seeding refuses an unconfirmed mode or a short password", async () => {
  const { prisma } = createFakeDatabase({ user: [existingAdmin()] });

  await assert.rejects(
    runDemoSeed({
      client: host(prisma),
      mode: "production",
      userPassword: "short",
      anchor: ANCHOR,
    }),
    /at least 12 characters/,
  );
});
