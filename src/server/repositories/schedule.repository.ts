import { prisma } from "@/server/db/prisma";
import { createAuditLog } from "@/server/repositories/audit.repository";

export async function findSchedules(options?: {
  surgeonId?: string;
  departmentId?: string;
}) {
  return prisma.schedule.findMany({
    where: {
      ...(options?.surgeonId ? { surgeonId: options.surgeonId } : {}),
      ...(options?.departmentId ? { departmentId: options.departmentId } : {}),
    },
    orderBy: {
      scheduledDate: "desc",
    },
    select: {
      id: true,
      patientId: true,
      departmentId: true,
      otRoomId: true,
      surgeonId: true,
      createdById: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
      endTime: true,
      status: true,
      priority: true,
      clinicalNotes: true,
      createdAt: true,
      updatedAt: true,

      patient: {
        select: {
          id: true,
          patientCode: true,
          name: true,
          phone: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
        },
      },

      otRoom: {
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
        },
      },

      surgeon: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}

export async function findSchedulesForSurgeon(
  userId: string,
  departmentId?: string,
) {
  return prisma.schedule.findMany({
    where: {
      surgeonId: userId,
      ...(departmentId ? { departmentId } : {}),
    },
    orderBy: [
      { scheduledDate: "asc" },
      { startTime: "asc" },
    ],
    select: {
      id: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
      endTime: true,
      status: true,
      priority: true,
      patient: {
        select: {
          name: true,
          patientCode: true,
        },
      },
      department: {
        select: {
          name: true,
        },
      },
      otRoom: {
        select: {
          name: true,
          code: true,
        },
      },
      confirmations: {
        where: { userId },
        select: {
          id: true,
          status: true,
          note: true,
          respondedAt: true,
          lastActionAt: true,
        },
      },
    },
  });
}

// Separate from findSchedules() to keep the /api/schedules shape unchanged
export async function findSchedulesForWorkspace(options?: {
  assignedUserId?: string;
  surgeonId?: string;
  departmentId?: string;
  from?: Date;
  to?: Date;
}) {
  const range =
    options?.from && options?.to
      ? {
        startTime: { lt: options.to },
        endTime: { gt: options.from },
      }
      : {};

  return prisma.schedule.findMany({
    where: {
      ...(options?.assignedUserId
        ? {
          staff: {
            some: {
              userId: options.assignedUserId,
            },
          },
        }
        : {}),
      ...(options?.surgeonId ? { surgeonId: options.surgeonId } : {}),
      ...(options?.departmentId
        ? { departmentId: options.departmentId }
        : {}),
      ...range,
    },
    orderBy: [
      { startTime: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
      patientId: true,
      departmentId: true,
      otRoomId: true,
      surgeonId: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
      endTime: true,
      status: true,
      priority: true,
      clinicalNotes: true,
      updatedAt: true,

      patient: {
        select: {
          id: true,
          patientCode: true,
          name: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },

      otRoom: {
        select: {
          id: true,
          name: true,
          code: true,
          departmentId: true,
          status: true,
          isActive: true,
        },
      },

      surgeon: {
        select: {
          id: true,
          name: true,
          status: true,
        },
      },

      staff: {
        orderBy: {
          assignedAt: "asc",
        },
        select: {
          id: true,
          userId: true,
          role: true,
          assignedAt: true,
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },

      confirmations: {
        select: {
          userId: true,
          status: true,
          note: true,
          respondedAt: true,
        },
      },

      equipment: {
        orderBy: {
          assignedAt: "asc",
        },
        select: {
          id: true,
          equipmentId: true,
          assignedAt: true,
          releasedAt: true,
          equipment: {
            select: {
              id: true,
              name: true,
              category: true,
              serialNumber: true,
              status: true,
            },
          },
        },
      },
    },
  });
}

export async function findScheduleById(id: string) {
  return prisma.schedule.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      patientId: true,
      departmentId: true,
      otRoomId: true,
      surgeonId: true,
      createdById: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
      endTime: true,
      status: true,
      priority: true,
      clinicalNotes: true,
      createdAt: true,
      updatedAt: true,

      patient: {
        select: {
          id: true,
          patientCode: true,
          name: true,
          email: true,
          phone: true,
          dateOfBirth: true,
          gender: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
        },
      },

      otRoom: {
        select: {
          id: true,
          name: true,
          code: true,
          capacity: true,
          status: true,
          isActive: true,
        },
      },

      surgeon: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      staff: {
        select: {
          id: true,
          userId: true,
          role: true,
          assignedAt: true,

          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },

      confirmations: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          userId: true,
          status: true,
          note: true,
          respondedAt: true,
          remindedAt: true,
          lastActionAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      },

      equipment: {
        select: {
          id: true,
          equipmentId: true,
          assignedAt: true,
          releasedAt: true,

          equipment: {
            select: {
              id: true,
              name: true,
              category: true,
              serialNumber: true,
              status: true,
            },
          },
        },
      },

      notes: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          authorId: true,
          content: true,
          createdAt: true,
          updatedAt: true,

          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });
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
  return prisma.$transaction(async (tx) => {
    const schedule = await tx.schedule.create({
      data,
      select: {
        id: true,
        patientId: true,
        departmentId: true,
        otRoomId: true,
        surgeonId: true,
        createdById: true,
        procedure: true,
        scheduledDate: true,
        startTime: true,
        endTime: true,
        status: true,
        priority: true,
        clinicalNotes: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.scheduleConfirmation.upsert({
      where: {
        scheduleId_userId: {
          scheduleId: schedule.id,
          userId: schedule.surgeonId,
        },
      },
      create: {
        scheduleId: schedule.id,
        userId: schedule.surgeonId,
      },
      update: {},
    });

    return schedule;
  });
}

export async function updateSchedule(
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
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const previous = await tx.schedule.findUnique({
      where: { id },
      select: { startTime: true, endTime: true, surgeonId: true },
    });

    const schedule = await tx.schedule.update({
      where: { id },
      data,
      select: {
        id: true,
        patientId: true,
        departmentId: true,
        otRoomId: true,
        surgeonId: true,
        createdById: true,
        procedure: true,
        scheduledDate: true,
        startTime: true,
        endTime: true,
        status: true,
        priority: true,
        clinicalNotes: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (previous) {
      const timeChanged =
        schedule.startTime.getTime() !== previous.startTime.getTime() ||
        schedule.endTime.getTime() !== previous.endTime.getTime();

      // A moved case needs fresh answers because availability was for another slot
      if (timeChanged) {
        await tx.scheduleConfirmation.updateMany({
          where: { scheduleId: schedule.id },
          data: {
            status: "PENDING",
            note: null,
            respondedAt: null,
            remindedAt: null,
            lastActionAt: null,
          },
        });
      }

      if (schedule.surgeonId !== previous.surgeonId) {
        const oldSurgeonStaff = await tx.scheduleStaff.findFirst({
          where: { scheduleId: schedule.id, userId: previous.surgeonId },
          select: { id: true },
        });

        if (!oldSurgeonStaff) {
          await tx.scheduleConfirmation.deleteMany({
            where: { scheduleId: schedule.id, userId: previous.surgeonId },
          });
        }

        await tx.scheduleConfirmation.upsert({
          where: {
            scheduleId_userId: {
              scheduleId: schedule.id,
              userId: schedule.surgeonId,
            },
          },
          create: {
            scheduleId: schedule.id,
            userId: schedule.surgeonId,
          },
          update: {},
        });
      }
    }

    await createAuditLog(
      {
        userId: actorUserId,
        action: "UPDATE",
        entity: "Schedule",
        entityId: schedule.id,
        description: `Schedule for procedure "${schedule.procedure}" was updated.`,
        metadata: {
          scheduleId: schedule.id,
        },
      },
      tx,
    );

    return schedule;
  });
}

export async function updateScheduleStatus(
  id: string,
  status:
    | "SCHEDULED"
    | "CONFIRMED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED"
    | "DELAYED",
  expectedStatus:
    | "SCHEDULED"
    | "CONFIRMED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED"
    | "DELAYED",
  actorUserId?: string
) {
  return prisma.$transaction(async (tx) => {
    // Compare-and-set: count 0 means someone else changed it, so report a conflict
    const update = await tx.schedule.updateMany({
      where: {
        id,
        status: expectedStatus,
      },
      data: {
        status,
      },
    });

    if (update.count !== 1) {
      const schedule = await tx.schedule.findUnique({
        where: { id },
        select: { id: true },
      });

      throw new Error(
        schedule ? "SCHEDULE_STATUS_CONFLICT" : "SCHEDULE_NOT_FOUND",
      );
    }

    const schedule = await tx.schedule.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        procedure: true,
        scheduledDate: true,
        startTime: true,
        endTime: true,
        status: true,
        priority: true,
        updatedAt: true,
      },
    });

    const auditAction =
      status === "COMPLETED"
        ? "COMPLETE"
        : status === "CANCELLED"
          ? "CANCEL"
          : "UPDATE";

    await createAuditLog(
      {
        userId: actorUserId,
        action: auditAction,
        entity: "Schedule",
        entityId: schedule.id,
        description: `Schedule status changed to ${status}.`,
        metadata: { status },
      },
      tx,
    );

    return schedule;
  });
}

export async function findPatientById(id: string) {
  return prisma.patient.findUnique({
    where: { id },
    select: { id: true },
  });
}

export async function findDepartmentById(id: string) {
  return prisma.department.findUnique({
    where: { id },
    select: {
      id: true,
      isActive: true,
    },
  });
}

export async function findOTRoomForSchedule(id: string) {
  return prisma.oTRoom.findUnique({
    where: { id },
    select: {
      id: true,
      departmentId: true,
      status: true,
      isActive: true,
    },
  });
}

export async function findSurgeonById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      role: true,
      status: true,
    },
  });
}

// Half-open interval overlap: [start, end)
export async function findScheduleConflicts(data: {
  patientId: string;
  otRoomId: string;
  surgeonId: string;
  startTime: Date;
  endTime: Date;
  excludeScheduleId?: string;
}) {
  return prisma.schedule.findMany({
    where: {
      id: data.excludeScheduleId
        ? { not: data.excludeScheduleId }
        : undefined,

      status: {
        notIn: ["CANCELLED", "COMPLETED"],
      },

      startTime: {
        lt: data.endTime,
      },

      endTime: {
        gt: data.startTime,
      },

      OR: [
        {
          otRoomId: data.otRoomId,
        },
        {
          surgeonId: data.surgeonId,
        },
        {
          patientId: data.patientId,
        }
      ],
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
}


export async function findSchedulesForStaff(userId: string) {
  return prisma.scheduleStaff.findMany({
    where: {
      userId,
    },
    orderBy: {
      assignedAt: "asc",
    },
    select: {
      id: true,
      role: true,
      assignedAt: true,
      schedule: {
        select: {
          id: true,
          procedure: true,
          scheduledDate: true,
          startTime: true,
          endTime: true,
          status: true,
          priority: true,
          patient: {
            select: {
              name: true,
              patientCode: true,
            },
          },
          department: {
            select: {
              name: true,
            },
          },
          otRoom: {
            select: {
              name: true,
              code: true,
            },
          },
          confirmations: {
            where: { userId },
            select: {
              id: true,
              status: true,
              note: true,
              respondedAt: true,
              lastActionAt: true,
            },
          },
        },
      },
    },
  });
}


export async function findScheduleStaff(
  scheduleId: string,
) {
  return prisma.scheduleStaff.findMany({
    where: {
      scheduleId,
    },
    orderBy: {
      assignedAt: "asc",
    },
    select: {
      id: true,
      scheduleId: true,
      userId: true,
      role: true,
      assignedAt: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
        },
      },
    },
  });
}


export async function isUserAssignedToSchedule(
  scheduleId: string,
  userId: string,
) {
  const assignment = await prisma.scheduleStaff.findFirst({
    where: {
      scheduleId,
      userId,
    },
    select: {
      id: true,
    },
  });

  return assignment !== null;
}

export async function findUserForStaffAssignment(
  userId: string,
) {
  return prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      role: true,
      status: true,
      doctorProfile: {
        select: {
          id: true,
          specialization: true,
          licenseNumber: true,
        }
      }
    },
  });
}

export async function createScheduleStaff(
  data: {
    scheduleId: string;
    userId: string;
    role:
    | "SURGEON"
    | "NURSE"
    | "ANESTHETIST"
    | "TECHNICIAN"
    | "OTHER";
  },
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const staff = await tx.scheduleStaff.create({
      data,
      select: {
        id: true,
        scheduleId: true,
        userId: true,
        role: true,
        assignedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
          },
        },
      },
    });

    await tx.scheduleConfirmation.upsert({
      where: {
        scheduleId_userId: {
          scheduleId: data.scheduleId,
          userId: data.userId,
        },
      },
      create: {
        scheduleId: data.scheduleId,
        userId: data.userId,
      },
      update: {},
    });

    await createAuditLog(
      {
        userId: actorUserId,
        action: "CREATE",
        entity: "ScheduleStaff",
        entityId: staff.id,
        description: `Staff member was assigned to schedule ${data.scheduleId}.`,
        metadata: {
          scheduleId: data.scheduleId,
          staffUserId: data.userId,
          role: data.role,
        },
      },
      tx,
    );

    return staff;
  });
}

export async function deleteScheduleStaff(
  id: string,
  scheduleId: string,
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const staff = await tx.scheduleStaff.delete({
      where: {
        id,
        scheduleId,
      },
    });

    const schedule = await tx.schedule.findUnique({
      where: { id: scheduleId },
      select: { surgeonId: true },
    });
    const remaining = await tx.scheduleStaff.findFirst({
      where: { scheduleId, userId: staff.userId },
      select: { id: true },
    });

    // A removed staff member loses their pending answer unless they are the surgeon
    if (schedule && schedule.surgeonId !== staff.userId && !remaining) {
      await tx.scheduleConfirmation.deleteMany({
        where: { scheduleId, userId: staff.userId },
      });
    }

    await createAuditLog(
      {
        userId: actorUserId,
        action: "DELETE",
        entity: "ScheduleStaff",
        entityId: staff.id,
        description: "Staff member was removed from a schedule.",
        metadata: {
          scheduleId: staff.scheduleId,
          staffUserId: staff.userId,
          role: staff.role,
        },
      },
      tx,
    );

    return staff;
  });
}

export async function findScheduleEquipment(
  scheduleId: string,
) {
  return prisma.scheduleEquipment.findMany({
    where: {
      scheduleId,
    },
    orderBy: {
      assignedAt: "asc",
    },
    select: {
      id: true,
      scheduleId: true,
      equipmentId: true,
      assignedAt: true,
      releasedAt: true,

      equipment: {
        select: {
          id: true,
          name: true,
          category: true,
          serialNumber: true,
          status: true,
        },
      },
    },
  });
}

export async function findEquipmentForAssignment(
  equipmentId: string,
) {
  return prisma.equipment.findUnique({
    where: {
      id: equipmentId,
    },
    select: {
      id: true,
      name: true,
      status: true,
      departmentId: true,
    },
  });
}

export async function createScheduleEquipment(
  data: { scheduleId: string; equipmentId: string },
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    // Claim the equipment only if it is still available.
    const claim = await tx.equipment.updateMany({
      where: { id: data.equipmentId, status: "AVAILABLE" },
      data: { status: "IN_USE" },
    });

    if (claim.count !== 1) {
      const equipment = await tx.equipment.findUnique({
        where: { id: data.equipmentId },
        select: { id: true },
      });
      if (!equipment) throw new Error("EQUIPMENT_NOT_FOUND");
      throw new Error("EQUIPMENT_UNAVAILABLE");
    }

    const assignment = await tx.scheduleEquipment.create({
      data,
      select: {
        id: true,
        scheduleId: true,
        equipmentId: true,
        assignedAt: true,
        releasedAt: true,
        equipment: {
          select: {
            id: true,
            name: true,
            category: true,
            serialNumber: true,
            status: true,
          },
        },
      },
    });

    await createAuditLog({
      userId: actorUserId,
      action: "CREATE",
      entity: "ScheduleEquipment",
      entityId: assignment.id,
      description: "Equipment assigned to schedule.",
      metadata: { scheduleId: assignment.scheduleId, equipmentId: assignment.equipmentId },
    }, tx);

    return assignment;
  });
}


export async function releaseScheduleEquipment(
  id: string,
  scheduleId: string,
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const assignment = await tx.scheduleEquipment.findUnique({
      where: { id },
      select: {
        id: true,
        scheduleId: true,
        equipmentId: true,
        assignedAt: true,
        releasedAt: true,
      },
    });

    if (!assignment || assignment.scheduleId !== scheduleId) {
      throw new Error("EQUIPMENT_ASSIGNMENT_NOT_FOUND");
    }

    if (assignment.releasedAt !== null) {
      throw new Error("EQUIPMENT_ALREADY_RELEASED");
    }

    const released = await tx.scheduleEquipment.updateMany({
      where: {
        id,
        scheduleId,
        releasedAt: null,
      },
      data: {
        releasedAt: new Date(),
      },
    });

    if (released.count !== 1) {
      throw new Error("EQUIPMENT_ALREADY_RELEASED");
    }

    const activeAssignments = await tx.scheduleEquipment.count({
      where: {
        equipmentId: assignment.equipmentId,
        releasedAt: null,
      },
    });

    if (activeAssignments === 0) {
      await tx.equipment.updateMany({
        where: {
          id: assignment.equipmentId,
          status: "IN_USE",
        },
        data: {
          status: "AVAILABLE",
        },
      });
    }

    const result = {
      ...assignment,
      releasedAt: new Date(),
    };

    await createAuditLog({
      userId: actorUserId,
      action: "UPDATE",
      entity: "ScheduleEquipment",
      entityId: assignment.id,
      description: "Equipment released from schedule.",
      metadata: { scheduleId: assignment.scheduleId, equipmentId: assignment.equipmentId },
    }, tx);

    return result;
  });
}


export async function findScheduleNotes(
  scheduleId: string,
) {
  return prisma.scheduleNote.findMany({
    where: {
      scheduleId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      scheduleId: true,
      authorId: true,
      content: true,
      createdAt: true,
      updatedAt: true,

      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}

export async function createScheduleNote(data: {
  scheduleId: string;
  authorId: string;
  content: string;
}) {
  return prisma.$transaction(async (tx) => {
    const note = await tx.scheduleNote.create({
      data,
      select: {
        id: true,
        scheduleId: true,
        authorId: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        author: { select: { id: true, name: true, email: true } },
      },
    });

    await createAuditLog({
      userId: data.authorId,
      action: "CREATE",
      entity: "ScheduleNote",
      entityId: note.id,
      description: `Note was added to schedule ${note.scheduleId}.`,
      metadata: { scheduleId: note.scheduleId, authorId: note.authorId },
    }, tx);

    return note;
  });
}

export async function updateScheduleNote(
  id: string,
  content: string,
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const note = await tx.scheduleNote.update({
      where: { id },
      data: { content },
      select: {
        id: true,
        scheduleId: true,
        authorId: true,
        content: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await createAuditLog({
      userId: actorUserId,
      action: "UPDATE",
      entity: "ScheduleNote",
      entityId: note.id,
      description: "Schedule note was updated.",
      metadata: { scheduleId: note.scheduleId },
    }, tx);

    return note;
  });
}

export async function findScheduleNoteById(id: string) {
  return prisma.scheduleNote.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      scheduleId: true,
      authorId: true,
      content: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function deleteScheduleNote(
  id: string,
  actorUserId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const note = await tx.scheduleNote.delete({ where: { id } });

    await createAuditLog({
      userId: actorUserId,
      action: "DELETE",
      entity: "ScheduleNote",
      entityId: note.id,
      description: "Schedule note was deleted.",
      metadata: { scheduleId: note.scheduleId },
    }, tx);

    return note;
  });
}