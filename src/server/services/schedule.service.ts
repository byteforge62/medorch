import {
  createSchedule as createScheduleRecord,
  findScheduleById,
  findSchedules,
  findSchedulesForSurgeon,
  updateSchedule as updateScheduleRecord,
  updateScheduleStatus as updateScheduleStatusRecord,
  findOTRoomForSchedule,
  findPatientById,
  findDepartmentById,
  findSurgeonById,
  findScheduleConflicts,
  createScheduleStaff,
  deleteScheduleStaff,
  findScheduleStaff,
  findSchedulesForStaff,
  findUserForStaffAssignment,
  createScheduleEquipment,
  findEquipmentForAssignment,
  findScheduleEquipment,
  releaseScheduleEquipment,
  createScheduleNote,
  deleteScheduleNote,
  findScheduleNoteById,
  findScheduleNotes,
  updateScheduleNote,
  isUserAssignedToSchedule
} from "@/server/repositories/schedule.repository";
import { recordAudit } from "@/server/services/audit.service";
import { isScheduleStatusTransitionAllowed } from "@/server/auth/schedule-access";

export async function getSchedules() {
  return findSchedules();
}

export async function getSchedulesForSurgeon(userId: string) {
  return findSchedulesForSurgeon(userId);
}

export async function getSchedulesForStaff(userId: string) {
  return findSchedulesForStaff(userId);
}

export async function getScheduleById(id: string) {
  return findScheduleById(id);
}

export async function createSchedule(data: {
  patientId: string;
  departmentId: string;
  otRoomId: string;
  surgeonId: string;
  createdById: string;
  procedure: string;
  scheduledDate: Date;
  startTime: Date;
  endTime: Date;
  priority?:
  | "ELECTIVE"
  | "URGENT"
  | "EMERGENCY";
  clinicalNotes?: string;
}) {
  return createScheduleRecord(data);
}

export async function updateScheduleStatusById(
  id: string,
  status:
    | "SCHEDULED"
    | "CONFIRMED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED"
    | "DELAYED",
  actorUserId?: string
) {
  const existingSchedule = await findScheduleById(id);

  if (!existingSchedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  const currentStatus = existingSchedule.status;

  if (!isScheduleStatusTransitionAllowed(currentStatus, status)) {
    throw new Error("INVALID_STATUS_TRANSITION");
  }

  const schedule = await updateScheduleStatusRecord(
    id,
    status,
    currentStatus,
    actorUserId,
  );

  // The repository updates the status and writes its audit record
  // within the same transaction.
  return schedule;
}

export async function createScheduleWithValidation(
  data: {
    patientId: string;
    departmentId: string;
    otRoomId: string;
    surgeonId: string;
    createdById: string;
    procedure: string;
    scheduledDate: Date;
    startTime: Date;
    endTime: Date;
    priority?:
    | "ELECTIVE"
    | "URGENT"
    | "EMERGENCY";
    clinicalNotes?: string;
  },
  actorUserId?: string
) {
  const patient = await findPatientById(data.patientId);

  if (!patient) {
    throw new Error("PATIENT_NOT_FOUND");
  }

  const department = await findDepartmentById(
    data.departmentId,
  );

  if (!department) {
    throw new Error("DEPARTMENT_NOT_FOUND");
  }

  if (!department.isActive) {
    throw new Error("DEPARTMENT_INACTIVE");
  }

  const otRoom = await findOTRoomForSchedule(
    data.otRoomId,
  );

  if (!otRoom) {
    throw new Error("OT_ROOM_NOT_FOUND");
  }

  if (!otRoom.isActive) {
    throw new Error("OT_ROOM_INACTIVE");
  }

  if (otRoom.departmentId !== data.departmentId) {
    throw new Error("OT_ROOM_DEPARTMENT_MISMATCH");
  }

  if (otRoom.status === "MAINTENANCE") {
    throw new Error("OT_ROOM_MAINTENANCE");
  }

  if (otRoom.status === "DISABLED") {
    throw new Error("OT_ROOM_DISABLED");
  }

  const surgeon = await findSurgeonById(
    data.surgeonId,
  );

  if (!surgeon) {
    throw new Error("SURGEON_NOT_FOUND");
  }

  if (surgeon.role !== "DOCTOR") {
    throw new Error("INVALID_SURGEON");
  }

  if (surgeon.status !== "ACTIVE") {
    throw new Error("SURGEON_INACTIVE");
  }

  if (data.endTime <= data.startTime) {
    throw new Error("INVALID_TIME_RANGE");
  }

  /* Readable checks run first so the user gets "surgeon double-booked" rather
     than a raw constraint name. The GiST exclusion constraints still decide
     the race when two requests pass this check at the same instant. */
  const conflicts = await findScheduleConflicts({
    patientId: data.patientId,
    otRoomId: data.otRoomId,
    surgeonId: data.surgeonId,
    startTime: data.startTime,
    endTime: data.endTime,
  });

  if (conflicts.length > 0) {
    const roomConflict = conflicts.some(
      (conflict) => conflict.otRoomId === data.otRoomId,
    );

    if (roomConflict) {
      throw new Error("OT_ROOM_SCHEDULE_CONFLICT");
    }

    const surgeonConflict = conflicts.some(
      (conflict) => conflict.surgeonId === data.surgeonId,
    );

    if (surgeonConflict) {
      throw new Error("SURGEON_SCHEDULE_CONFLICT");
    }

    const patientConflict = conflicts.some(
      (conflict) => conflict.patientId === data.patientId,
    );

    if (patientConflict) {
      throw new Error("PATIENT_SCHEDULE_CONFLICT");
    }
  }
  const schedule = await createScheduleRecord(data);

  await recordAudit({
    userId: actorUserId,
    action: "CREATE",
    entity: "Schedule",
    entityId: schedule.id,
    description: `Schedule for procedure "${schedule.procedure}" was created.`,
    metadata: {
      patientId: schedule.patientId,
      departmentId: schedule.departmentId,
      otRoomId: schedule.otRoomId,
      surgeonId: schedule.surgeonId,
      priority: schedule.priority,
    },
  });

  return schedule;
}

export async function updateScheduleWithValidation(
  id: string,
  data: {
    patientId?: string;
    departmentId?: string;
    otRoomId?: string;
    surgeonId?: string;
    procedure?: string;
    scheduledDate?: Date;
    startTime?: Date;
    endTime?: Date;
    priority?:
    | "ELECTIVE"
    | "URGENT"
    | "EMERGENCY";
    clinicalNotes?: string | null;
  },
  actorUserId?: string
) {
  const existingSchedule = await findScheduleById(id);

  if (!existingSchedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  /* Completed and cancelled cases are the record of what happened. Editing
     them after the fact would rewrite history that has already been audited. */
  if (
    existingSchedule.status === "COMPLETED" ||
    existingSchedule.status === "CANCELLED"
  ) {
    throw new Error("SCHEDULE_IMMUTABLE");
  }

  /* A PATCH usually carries only the fields the user touched. Fill the rest
     from the stored case so the conflict check sees the schedule as it will
     exist after the update, not a half-populated object. */
  const patientId =
    data.patientId ?? existingSchedule.patientId;

  const departmentId =
    data.departmentId ?? existingSchedule.departmentId;

  const otRoomId =
    data.otRoomId ?? existingSchedule.otRoomId;

  const surgeonId =
    data.surgeonId ?? existingSchedule.surgeonId;

  const startTime =
    data.startTime ?? existingSchedule.startTime;

  const endTime =
    data.endTime ?? existingSchedule.endTime;

  const patient = await findPatientById(patientId);

  if (!patient) {
    throw new Error("PATIENT_NOT_FOUND");
  }

  const department = await findDepartmentById(departmentId);

  if (!department) {
    throw new Error("DEPARTMENT_NOT_FOUND");
  }

  if (!department.isActive) {
    throw new Error("DEPARTMENT_INACTIVE");
  }

  const otRoom = await findOTRoomForSchedule(otRoomId);

  if (!otRoom) {
    throw new Error("OT_ROOM_NOT_FOUND");
  }

  if (!otRoom.isActive) {
    throw new Error("OT_ROOM_INACTIVE");
  }

  if (otRoom.departmentId !== departmentId) {
    throw new Error("OT_ROOM_DEPARTMENT_MISMATCH");
  }

  if (
    otRoom.status === "MAINTENANCE" ||
    otRoom.status === "DISABLED"
  ) {
    throw new Error("OT_ROOM_UNAVAILABLE");
  }

  const surgeon = await findSurgeonById(surgeonId);

  if (!surgeon) {
    throw new Error("SURGEON_NOT_FOUND");
  }

  if (surgeon.role !== "DOCTOR") {
    throw new Error("INVALID_SURGEON");
  }

  if (surgeon.status !== "ACTIVE") {
    throw new Error("SURGEON_INACTIVE");
  }

  if (endTime <= startTime) {
    throw new Error("INVALID_TIME_RANGE");
  }

  const conflicts = await findScheduleConflicts({
    patientId,
    otRoomId,
    surgeonId,
    startTime,
    endTime,
    excludeScheduleId: id,
  });

  if (conflicts.length > 0) {
    const roomConflict = conflicts.some(
      (conflict) => conflict.otRoomId === otRoomId,
    );

    if (roomConflict) {
      throw new Error("OT_ROOM_SCHEDULE_CONFLICT");
    }

    const surgeonConflict = conflicts.some(
      (conflict) => conflict.surgeonId === surgeonId,
    );

    if (surgeonConflict) {
      throw new Error("SURGEON_SCHEDULE_CONFLICT");
    }
  }

  const patientConflict = conflicts.some(
    (conflict) => conflict.patientId === patientId,
  );

  if (patientConflict) {
    throw new Error("PATIENT_SCHEDULE_CONFLICT");
  }

  return updateScheduleRecord(id, data, actorUserId);
}

export async function getScheduleStaff(
  scheduleId: string,
) {
  const schedule = await findScheduleById(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  return findScheduleStaff(scheduleId);
}

export async function assignScheduleStaffById(
  scheduleId: string,
  data: {
    userId: string;
    role:
    | "SURGEON"
    | "NURSE"
    | "ANESTHETIST"
    | "TECHNICIAN"
    | "OTHER";
  },
  actorUserId?: string
) {
  const schedule = await findScheduleById(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  const user = await findUserForStaffAssignment(
    data.userId,
  );

  if (!user) {
    throw new Error("STAFF_USER_NOT_FOUND");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("STAFF_USER_INACTIVE");
  }

  const doctorRoles = ["SURGEON", "ANESTHETIST"] as const;

  if (doctorRoles.includes(data.role as (typeof doctorRoles)[number])) {
    if (user.role !== "DOCTOR" || !user.doctorProfile) {
      throw new Error("STAFF_ROLE_MISMATCH");
    }
  } else if (user.role !== "OT_STAFF") {
    throw new Error("STAFF_ROLE_MISMATCH");
  }

  // The repository creates the assignment and its audit record
  // within the same transaction.
  return createScheduleStaff(
    {
      scheduleId,
      userId: data.userId,
      role: data.role,
    },
    actorUserId,
  );
}

export async function removeScheduleStaffById(
  scheduleStaffId: string,
  scheduleId: string,
  actorUserId?: string,
) {
  return deleteScheduleStaff(
    scheduleStaffId,
    scheduleId,
    actorUserId,
  );
}

export async function getScheduleEquipment(
  scheduleId: string,
) {
  const schedule = await findScheduleById(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  return findScheduleEquipment(scheduleId);
}

export async function assignScheduleEquipmentById(
  scheduleId: string,
  equipmentId: string,
  actorUserId?: string
) {
  const schedule = await findScheduleById(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  const equipment = await findEquipmentForAssignment(
    equipmentId,
  );

  if (!equipment) {
    throw new Error("EQUIPMENT_NOT_FOUND");
  }

  if (equipment.status !== "AVAILABLE") {
    throw new Error("EQUIPMENT_UNAVAILABLE");
  }

  // The repository creates the assignment and audit record atomically.
  return createScheduleEquipment(
    { scheduleId, equipmentId },
    actorUserId,
  );
}

export async function releaseScheduleEquipmentById(
  equipmentAssignmentId: string,
  scheduleId: string,
  actorUserId?: string,
) {
  // The repository releases the assignment and writes its audit record atomically.
  return releaseScheduleEquipment(
    equipmentAssignmentId,
    scheduleId,
    actorUserId,
  );
}

export async function getScheduleNotes(
  scheduleId: string,
) {
  const schedule = await findScheduleById(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  return findScheduleNotes(scheduleId);
}

export async function createScheduleNoteById(
  scheduleId: string,
  authorId: string,
  content: string,
) {
  const schedule = await findScheduleById(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  // The repository creates the note and its audit record atomically.
  return createScheduleNote({ scheduleId, authorId, content });
}


export async function updateScheduleNoteById(
  noteId: string,
  scheduleId: string,
  authorId: string,
  content: string,
) {
  const note = await findScheduleNoteById(noteId);

  if (!note || note.scheduleId !== scheduleId) {
    throw new Error("SCHEDULE_NOTE_NOT_FOUND");
  }

  if (note.authorId !== authorId) {
    throw new Error("SCHEDULE_NOTE_FORBIDDEN");
  }

  // The repository updates the note and writes its audit record atomically.
  return updateScheduleNote(noteId, content, authorId);
}

export async function deleteScheduleNoteById(
  noteId: string,
  scheduleId: string,
  authorId: string,
) {
  const note = await findScheduleNoteById(noteId);

  if (!note || note.scheduleId !== scheduleId) {
    throw new Error("SCHEDULE_NOTE_NOT_FOUND");
  }

  if (note.authorId !== authorId) {
    throw new Error("SCHEDULE_NOTE_FORBIDDEN");
  }

  // The repository deletes the note and writes its audit record atomically.
  return deleteScheduleNote(noteId, authorId);
}

export async function isScheduleAssignedToUser(
  scheduleId: string,
  userId: string,
) {
  return isUserAssignedToSchedule(scheduleId, userId);
}
