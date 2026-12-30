import type { ScheduleStatus, UserRole } from "@/generated/prisma/client";

// Status moves along a graph, not a free-form field; closed cases stay closed
const ALLOWED_STATUS_TRANSITIONS = {
  SCHEDULED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "DELAYED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "DELAYED"],
  DELAYED: ["CONFIRMED", "IN_PROGRESS", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
} satisfies Record<ScheduleStatus, readonly ScheduleStatus[]>;

export function isScheduleStatusTransitionAllowed(
  currentStatus: ScheduleStatus,
  nextStatus: ScheduleStatus,
) {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus].some(
    (status) => status === nextStatus,
  );
}

export function canReadIndividualSchedule(
  role: UserRole,
  isAssignedToUser: boolean,
) {
  return role !== "OT_STAFF" || isAssignedToUser;
}

// A doctor only sees cases in their own department
export function doctorCanAccessSchedule(
  schedule: {
    surgeonId: string;
    departmentId: string;
    staff: { userId: string }[];
  },
  userId: string,
  departmentId: string | null,
) {
  if (!departmentId) return false;
  if (schedule.departmentId !== departmentId) return false;

  return (
    schedule.surgeonId === userId ||
    schedule.staff.some((assignment) => assignment.userId === userId)
  );
}

export function redactScheduleClinicalNotes<
  T extends { clinicalNotes: unknown },
>(schedule: T) {
  return {
    ...schedule,
    clinicalNotes: null,
  };
}

// OT staff run the case without patient contact details or clinical notes
export function redactScheduleDetailsForOT<
  T extends {
    clinicalNotes?: unknown;
    notes?: unknown;
    patient?: {
    email?: unknown;
    phone?: unknown;
    dateOfBirth?: unknown;
    gender?: unknown;
    } | null;
  },
>(schedule: T) {
  const patient = schedule.patient ?? {};

  return {
    ...schedule,
    clinicalNotes: null,
    notes: Array.isArray(schedule.notes) ? [] : [],
    patient: {
      ...patient,
      email: null,
      phone: null,
      dateOfBirth: null,
      gender: null,
    },
  };
}
