import { prisma } from "@/server/db/prisma";

/**
 * One small database round trip that changes whenever dashboard data changes:
 * schedules, confirmations, alerts, staffing, equipment, notes and registers.
 */
export async function getLiveDataVersion(): Promise<string> {
  const rows = await prisma.$queryRaw<{ version: string }[]>`
    SELECT concat_ws('|',
      (SELECT COALESCE(MAX("updatedAt")::text, '-') || ':' || COUNT(*)::text FROM "Schedule"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') || ':' || COUNT(*)::text FROM "ScheduleConfirmation"),
      (SELECT COALESCE(MAX("createdAt")::text, '-') || ':' || COALESCE(MAX("readAt")::text, '-') || ':' || COUNT(*)::text FROM "Alert"),
      (SELECT COALESCE(MAX("assignedAt")::text, '-') || ':' || COUNT(*)::text FROM "ScheduleStaff"),
      (SELECT COALESCE(MAX("assignedAt")::text, '-') || ':' || COALESCE(MAX("releasedAt")::text, '-') || ':' || COUNT(*)::text FROM "ScheduleEquipment"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') || ':' || COUNT(*)::text FROM "ScheduleNote"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') || ':' || COUNT(*)::text FROM "Equipment"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') FROM "OTRoom"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') || ':' || COUNT(*)::text FROM "DoctorProfile"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') || ':' || COUNT(*)::text FROM "User"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') FROM "Patient"),
      (SELECT COALESCE(MAX("updatedAt")::text, '-') FROM "Department"),
      (SELECT COALESCE(MAX("createdAt")::text, '-') || ':' || COUNT(*)::text FROM "AuditLog")
    ) AS version
  `;

  return rows[0]?.version ?? "0";
}
