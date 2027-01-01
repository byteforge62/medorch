import { prisma } from "@/server/db/prisma";
import { createAuditLog } from "@/server/repositories/audit.repository";
import type {
  ConsultancyStatus,
  InstructionPhase,
  PrescriptionStatus,
} from "@/generated/prisma/enums";

const instructionSelect = {
  id: true,
  scheduleId: true,
  phase: true,
  doItems: true,
  dontItems: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      name: true,
    },
  },
} as const;

const prescriptionSelect = {
  id: true,
  patientId: true,
  doctorId: true,
  scheduleId: true,
  consultancyId: true,
  advice: true,
  status: true,
  issuedAt: true,
  createdAt: true,
  updatedAt: true,
  doctor: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  schedule: {
    select: {
      id: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
    },
  },
  items: {
    select: {
      id: true,
      medicineName: true,
      dosage: true,
      frequency: true,
      duration: true,
      instructions: true,
    },
  },
} as const;

const consultancySelect = {
  id: true,
  patientId: true,
  doctorId: true,
  mode: true,
  reason: true,
  symptoms: true,
  preferredAt: true,
  scheduledAt: true,
  meetingUrl: true,
  status: true,
  doctorResponse: true,
  advice: true,
  completedAt: true,
  doctorLastReadAt: true,
  createdAt: true,
  updatedAt: true,
  doctor: {
    select: {
      id: true,
      name: true,
      email: true,
      doctorProfile: {
        select: {
          specialization: true,
          department: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  },
  patient: {
    select: {
      id: true,
      patientCode: true,
      name: true,
      userId: true,
    },
  },
} as const;

export async function findScheduleCareContext(scheduleId: string) {
  return prisma.schedule.findUnique({
    where: { id: scheduleId },
    select: {
      id: true,
      procedure: true,
      patientId: true,
      patient: {
        select: {
          id: true,
          name: true,
          userId: true,
        },
      },
    },
  });
}

export async function findPatientByUserId(userId: string) {
  return prisma.patient.findUnique({
    where: { userId },
    select: {
      id: true,
      patientCode: true,
      name: true,
    },
  });
}

export async function findPortalDoctors() {
  return prisma.doctorProfile.findMany({
    where: {
      onlineConsultancyAvailable: true,
      user: {
        role: "DOCTOR",
        status: "ACTIVE",
      },
    },
    orderBy: {
      createdAt: "asc",
    },
    select: {
      id: true,
      userId: true,
      specialization: true,
      department: {
        select: {
          name: true,
        },
      },
      user: {
        select: {
          name: true,
        },
      },
    },
  });
}

export async function findDoctorUserForConsultancy(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      doctorProfile: {
        select: {
          id: true,
          onlineConsultancyAvailable: true,
        },
      },
    },
  });
}

export async function findDoctorConsultancyAvailability(userId: string) {
  return prisma.doctorProfile.findUnique({
    where: { userId },
    select: {
      onlineConsultancyAvailable: true,
    },
  });
}

export async function setDoctorConsultancyAvailability(
  userId: string,
  available: boolean,
) {
  return prisma.doctorProfile.update({
    where: { userId },
    data: {
      onlineConsultancyAvailable: available,
    },
    select: {
      onlineConsultancyAvailable: true,
    },
  });
}

/* ----------------------------- Instructions ---------------------------- */

export async function findInstructionsForSchedule(scheduleId: string) {
  return prisma.patientInstruction.findMany({
    where: { scheduleId },
    orderBy: { phase: "asc" },
    select: instructionSelect,
  });
}

export async function findInstructionsForPatientUserId(userId: string) {
  return prisma.patientInstruction.findMany({
    where: {
      schedule: {
        patient: {
          userId,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
    select: {
      ...instructionSelect,
      schedule: {
        select: {
          id: true,
          procedure: true,
          scheduledDate: true,
          startTime: true,
          status: true,
        },
      },
    },
  });
}

export async function upsertPatientInstruction(data: {
  scheduleId: string;
  authorId: string;
  phase: InstructionPhase;
  doItems: string[];
  dontItems: string[];
  note?: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const instruction = await tx.patientInstruction.upsert({
      where: {
        scheduleId_phase: {
          scheduleId: data.scheduleId,
          phase: data.phase,
        },
      },
      create: {
        scheduleId: data.scheduleId,
        authorId: data.authorId,
        phase: data.phase,
        doItems: data.doItems,
        dontItems: data.dontItems,
        note: data.note ?? null,
      },
      update: {
        authorId: data.authorId,
        doItems: data.doItems,
        dontItems: data.dontItems,
        note: data.note ?? null,
      },
      select: instructionSelect,
    });

    await createAuditLog(
      {
        userId: data.authorId,
        action: "UPDATE",
        entity: "PatientInstruction",
        entityId: instruction.id,
        description: `Patient ${data.phase.toLowerCase()}-visit instructions were saved for schedule ${data.scheduleId}.`,
        metadata: {
          scheduleId: data.scheduleId,
          phase: data.phase,
        },
      },
      tx,
    );

    return instruction;
  });
}

/* ----------------------------- Prescriptions --------------------------- */

export async function findPrescriptionsForSchedule(scheduleId: string) {
  return prisma.prescription.findMany({
    where: { scheduleId },
    orderBy: { issuedAt: "desc" },
    select: prescriptionSelect,
  });
}

export async function findPrescriptionsForPatientUserId(userId: string) {
  return prisma.prescription.findMany({
    where: {
      patient: {
        userId,
      },
    },
    orderBy: { issuedAt: "desc" },
    select: prescriptionSelect,
  });
}

export async function findPrescriptionById(id: string) {
  return prisma.prescription.findUnique({
    where: { id },
    select: prescriptionSelect,
  });
}

export async function createPrescriptionRecord(data: {
  patientId: string;
  doctorId: string;
  actorUserId: string;
  scheduleId?: string | null;
  consultancyId?: string | null;
  advice?: string | null;
  items: {
    medicineName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string | null;
  }[];
}) {
  return prisma.$transaction(async (tx) => {
    const prescription = await tx.prescription.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        scheduleId: data.scheduleId ?? null,
        consultancyId: data.consultancyId ?? null,
        advice: data.advice ?? null,
        items: {
          create: data.items.map((item) => ({
            medicineName: item.medicineName,
            dosage: item.dosage,
            frequency: item.frequency,
            duration: item.duration,
            instructions: item.instructions ?? null,
          })),
        },
      },
      select: prescriptionSelect,
    });

    await createAuditLog(
      {
        userId: data.actorUserId,
        action: "CREATE",
        entity: "Prescription",
        entityId: prescription.id,
        description: `Prescription was issued for patient ${data.patientId}.`,
        metadata: {
          patientId: data.patientId,
          scheduleId: data.scheduleId ?? null,
          consultancyId: data.consultancyId ?? null,
          itemCount: data.items.length,
        },
      },
      tx,
    );

    return prescription;
  });
}

export async function updatePrescriptionStatusRecord(
  id: string,
  status: PrescriptionStatus,
  actorUserId: string,
) {
  return prisma.$transaction(async (tx) => {
    const prescription = await tx.prescription.update({
      where: { id },
      data: { status },
      select: prescriptionSelect,
    });

    await createAuditLog(
      {
        userId: actorUserId,
        action: "UPDATE",
        entity: "Prescription",
        entityId: prescription.id,
        description: `Prescription status changed to ${status}.`,
        metadata: { status },
      },
      tx,
    );

    return prescription;
  });
}

/* ------------------------- Online consultancies ------------------------ */

export async function findConsultancyById(id: string) {
  return prisma.onlineConsultancy.findUnique({
    where: { id },
    select: consultancySelect,
  });
}

export async function findConsultanciesForPatientUserId(userId: string) {
  return prisma.onlineConsultancy.findMany({
    where: {
      patient: {
        userId,
      },
    },
    orderBy: { createdAt: "desc" },
    select: consultancySelect,
  });
}

export async function findConsultancies(options?: { doctorId?: string }) {
  return prisma.onlineConsultancy.findMany({
    where: options?.doctorId ? { doctorId: options.doctorId } : undefined,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    select: consultancySelect,
  });
}

export async function createConsultancyRecord(data: {
  patientId: string;
  doctorId: string;
  actorUserId: string;
  mode?: "ONLINE" | "OFFLINE";
  reason: string;
  symptoms?: string | null;
  preferredAt?: Date | null;
}) {
  return prisma.$transaction(async (tx) => {
    const consultancy = await tx.onlineConsultancy.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        mode: data.mode ?? "ONLINE",
        reason: data.reason,
        symptoms: data.symptoms ?? null,
        preferredAt: data.preferredAt ?? null,
      },
      select: consultancySelect,
    });

    await createAuditLog(
      {
        userId: data.actorUserId,
        action: "CREATE",
        entity: "OnlineConsultancy",
        entityId: consultancy.id,
        description: `${data.mode === "OFFLINE" ? "Hospital visit" : "Online consultation"} was requested for doctor ${data.doctorId}.`,
        metadata: {
          patientId: data.patientId,
          doctorId: data.doctorId,
          mode: data.mode ?? "ONLINE",
        },
      },
      tx,
    );

    return consultancy;
  });
}

export async function findPatientMessageTimes(consultancyIds: string[]) {
  if (consultancyIds.length === 0) return [];

  return prisma.consultancyMessage.findMany({
    where: { consultancyId: { in: consultancyIds }, senderRole: "PATIENT" },
    select: { consultancyId: true, createdAt: true },
  });
}

export async function markConsultancyReadByDoctor(
  consultancyId: string,
  doctorId: string,
) {
  await prisma.onlineConsultancy.updateMany({
    where: { id: consultancyId, doctorId },
    data: { doctorLastReadAt: new Date() },
  });
}

export async function findConsultancyMessages(consultancyId: string) {
  return prisma.consultancyMessage.findMany({
    where: { consultancyId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      consultancyId: true,
      senderId: true,
      senderRole: true,
      body: true,
      createdAt: true,
      sender: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function createConsultancyMessageRecord(data: {
  consultancyId: string;
  senderId: string;
  senderRole: "ADMIN" | "DOCTOR" | "OT_STAFF" | "PATIENT";
  body: string;
}) {
  return prisma.consultancyMessage.create({
    data: {
      consultancyId: data.consultancyId,
      senderId: data.senderId,
      senderRole: data.senderRole,
      body: data.body,
    },
    select: {
      id: true,
      consultancyId: true,
      senderId: true,
      senderRole: true,
      body: true,
      createdAt: true,
      sender: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function updateConsultancyRecord(
  id: string,
  data: {
    status?: ConsultancyStatus;
    scheduledAt?: Date | null;
    meetingUrl?: string | null;
    doctorResponse?: string | null;
    advice?: string | null;
    completedAt?: Date | null;
  },
  actorUserId: string,
) {
  return prisma.$transaction(async (tx) => {
    const consultancy = await tx.onlineConsultancy.update({
      where: { id },
      data,
      select: consultancySelect,
    });

    await createAuditLog(
      {
        userId: actorUserId,
        action: "UPDATE",
        entity: "OnlineConsultancy",
        entityId: consultancy.id,
        description: `Online consultation status changed to ${consultancy.status}.`,
        metadata: {
          status: consultancy.status,
        },
      },
      tx,
    );

    return consultancy;
  });
}
