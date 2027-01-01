import { UserRole } from "@/generated/prisma/enums";

// One permission matrix, used by the API to authorize and the UI to hide actions
export const ROLE_PERMISSIONS = {
    ADMIN: [
    "users:read",
    "users:manage",
    "departments:read",
    "departments:manage",
    "doctors:read",
    "doctors:manage",
    "otRooms:read",
    "otRooms:manage",
    "equipment:read",
    "equipment:manage",
    "schedules:read",
    "schedules:create",
    "schedules:manage",
    "schedules:staff:manage",
    "schedules:equipment:manage",
    "schedules:notes:manage",
    "patients:read",
    "patients:manage",
    "patients:clinical:read",
    "schedules:instructions:manage",
    "prescriptions:manage",
    "consultancies:manage",
    "triage:read",
    "triage:manage",
    "audit:read",
    "alerts:read",
    "alerts:manage",
    "alerts:create",
    "alerts:update",
    "alerts:delete",
  ],

  DOCTOR: [
    "departments:read",
    "otRooms:read",
    "equipment:read",
    "schedules:read",
    "schedules:manage",
    "schedules:notes:manage",
    "schedules:confirm",
    "schedules:instructions:manage",
    "prescriptions:manage",
    "consultancies:manage",
    "triage:read",
    "doctors:read",
    "patients:read",
    "patients:clinical:read",
    "alerts:read",
    "alerts:create",
    "alerts:update:own",
    "alerts:delete:own",

  ],

  OT_STAFF: [
    "departments:read",
    "otRooms:read",
    "equipment:read",
    "schedules:read",
    "schedules:confirm",
    "doctors:read",
    "triage:read",
    "triage:manage",
    "alerts:read",
    "alerts:create",
    "alerts:update:own",
    "alerts:delete:own",
  ],

  PATIENT: [
    "schedules:read:own",
    "schedules:instructions:read:own",
    "prescriptions:read:own",
    "consultancies:request",
    "consultancies:read:own",
    "triage:read",
    "alerts:read",
    "alerts:update:own",
    "alerts:delete:own",
  ],
} as const satisfies Record<UserRole, readonly string[]>;

export type Permission = (typeof ROLE_PERMISSIONS)[UserRole][number];

export function hasPermission(
  role: UserRole,
  permission: Permission,
): boolean {
  const permissions: readonly string[] = ROLE_PERMISSIONS[role];

  return permissions.includes(permission);
}