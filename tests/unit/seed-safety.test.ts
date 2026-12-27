import assert from "node:assert/strict";
import test from "node:test";

import {
  assertSeedDatabaseTarget,
  demoRefreshConfigWarning,
  findScheduleConflicts,
  isDryRunRequested,
  isLoopbackHost,
  isProductionSeedConfirmed,
  planSeedWrite,
  schedulesOverlap,
  shouldRefreshDemoData,
  type ScheduleSlot,
} from "../../prisma/seed-safety";

const slot = (overrides: Partial<ScheduleSlot> = {}): ScheduleSlot => ({
  id: "schedule-a",
  patientId: "patient-a",
  otRoomId: "room-a",
  surgeonId: "surgeon-a",
  startTime: new Date("2026-01-05T09:00:00.000Z"),
  endTime: new Date("2026-01-05T10:00:00.000Z"),
  status: "SCHEDULED",
  ...overrides,
});

test("production reuses an existing row without rewriting it", () => {
  assert.deepEqual(
    planSeedWrite({
      mode: "production",
      existingId: "existing-id",
      expectedId: "stable-id",
    }),
    { action: "reuse", update: false },
  );
});

test("development keeps updating its own rows but refuses a foreign one", () => {
  assert.deepEqual(
    planSeedWrite({
      mode: "development",
      existingId: "stable-id",
      expectedId: "stable-id",
    }),
    { action: "reuse", update: true },
  );

  assert.deepEqual(
    planSeedWrite({
      mode: "development",
      existingId: "someone-elses-id",
      expectedId: "stable-id",
    }),
    { action: "conflict" },
  );

  assert.deepEqual(
    planSeedWrite({
      mode: "development",
      existingId: "someone-elses-id",
      expectedId: "stable-id",
      allowForeignId: true,
    }),
    { action: "reuse", update: true },
  );
});

test("a missing row is always created", () => {
  for (const mode of ["development", "production"] as const) {
    assert.deepEqual(planSeedWrite({ mode, expectedId: "stable-id" }), {
      action: "create",
    });
  }
});

test("half-open ranges touch without overlapping", () => {
  const first = slot();
  const adjacent = slot({
    id: "schedule-b",
    startTime: new Date("2026-01-05T10:00:00.000Z"),
    endTime: new Date("2026-01-05T11:00:00.000Z"),
  });

  assert.equal(schedulesOverlap(first, adjacent), false);
  assert.equal(
    schedulesOverlap(first, slot({ endTime: new Date("2026-01-05T09:30:00.000Z") })),
    true,
  );
});

test("conflicts are reported for a shared theatre, surgeon or patient", () => {
  const candidate = slot();

  for (const shared of [
    { otRoomId: "room-a" },
    { surgeonId: "surgeon-a" },
    { patientId: "patient-a" },
  ]) {
    const other = slot({
      id: "schedule-b",
      otRoomId: "room-b",
      surgeonId: "surgeon-b",
      patientId: "patient-b",
      ...shared,
    });

    assert.deepEqual(
      findScheduleConflicts(candidate, [other]).map((conflict) => conflict.id),
      ["schedule-b"],
      `expected a conflict when ${Object.keys(shared)[0]} matches`,
    );
  }
});

test("terminal cases and unrelated resources never conflict", () => {
  const candidate = slot();

  assert.deepEqual(
    findScheduleConflicts(candidate, [
      slot({ id: "cancelled", status: "CANCELLED" }),
      slot({ id: "completed", status: "COMPLETED" }),
      slot({
        id: "elsewhere",
        otRoomId: "room-b",
        surgeonId: "surgeon-b",
        patientId: "patient-b",
      }),
      slot({
        id: "later",
        startTime: new Date("2026-01-05T10:00:00.000Z"),
        endTime: new Date("2026-01-05T11:00:00.000Z"),
      }),
    ]),
    [],
  );

  assert.deepEqual(
    findScheduleConflicts(slot({ status: "CANCELLED" }), [
      slot({ id: "schedule-b" }),
    ]),
    [],
  );
});

test("the production confirmation accepts only explicit truthy values", () => {
  for (const value of ["true", "TRUE", "1", "yes", " true "]) {
    assert.equal(isProductionSeedConfirmed(value), true);
  }

  for (const value of [undefined, "", "false", "0", "production"]) {
    assert.equal(isProductionSeedConfirmed(value), false);
  }

  assert.equal(isDryRunRequested("1"), true);
  assert.equal(isDryRunRequested(undefined), false);
});

test("demo refresh runs only on production deploys or explicit requests", () => {
  assert.equal(shouldRefreshDemoData({}), false);
  assert.equal(shouldRefreshDemoData({ VERCEL: "1" }), false);
  assert.equal(
    shouldRefreshDemoData({ VERCEL: "1", VERCEL_ENV: "preview" }),
    false,
  );
  assert.equal(
    shouldRefreshDemoData({ VERCEL: "1", VERCEL_ENV: "production" }),
    true,
  );
  assert.equal(shouldRefreshDemoData({ SEED_REFRESH_DYNAMIC: "1" }), true);
  assert.equal(shouldRefreshDemoData({ SEED_REFRESH_DYNAMIC: "0" }), false);
});

test("postbuild demo refresh skips with a warning when its password is missing", () => {
  assert.equal(
    demoRefreshConfigWarning({}),
    "DEMO_SEED_PASSWORD is not set",
  );
  assert.equal(
    demoRefreshConfigWarning({ DEMO_SEED_PASSWORD: "   " }),
    "DEMO_SEED_PASSWORD is not set",
  );
  assert.match(
    demoRefreshConfigWarning({ DEMO_SEED_PASSWORD: "short-pass" }) ?? "",
    /at least 12 characters/,
  );
  assert.equal(
    demoRefreshConfigWarning({ DEMO_SEED_PASSWORD: "123456789012" }),
    null,
  );
});

test("the production target guard rejects loopback, test and unexpected hosts", () => {
  const production = { mode: "production" as const };

  assert.throws(() => assertSeedDatabaseTarget(undefined, production), /not configured/);
  assert.throws(() => assertSeedDatabaseTarget("not a url", production), /valid connection/);

  for (const host of [
    "localhost",
    "localhost.",
    "demo.localhost",
    "127.0.0.1",
    "127.0.0.2",
    "127.0.0.0",
    "127.1",
    "127.0.1",
    "127.255.255.254",
    "2130706434",
    "0x7f000002",
    "0177.0.0.2",
    "[::1]",
    "[0:0:0:0:0:0:0:1]",
    "[::ffff:127.0.0.1]",
    "[::ffff:127.0.0.2]",
    "[::ffff:7f00:1]",
    "[::ffff:7f00:2]",
    "[::127.0.0.1]",
  ]) {
    assert.throws(
      () =>
        assertSeedDatabaseTarget(
          `postgresql://user:pass@${host}:5432/medorch`,
          production,
        ),
      /loopback/,
      host,
    );
  }

  for (const host of [
    "::ffff:8.8.8.8",
    "::ffff:808:808",
    "2001:4860:4860::8888",
    "notlocalhost.example",
  ]) {
    assert.equal(isLoopbackHost(host), false, host);
  }

  assert.throws(
    () =>
      assertSeedDatabaseTarget(
        "postgresql://user:pass@db.example.com:5432/medorch_test",
        production,
      ),
    /test database/,
  );

  assert.throws(
    () =>
      assertSeedDatabaseTarget(
        "postgresql://user:pass@ep-a.eu-central-1.aws.neon.tech/medorch",
        { ...production, expectedHost: "ep-b.eu-central-1.aws.neon.tech" },
      ),
    /SEED_EXPECTED_HOST/,
  );

  assert.deepEqual(
    assertSeedDatabaseTarget(
      "postgresql://user:pass@ep-a-pooler.eu-central-1.aws.neon.tech/medorch?sslmode=require",
      { ...production, expectedHost: "ep-a-pooler.eu-central-1.aws.neon.tech" },
    ),
    { host: "ep-a-pooler.eu-central-1.aws.neon.tech", database: "medorch" },
  );
});

test("development seeding may target a loopback database", () => {
  assert.deepEqual(
    assertSeedDatabaseTarget(
      "postgresql://user:pass@localhost:5432/medorch",
      { mode: "development" },
    ),
    { host: "localhost", database: "medorch" },
  );
  assert.deepEqual(
    assertSeedDatabaseTarget(
      "postgresql://user:pass@127.0.0.2:5432/medorch",
      { mode: "development" },
    ),
    { host: "127.0.0.2", database: "medorch" },
  );
});
