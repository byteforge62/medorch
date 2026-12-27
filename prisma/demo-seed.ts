import { createHash } from "node:crypto";

import type { Prisma } from "@/generated/prisma/client";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "@/server/auth/password";

import { DEMO_SEED_CONFIG } from "./demo-data";
import {
  findScheduleConflicts,
  planSeedWrite,
  type SeedMode,
} from "./seed-safety";

type SeedClient = Prisma.TransactionClient;

export type SeedTransactionHost = {
  $transaction<T>(
    run: (tx: SeedClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number },
  ): Promise<T>;
};

export type SeedSummary = {
  mode: SeedMode;
  refresh: boolean;
  dryRun: boolean;
  anchor: string;
  adminSource: "demo" | "existing production admin";
  created: Record<string, number>;
  updated: Record<string, number>;
  reused: Record<string, number>;
  skipped: { entity: string; key: string; reason: string }[];
  rolledBack: boolean;
};

export type DemoSeedOptions = {
  mode?: SeedMode;
  dryRun?: boolean;
  refresh?: boolean;
  userPassword?: string;
  anchor?: Date;
  client?: SeedTransactionHost;
};

let seedClient: PrismaClient | undefined;

function getSeedClient(): PrismaClient {
  if (!seedClient) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }

    seedClient = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });
  }

  return seedClient;
}

// Deterministic UUIDs let demo-owned records retain their IDs across repeated seed executions
export function stableId(key: string): string {
  const chars = createHash("sha256")
    .update(`medorch-demo:${key}`)
    .digest("hex")
    .slice(0, 32)
    .split("");

  chars[12] = "5";
  chars[16] = (
    (Number.parseInt(chars[16], 16) & 0x3) |
    0x8
  ).toString(16);

  const value = chars.join("");

  return [
    value.slice(0, 8),
    value.slice(8, 12),
    value.slice(12, 16),
    value.slice(16, 20),
    value.slice(20, 32),
  ].join("-");
}

export function startOfUtcDay(value: Date): Date {
  const result = new Date(value);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}

// Demo timelines are anchored to the seed day, so the dashboard always has a today
function dateAtOffset(anchor: Date, dayOffset: number, time = "00:00"): Date {
  const result = new Date(anchor);
  result.setUTCDate(result.getUTCDate() + dayOffset);

  const [hours, minutes] = time.split(":").map(Number);

  if (
    hours === undefined ||
    minutes === undefined ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Invalid demo time: ${time}`);
  }

  result.setUTCHours(hours, minutes, 0, 0);

  return result;
}

function dateOfBirth(value: string): Date {
  const parsed = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid demo date of birth: ${value}`);
  }

  return parsed;
}

function requiredId(
  map: Map<string, string>,
  key: string,
  entity: string,
): string {
  const id = map.get(key);

  if (!id) {
    throw new Error(`Missing ${entity} configuration reference: ${key}`);
  }

  return id;
}

function createSummary(
  mode: SeedMode,
  refresh: boolean,
  dryRun: boolean,
  anchor: Date,
): SeedSummary {
  return {
    mode,
    refresh,
    dryRun,
    anchor: anchor.toISOString(),
    adminSource: mode === "production" ? "existing production admin" : "demo",
    created: {},
    updated: {},
    reused: {},
    skipped: [],
    rolledBack: false,
  };
}

function tally(
  summary: SeedSummary,
  bucket: "created" | "updated" | "reused",
  entity: string,
) {
  summary[bucket][entity] = (summary[bucket][entity] ?? 0) + 1;
}

function skip(
  summary: SeedSummary,
  entity: string,
  key: string,
  reason: string,
) {
  summary.skipped.push({ entity, key, reason });
}

type SeedContext = {
  mode: SeedMode;
  refresh: boolean;
  anchor: Date;
  summary: SeedSummary;
  adminPasswordHash: string;
  demoPasswordHash: string;
};

const DRY_RUN_ROLLBACK = Symbol("medorch-demo-seed-dry-run");

/**
 * Writes the demo dataset in a single transaction. In production existing rows
 * are reused untouched and missing demo rows are only created when their slot
 * is free, so a re-run can neither duplicate nor overwrite live data. A
 * refresh replaces the demo-owned operational data (schedules, their children,
 * alerts and schedule audit rows) while never deleting accounts, auth/access
 * records or live rows.
 */
export async function runDemoSeed(
  options: DemoSeedOptions = {},
): Promise<SeedSummary> {
  const mode = options.mode ?? "development";
  const dryRun = options.dryRun === true;
  const refresh = options.refresh === true;

  if (process.env.NODE_ENV === "production" && mode !== "production") {
    throw new Error(
      "Demo seeding is disabled in production. Use `npm run db:seed:production` to acknowledge it explicitly.",
    );
  }

  if (mode === "production" && !isUsableProductionPassword(options.userPassword)) {
    throw new Error(
      "Production demo seeding needs DEMO_SEED_PASSWORD with at least 12 characters.",
    );
  }

  const anchor = startOfUtcDay(options.anchor ?? new Date());
  const summary = createSummary(mode, refresh, dryRun, anchor);

  // Hashed before the transaction opens so the write lock is not held during bcrypt
  const demoPasswordHash = await hashPassword(
    options.userPassword ?? DEMO_SEED_CONFIG.passwords.demo,
  );
  const adminPasswordHash =
    mode === "production"
      ? demoPasswordHash
      : await hashPassword(DEMO_SEED_CONFIG.passwords.admin);

  const host: SeedTransactionHost =
    options.client ?? (getSeedClient() as unknown as SeedTransactionHost);

  try {
    await host.$transaction(
      async (tx) => {
        await seedDemoData(tx, {
          mode,
          refresh,
          anchor,
          summary,
          adminPasswordHash,
          demoPasswordHash,
        });

        if (dryRun) throw DRY_RUN_ROLLBACK;
      },
      { maxWait: 20_000, timeout: 120_000 },
    );
  } catch (error) {
    if (error !== DRY_RUN_ROLLBACK) throw error;
    summary.rolledBack = true;
  }

  return summary;
}

function isUsableProductionPassword(value: string | undefined) {
  return typeof value === "string" && value.length >= 12;
}

async function seedDemoData(db: SeedClient, context: SeedContext) {
  const { mode, refresh, anchor, summary } = context;
  const isProduction = mode === "production";

  // Refresh replaces demo-owned operational rows (schedules and their
  // children, alerts, schedule audit rows, maintenance dates) and leaves
  // accounts, access data, identities and their IDs untouched.
  const dynamicWriteMode: SeedMode =
    isProduction && !refresh ? "production" : "development";
  const demoOwned = (ids: Map<string, string>, kind: string, key: string) =>
    ids.get(key) === stableId(`${kind}:${key}`);

  const userIds = new Map<string, string>();
  const departmentIds = new Map<string, string>();
  const doctorIds = new Map<string, string>();
  const patientIds = new Map<string, string>();
  const roomIds = new Map<string, string>();
  const equipmentIds = new Map<string, string>();
  const scheduleIds = new Map<string, string>();

  const recordIds = new Map<string, string>();

  const createdDepartments = new Set<string>();
  const createdRooms = new Set<string>();
  const createdEquipment = new Set<string>();

  for (const user of DEMO_SEED_CONFIG.users) {
    // Production never creates the demo admin; attribution uses the existing ACTIVE admin
    if (isProduction && user.key === "admin") {
      const existingAdmin = await db.user.findFirst({
        where: { role: "ADMIN", status: "ACTIVE" },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });

      if (!existingAdmin) {
        throw new Error(
          "Production demo seeding needs an existing ACTIVE administrator; none was found.",
        );
      }

      userIds.set(user.key, existingAdmin.id);
      recordIds.set(user.key, existingAdmin.id);
      tally(summary, "reused", "users");
      continue;
    }

    const expectedId = stableId(`user:${user.key}`);

    const existing = await db.user.findUnique({
      where: { email: user.email },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode,
      existingId: existing?.id,
      expectedId,
      allowForeignId: user.key === "admin",
    });

    if (decision.action === "conflict") {
      throw new Error(
        `User ${user.email} already exists but is not owned by this demo seed. ` +
          "No conflicting record was modified. Choose a different unique value in prisma/demo-data.ts if appropriate.",
      );
    }

    // Existing accounts are skipped untouched: no name, role, status or password change
    if (decision.action === "reuse" && !decision.update && existing) {
      tally(summary, "reused", "users");
      userIds.set(user.key, existing.id);
      recordIds.set(user.key, existing.id);
      continue;
    }

    const passwordHash =
      user.key === "admin" ? context.adminPasswordHash : context.demoPasswordHash;

    const approvedAt = user.status === "ACTIVE" ? new Date(anchor) : null;

    // SEED_VERIFIED_PATIENTS=1 marks seeded patients verified so local testing runs without SMTP
    const emailVerifiedAt =
      (process.env.SEED_VERIFIED_PATIENTS === "1" || isProduction) &&
      user.role === "PATIENT"
        ? new Date(anchor)
        : undefined;

    const saved = await db.user.upsert({
      where: { email: user.email },
      create: {
        id: expectedId,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        approvedAt,
        passwordHash,
        ...(emailVerifiedAt ? { emailVerifiedAt } : {}),
      },
      update: {
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        approvedAt,
        passwordHash,
        ...(emailVerifiedAt ? { emailVerifiedAt } : {}),
      },
    });

    tally(summary, decision.action === "create" ? "created" : "updated", "users");
    userIds.set(user.key, saved.id);
    recordIds.set(user.key, saved.id);
  }

  for (const department of DEMO_SEED_CONFIG.departments) {
    const expectedId = stableId(`department:${department.key}`);

    const existing = await db.department.findUnique({
      where: { name: department.name },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode,
      existingId: existing?.id,
      expectedId,
    });

    if (decision.action === "conflict") {
      throw new Error(
        `Department "${department.name}" already exists but is not owned by this demo seed. ` +
          "No conflicting record was modified. Choose a different unique value in prisma/demo-data.ts if appropriate.",
      );
    }

    if (decision.action === "reuse" && !decision.update && existing) {
      tally(summary, "reused", "departments");
      departmentIds.set(department.key, existing.id);
      recordIds.set(department.key, existing.id);
      continue;
    }

    const saved = await db.department.upsert({
      where: { name: department.name },
      create: {
        id: expectedId,
        name: department.name,
        description: department.description,
        isActive: department.isActive,
        headDoctorId: null,
      },
      update: {
        description: department.description,
        isActive: department.isActive,
      },
    });

    if (decision.action === "create") {
      tally(summary, "created", "departments");
      createdDepartments.add(department.key);
    } else {
      tally(summary, "updated", "departments");
    }

    departmentIds.set(department.key, saved.id);
    recordIds.set(department.key, saved.id);
  }

  for (const profile of DEMO_SEED_CONFIG.doctorProfiles) {
    const userId = requiredId(userIds, profile.userKey, "user");

    const departmentId = requiredId(
      departmentIds,
      profile.departmentKey,
      "department",
    );

    const expectedId = stableId(`doctor-profile:${profile.key}`);

    const existing = await db.doctorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode,
      existingId: existing?.id,
      expectedId,
    });

    if (decision.action === "conflict") {
      throw new Error(
        `Doctor profile "${profile.key}" already exists but is not owned by this demo seed. ` +
          "No conflicting record was modified. Choose a different unique value in prisma/demo-data.ts if appropriate.",
      );
    }

    if (decision.action === "reuse" && !decision.update && existing) {
      tally(summary, "reused", "doctorProfiles");
      doctorIds.set(profile.key, existing.id);
      recordIds.set(profile.key, existing.id);
      continue;
    }

    const saved = await db.doctorProfile.upsert({
      where: { userId },
      create: {
        id: expectedId,
        userId,
        departmentId,
        specialization: profile.specialization,
        licenseNumber: profile.licenseNumber,
      },
      update: {
        departmentId,
        specialization: profile.specialization,
        licenseNumber: profile.licenseNumber,
      },
    });

    tally(
      summary,
      decision.action === "create" ? "created" : "updated",
      "doctorProfiles",
    );
    doctorIds.set(profile.key, saved.id);
    recordIds.set(profile.key, saved.id);
  }

  for (const department of DEMO_SEED_CONFIG.departments) {
    // A reused department keeps whatever head of department production already has
    if (isProduction && !createdDepartments.has(department.key)) continue;

    const headDoctorId = requiredId(
      doctorIds,
      department.headDoctorKey,
      "doctor profile",
    );

    await db.department.update({
      where: {
        id: requiredId(departmentIds, department.key, "department"),
      },
      data: { headDoctorId },
    });
  }

  for (const patient of DEMO_SEED_CONFIG.patients) {
    const expectedId = stableId(`patient:${patient.key}`);

    const existing = await db.patient.findUnique({
      where: { patientCode: patient.patientCode },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode,
      existingId: existing?.id,
      expectedId,
    });

    if (decision.action === "conflict") {
      throw new Error(
        `Patient ${patient.patientCode} already exists but is not owned by this demo seed. ` +
          "No conflicting record was modified. Choose a different unique value in prisma/demo-data.ts if appropriate.",
      );
    }

    if (decision.action === "reuse" && !decision.update && existing) {
      tally(summary, "reused", "patients");
      patientIds.set(patient.key, existing.id);
      recordIds.set(patient.key, existing.id);
      continue;
    }

    const userId = patient.userKey
      ? requiredId(userIds, patient.userKey, "user")
      : null;

    const saved = await db.patient.upsert({
      where: { patientCode: patient.patientCode },
      create: {
        id: expectedId,
        patientCode: patient.patientCode,
        userId,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
        dateOfBirth: dateOfBirth(patient.dateOfBirth),
        gender: patient.gender,
        medicalHistory: patient.medicalHistory,
      },
      update: {
        userId,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
        dateOfBirth: dateOfBirth(patient.dateOfBirth),
        gender: patient.gender,
        medicalHistory: patient.medicalHistory,
      },
    });

    tally(
      summary,
      decision.action === "create" ? "created" : "updated",
      "patients",
    );
    patientIds.set(patient.key, saved.id);
    recordIds.set(patient.key, saved.id);
  }

  for (const room of DEMO_SEED_CONFIG.rooms) {
    const expectedId = stableId(`room:${room.key}`);

    const existing = await db.oTRoom.findUnique({
      where: { code: room.code },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode,
      existingId: existing?.id,
      expectedId,
    });

    if (decision.action === "conflict") {
      throw new Error(
        `Operating theatre "${room.code}" already exists but is not owned by this demo seed. ` +
          "No conflicting record was modified. Choose a different unique value in prisma/demo-data.ts if appropriate.",
      );
    }

    if (decision.action === "reuse" && !decision.update && existing) {
      tally(summary, "reused", "otRooms");
      roomIds.set(room.key, existing.id);
      recordIds.set(room.key, existing.id);
      continue;
    }

    const departmentId = requiredId(
      departmentIds,
      room.departmentKey,
      "department",
    );

    const saved = await db.oTRoom.upsert({
      where: { code: room.code },
      create: {
        id: expectedId,
        name: room.name,
        code: room.code,
        departmentId,
        capacity: room.capacity,
        status: room.status,
        isActive: room.isActive,
      },
      update: {
        name: room.name,
        departmentId,
        capacity: room.capacity,
        status: room.status,
        isActive: room.isActive,
      },
    });

    if (decision.action === "create") {
      tally(summary, "created", "otRooms");
      createdRooms.add(room.key);
    } else {
      tally(summary, "updated", "otRooms");
    }

    roomIds.set(room.key, saved.id);
    recordIds.set(room.key, saved.id);
  }

  for (const equipment of DEMO_SEED_CONFIG.equipment) {
    const expectedId = stableId(`equipment:${equipment.key}`);

    const existing = await db.equipment.findUnique({
      where: { serialNumber: equipment.serialNumber },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode:
        refresh && existing?.id === expectedId ? "development" : mode,
      existingId: existing?.id,
      expectedId,
    });

    if (decision.action === "conflict") {
      throw new Error(
        `Equipment "${equipment.serialNumber}" already exists but is not owned by this demo seed. ` +
          "No conflicting record was modified. Choose a different unique value in prisma/demo-data.ts if appropriate.",
      );
    }

    if (decision.action === "reuse" && !decision.update && existing) {
      tally(summary, "reused", "equipment");
      equipmentIds.set(equipment.key, existing.id);
      recordIds.set(equipment.key, existing.id);
      continue;
    }

    const departmentId = requiredId(
      departmentIds,
      equipment.departmentKey,
      "department",
    );

    const maintenanceDueAt =
      equipment.maintenanceDueInDays === null
        ? null
        : dateAtOffset(anchor, equipment.maintenanceDueInDays);

    const saved = await db.equipment.upsert({
      where: { serialNumber: equipment.serialNumber },
      create: {
        id: expectedId,
        name: equipment.name,
        category: equipment.category,
        serialNumber: equipment.serialNumber,
        departmentId,
        status: equipment.status,
        maintenanceDueAt,
      },
      update: {
        name: equipment.name,
        category: equipment.category,
        departmentId,
        status: equipment.status,
        maintenanceDueAt,
      },
    });

    if (decision.action === "create") {
      tally(summary, "created", "equipment");
      createdEquipment.add(equipment.key);
    } else {
      tally(summary, "updated", "equipment");
    }

    equipmentIds.set(equipment.key, saved.id);
    recordIds.set(equipment.key, saved.id);
  }

  const scheduleDataByKey = new Map<
    string,
    { id: string; startTime: Date; endTime: Date; status: string }
  >();

  const demoScheduleIds = DEMO_SEED_CONFIG.schedules.map((schedule) =>
    stableId(`schedule:${schedule.key}`),
  );
  const demoAlertIds = DEMO_SEED_CONFIG.alerts.map((alert) =>
    stableId(`alert:${alert.key}`),
  );
  const demoAuditIds = DEMO_SEED_CONFIG.auditLogs.map((log) =>
    stableId(`audit:${log.key}`),
  );

  // Refresh and local re-seeds replace the demo-owned operational data instead
  // of updating it in place. Old demo schedules and everything attached to
  // them (confirmations, notes, alerts and schedule audit entries) are removed
  // before the fresh dataset is written, so stale rows and duplicates cannot
  // build up. Accounts, auth/access rows, master data and live rows stay.
  const replaceOperationalData = !isProduction || refresh;
  const previous = {
    schedules: new Set<string>(),
    staff: new Set<string>(),
    equipment: new Set<string>(),
    notes: new Set<string>(),
    alerts: new Set<string>(),
    audits: new Set<string>(),
  };

  if (replaceOperationalData) {
    const oldSchedules = await db.schedule.findMany({
      where: { id: { in: demoScheduleIds } },
      select: { id: true },
    });
    const oldStaff = await db.scheduleStaff.findMany({
      where: { scheduleId: { in: demoScheduleIds } },
      select: { id: true, scheduleId: true, userId: true, role: true },
    });
    const oldEquipmentAssignments = await db.scheduleEquipment.findMany({
      where: { scheduleId: { in: demoScheduleIds } },
      select: { id: true, scheduleId: true, equipmentId: true },
    });
    const oldNotes = await db.scheduleNote.findMany({
      where: { scheduleId: { in: demoScheduleIds } },
      select: { id: true },
    });
    const oldConfirmations = await db.scheduleConfirmation.findMany({
      where: { scheduleId: { in: demoScheduleIds } },
      select: { id: true },
    });
    const oldAlerts = await db.alert.findMany({
      where: {
        OR: [
          { scheduleId: { in: demoScheduleIds } },
          { id: { in: demoAlertIds } },
        ],
      },
      select: { id: true },
    });

    for (const row of oldSchedules) previous.schedules.add(row.id);
    for (const row of oldStaff) {
      previous.staff.add(`${row.scheduleId}:${row.userId}:${row.role}`);
    }
    for (const row of oldEquipmentAssignments) {
      previous.equipment.add(`${row.scheduleId}:${row.equipmentId}`);
    }
    for (const row of oldNotes) previous.notes.add(row.id);
    for (const row of oldAlerts) previous.alerts.add(row.id);

    const relatedEntityIds = [
      ...demoScheduleIds,
      ...oldStaff.map((row) => row.id),
      ...oldEquipmentAssignments.map((row) => row.id),
      ...oldNotes.map((row) => row.id),
      ...oldConfirmations.map((row) => row.id),
      ...oldAlerts.map((row) => row.id),
      ...demoAlertIds,
    ];
    const auditWhere: Prisma.AuditLogWhereInput[] = [
      { id: { in: demoAuditIds } },
      { entityId: { in: relatedEntityIds } },
      ...demoScheduleIds.map((scheduleId) => ({
        metadata: { path: ["scheduleId"], equals: scheduleId },
      })),
    ];
    const oldAudits = await db.auditLog.findMany({
      where: { OR: auditWhere },
      select: { id: true },
    });

    for (const row of oldAudits) {
      if (demoAuditIds.includes(row.id)) previous.audits.add(row.id);
    }

    await db.scheduleConfirmation.deleteMany({
      where: { scheduleId: { in: demoScheduleIds } },
    });
    await db.scheduleStaff.deleteMany({
      where: { scheduleId: { in: demoScheduleIds } },
    });
    await db.scheduleEquipment.deleteMany({
      where: { scheduleId: { in: demoScheduleIds } },
    });
    await db.scheduleNote.deleteMany({
      where: { scheduleId: { in: demoScheduleIds } },
    });
    await db.alert.deleteMany({
      where: {
        OR: [
          { scheduleId: { in: demoScheduleIds } },
          { id: { in: demoAlertIds } },
        ],
      },
    });
    await db.schedule.deleteMany({ where: { id: { in: demoScheduleIds } } });

    if (oldAudits.length > 0) {
      await db.auditLog.deleteMany({
        where: { id: { in: oldAudits.map((row) => row.id) } },
      });
    }
  }

  for (const schedule of DEMO_SEED_CONFIG.schedules) {
    const id = stableId(`schedule:${schedule.key}`);

    const patientId = requiredId(patientIds, schedule.patientKey, "patient");

    const departmentId = requiredId(
      departmentIds,
      schedule.departmentKey,
      "department",
    );

    const otRoomId = requiredId(
      roomIds,
      schedule.roomKey,
      "operating theatre",
    );

    const surgeonId = requiredId(
      userIds,
      schedule.surgeonKey,
      "surgeon user",
    );

    const createdById = requiredId(
      userIds,
      schedule.createdByKey,
      "creator user",
    );

    const scheduledDate = dateAtOffset(anchor, schedule.dayOffset);

    const startTime = dateAtOffset(
      anchor,
      schedule.dayOffset,
      schedule.startTime,
    );

    if (
      !Number.isFinite(schedule.durationMinutes) ||
      schedule.durationMinutes <= 0
    ) {
      throw new Error(`Invalid duration for demo schedule "${schedule.key}".`);
    }

    const endTime = new Date(
      startTime.getTime() + schedule.durationMinutes * 60_000,
    );

    const existingById = await db.schedule.findUnique({
      where: { id },
      select: { id: true, startTime: true, endTime: true, status: true },
    });

    // Production keeps a demo case where production already placed it, unless refreshing dates
    if (existingById && isProduction && !refresh) {
      tally(summary, "reused", "schedules");
      scheduleIds.set(schedule.key, existingById.id);
      recordIds.set(schedule.key, existingById.id);
      scheduleDataByKey.set(schedule.key, {
        id: existingById.id,
        startTime: existingById.startTime,
        endTime: existingById.endTime,
        status: existingById.status,
      });
      continue;
    }

    // Match an older demo schedule by content before inserting, so a re-run cannot duplicate it
    const existingLegacySchedule = existingById
      ? null
      : await db.schedule.findFirst({
          where: {
            patientId,
            departmentId,
            otRoomId,
            surgeonId,
            procedure: schedule.procedure,
            startTime,
            endTime,
          },
          select: { id: true },
        });

    const existingScheduleId = existingById?.id ?? existingLegacySchedule?.id ?? null;
    const existedBefore = Boolean(existingScheduleId) || previous.schedules.has(id);
    const candidateId = existingScheduleId ?? id;

    const nearby = await db.schedule.findMany({
      where: {
        id: { notIn: [...demoScheduleIds, candidateId] },
        startTime: { lt: endTime },
        endTime: { gt: startTime },
        OR: [{ otRoomId }, { surgeonId }, { patientId }],
      },
      select: {
        id: true,
        otRoomId: true,
        surgeonId: true,
        patientId: true,
        startTime: true,
        endTime: true,
        status: true,
      },
    });

    const conflicts = findScheduleConflicts(
      {
        id: candidateId,
        patientId,
        otRoomId,
        surgeonId,
        startTime,
        endTime,
        status: schedule.status,
      },
      nearby,
    );

    // A live booking wins; the demo case is reported instead of forced in
    if (conflicts.length > 0) {
      skip(
        summary,
        "schedules",
        schedule.key,
        `slot overlaps ${conflicts.map((conflict) => conflict.id).join(", ")}; left untouched`,
      );
      continue;
    }

    const scheduleData = {
      patientId,
      departmentId,
      otRoomId,
      surgeonId,
      createdById,
      procedure: schedule.procedure,
      scheduledDate,
      startTime,
      endTime,
      status: schedule.status,
      priority: schedule.priority,
      clinicalNotes: schedule.clinicalNotes,
    };

    const saved = existingScheduleId
      ? await db.schedule.update({
          where: { id: existingScheduleId },
          data: scheduleData,
        })
      : await db.schedule.create({
          data: { id, ...scheduleData },
        });

    tally(
      summary,
      existedBefore ? "updated" : "created",
      "schedules",
    );
    scheduleIds.set(schedule.key, saved.id);
    recordIds.set(schedule.key, saved.id);
    scheduleDataByKey.set(schedule.key, {
      id: saved.id,
      startTime,
      endTime,
      status: schedule.status,
    });
  }

  // Replaced demo cases start fresh with no staff answers: old confirmation
  // rows were removed above and a missing row is treated as PENDING.

  const equipmentInUse = new Set<string>();
  const occupiedRooms = new Set<string>();

  for (const schedule of DEMO_SEED_CONFIG.schedules) {
    const scheduleId = scheduleIds.get(schedule.key);

    // A skipped or reused-away demo case carries no child rows
    if (!scheduleId) continue;

    const scheduleData = scheduleDataByKey.get(schedule.key);

    if (!scheduleData) {
      throw new Error(
        `Missing schedule timing information for ${schedule.key}.`,
      );
    }

    const isTerminal =
      schedule.status === "COMPLETED" || schedule.status === "CANCELLED";

    if (schedule.status === "IN_PROGRESS") {
      occupiedRooms.add(requiredId(roomIds, schedule.roomKey, "room"));
    }

    for (const assignment of schedule.staffAssignments) {
      const userId = requiredId(userIds, assignment.userKey, "staff user");

      const expectedId = stableId(
        `schedule-staff:${schedule.key}:${assignment.userKey}:${assignment.role}`,
      );

      const existing = await db.scheduleStaff.findUnique({
        where: {
          scheduleId_userId_role: {
            scheduleId,
            userId,
            role: assignment.role,
          },
        },
        select: { id: true },
      });

      const decision = planSeedWrite({
        mode: dynamicWriteMode,
        existingId: existing?.id,
        expectedId,
        allowForeignId: true,
      });

      if (decision.action === "reuse" && !decision.update) {
        tally(summary, "reused", "scheduleStaff");
        continue;
      }

      await db.scheduleStaff.upsert({
        where: {
          scheduleId_userId_role: {
            scheduleId,
            userId,
            role: assignment.role,
          },
        },
        create: {
          id: expectedId,
          scheduleId,
          userId,
          role: assignment.role,
          assignedAt: scheduleData.startTime,
        },
        update: {
          assignedAt: scheduleData.startTime,
        },
      });

      tally(
        summary,
        existing || previous.staff.has(`${scheduleId}:${userId}:${assignment.role}`)
          ? "updated"
          : "created",
        "scheduleStaff",
      );
    }

    for (const equipmentKey of schedule.equipmentKeys) {
      const equipmentId = requiredId(
        equipmentIds,
        equipmentKey,
        "equipment",
      );

      const expectedId = stableId(
        `schedule-equipment:${schedule.key}:${equipmentKey}`,
      );

      const existing = await db.scheduleEquipment.findUnique({
        where: { scheduleId_equipmentId: { scheduleId, equipmentId } },
        select: { id: true },
      });

      const decision = planSeedWrite({
        mode: dynamicWriteMode,
        existingId: existing?.id,
        expectedId,
        allowForeignId: true,
      });

      if (decision.action === "reuse" && !decision.update) {
        tally(summary, "reused", "scheduleEquipment");
      } else {
        await db.scheduleEquipment.upsert({
          where: { scheduleId_equipmentId: { scheduleId, equipmentId } },
          create: {
            id: expectedId,
            scheduleId,
            equipmentId,
            assignedAt: scheduleData.startTime,
            releasedAt: isTerminal ? scheduleData.endTime : null,
          },
          update: {
            assignedAt: scheduleData.startTime,
            releasedAt: isTerminal ? scheduleData.endTime : null,
          },
        });

        tally(
          summary,
          existing || previous.equipment.has(`${scheduleId}:${equipmentId}`)
            ? "updated"
            : "created",
          "scheduleEquipment",
        );
      }

      if (!isTerminal) {
        equipmentInUse.add(equipmentId);
      }
    }

    for (const note of schedule.notes) {
      const authorId = requiredId(userIds, note.authorKey, "note author");

      const id = stableId(`schedule-note:${note.key}`);

      const existing = await db.scheduleNote.findUnique({
        where: { id },
        select: { id: true },
      });

      const decision = planSeedWrite({
        mode: dynamicWriteMode,
        existingId: existing?.id,
        expectedId: id,
        allowForeignId: true,
      });

      if (decision.action === "reuse" && !decision.update) {
        tally(summary, "reused", "scheduleNotes");
        continue;
      }

      await db.scheduleNote.upsert({
        where: { id },
        create: {
          id,
          scheduleId,
          authorId,
          content: note.content,
        },
        update: {
          scheduleId,
          authorId,
          content: note.content,
        },
      });

      tally(
        summary,
        existing || previous.notes.has(id) ? "updated" : "created",
        "scheduleNotes",
      );
    }
  }

  // Resource status is synced for demo-owned rows; production refresh may also update them
  for (const room of DEMO_SEED_CONFIG.rooms) {
    if (
      isProduction &&
      !createdRooms.has(room.key) &&
      !(refresh && demoOwned(roomIds, "room", room.key))
    ) {
      continue;
    }

    const id = requiredId(roomIds, room.key, "room");

    await db.oTRoom.update({
      where: { id },
      data: {
        status: occupiedRooms.has(id) ? "OCCUPIED" : room.status,
      },
    });
  }

  for (const equipment of DEMO_SEED_CONFIG.equipment) {
    if (
      isProduction &&
      !createdEquipment.has(equipment.key) &&
      !(refresh && demoOwned(equipmentIds, "equipment", equipment.key))
    ) {
      continue;
    }

    const id = requiredId(equipmentIds, equipment.key, "equipment");

    await db.equipment.update({
      where: { id },
      data: {
        status: equipmentInUse.has(id) ? "IN_USE" : equipment.status,
      },
    });
  }

  for (const alert of DEMO_SEED_CONFIG.alerts) {
    const userId = requiredId(userIds, alert.userKey, "alert recipient");

    const scheduleId = alert.scheduleKey
      ? scheduleIds.get(alert.scheduleKey)
      : null;

    if (alert.scheduleKey && !scheduleId) {
      skip(summary, "alerts", alert.key, "linked demo schedule was not created");
      continue;
    }

    const id = stableId(`alert:${alert.key}`);
    const createdAt = dateAtOffset(anchor, alert.dayOffset);

    const existing = await db.alert.findUnique({
      where: { id },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode: dynamicWriteMode,
      existingId: existing?.id,
      expectedId: id,
      allowForeignId: true,
    });

    if (decision.action === "reuse" && !decision.update) {
      tally(summary, "reused", "alerts");
      continue;
    }

    await db.alert.upsert({
      where: { id },
      create: {
        id,
        userId,
        scheduleId: scheduleId ?? null,
        type: alert.type,
        title: alert.title,
        message: alert.message,
        severity: alert.severity,
        isRead: alert.isRead,
        readAt: alert.isRead ? createdAt : null,
        createdAt,
      },
      update: {
        userId,
        scheduleId: scheduleId ?? null,
        type: alert.type,
        title: alert.title,
        message: alert.message,
        severity: alert.severity,
        isRead: alert.isRead,
        readAt: alert.isRead ? createdAt : null,
        createdAt,
      },
    });

    tally(
      summary,
      existing || previous.alerts.has(id) ? "updated" : "created",
      "alerts",
    );
  }

  for (const log of DEMO_SEED_CONFIG.auditLogs) {
    const userId = requiredId(userIds, log.actorKey, "audit actor");

    const entityId = recordIds.get(log.entityKey);

    // An audit entry is only useful when its subject exists
    if (!entityId) {
      skip(summary, "auditLogs", log.key, "referenced demo record was not created");
      continue;
    }

    const id = stableId(`audit:${log.key}`);
    const createdAt = dateAtOffset(anchor, log.dayOffset);

    const existing = await db.auditLog.findUnique({
      where: { id },
      select: { id: true },
    });

    const decision = planSeedWrite({
      mode: dynamicWriteMode,
      existingId: existing?.id,
      expectedId: id,
      allowForeignId: true,
    });

    if (decision.action === "reuse" && !decision.update) {
      tally(summary, "reused", "auditLogs");
      continue;
    }

    await db.auditLog.upsert({
      where: { id },
      create: {
        id,
        userId,
        action: log.action,
        entity: log.entity,
        entityId,
        description: log.description,
        metadata: { ...log.metadata },
        createdAt,
      },
      update: {
        userId,
        action: log.action,
        entity: log.entity,
        entityId,
        description: log.description,
        metadata: { ...log.metadata },
        createdAt,
      },
    });

    tally(
      summary,
      existing || previous.audits.has(id) ? "updated" : "created",
      "auditLogs",
    );
  }
}

export function printSeedSummary(summary: SeedSummary) {
  if (summary.dryRun) {
    console.log("[seed] Dry run complete: the transaction was rolled back.");
  } else {
    console.log("[seed] MedOrch demo data seeded successfully.");
  }

  console.log({
    mode: summary.mode,
    refresh: summary.refresh,
    anchor: summary.anchor,
    admin: summary.adminSource,
    created: summary.created,
    updated: summary.updated,
    reused: summary.reused,
    skipped: summary.skipped.length,
  });

  for (const entry of summary.skipped) {
    console.warn(
      `[seed] skipped ${entry.entity} "${entry.key}": ${entry.reason}`,
    );
  }
}

export async function disconnectDemoSeed(): Promise<void> {
  await seedClient?.$disconnect();
  seedClient = undefined;
}
