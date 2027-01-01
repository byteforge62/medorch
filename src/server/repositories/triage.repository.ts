import { prisma } from "@/server/db/prisma";
import { createAuditLog } from "@/server/repositories/audit.repository";
import type { ConsultationStatus } from "@/generated/prisma/enums";

const consultationSelect = {
  id: true,
  patientId: true,
  chiefComplaint: true,
  selectedTags: true,
  departmentId: true,
  doctorId: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  patient: {
    select: {
      id: true,
      patientCode: true,
      name: true,
      userId: true,
    },
  },
  department: {
    select: {
      id: true,
      name: true,
    },
  },
  doctor: {
    select: {
      id: true,
      name: true,
      email: true,
      doctorProfile: {
        select: {
          specialization: true,
        },
      },
    },
  },
  history: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      type: true,
      fromDepartmentId: true,
      toDepartmentId: true,
      fromDoctorId: true,
      toDoctorId: true,
      note: true,
      createdAt: true,
      actor: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} as const;

/* ----------------------------- Symptom tags ---------------------------- */

export async function findSymptomTags(query?: string) {
  return prisma.symptomTag.findMany({
    where: query
      ? {
          OR: [
            { keyword: { contains: query, mode: "insensitive" } },
            { bodyArea: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: [{ bodyArea: "asc" }, { keyword: "asc" }],
    select: {
      id: true,
      regionSlug: true,
      keyword: true,
      bodyArea: true,
      departmentId: true,
      department: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },
    },
  });
}

export async function countSymptomTagsWithRegion() {
  return prisma.symptomTag.count({ where: { NOT: { regionSlug: "" } } });
}

export async function deleteLegacySymptomTags() {
  await prisma.symptomTag.deleteMany({ where: { regionSlug: "" } });
}

export async function findSymptomTagsByIds(ids: string[]) {
  if (ids.length === 0) return [];

  return prisma.symptomTag.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      regionSlug: true,
      keyword: true,
      bodyArea: true,
      departmentId: true,
      department: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },
    },
  });
}

export async function findActiveDepartments() {
  return prisma.department.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function findDepartmentByName(name: string) {
  return prisma.department.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true, name: true, isActive: true },
  });
}

export async function createDepartmentByName(name: string, description: string) {
  return prisma.department.create({
    data: { name, description, isActive: true },
    select: { id: true, name: true, isActive: true },
  });
}

export async function createSymptomTags(
  tags: {
    regionSlug: string;
    keyword: string;
    bodyArea: string;
    departmentId: string;
  }[],
) {
  await prisma.symptomTag.createMany({
    data: tags,
    skipDuplicates: true,
  });
}

/* ----------------------------- Consultations ---------------------------- */

export async function findPatientByUserId(userId: string) {
  return prisma.patient.findUnique({
    where: { userId },
    select: { id: true, patientCode: true, name: true },
  });
}

export async function findDoctorAccessContext(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      doctorProfile: {
        select: {
          departmentId: true,
        },
      },
    },
  });
}

export async function findConsultationById(id: string) {
  return prisma.consultation.findUnique({
    where: { id },
    select: consultationSelect,
  });
}

export async function createConsultationRecord(data: {
  patientId: string;
  chiefComplaint: string;
  selectedTags: string[];
  departmentId: string | null;
  doctorId: string | null;
  status: ConsultationStatus;
  actorUserId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const consultation = await tx.consultation.create({
      data: {
        patientId: data.patientId,
        chiefComplaint: data.chiefComplaint,
        selectedTags: data.selectedTags,
        departmentId: data.departmentId,
        doctorId: data.doctorId,
        status: data.status,
        history:
          data.departmentId !== null
            ? {
                create: {
                  actorId: data.actorUserId,
                  type: "TRIAGE_ASSIGNED",
                  toDepartmentId: data.departmentId,
                  toDoctorId: data.doctorId,
                  note: "Department resolved from the symptom picker.",
                },
              }
            : undefined,
      },
      select: consultationSelect,
    });

    await createAuditLog(
      {
        userId: data.actorUserId,
        action: "CREATE",
        entity: "Consultation",
        entityId: consultation.id,
        description:
          data.departmentId !== null
            ? "Consultation was created and routed to a department."
            : "Consultation was created and waits in the triage queue.",
        metadata: {
          patientId: data.patientId,
          departmentId: data.departmentId,
          status: data.status,
        },
      },
      tx,
    );

    return consultation;
  });
}

export async function findConsultationsForPatientUserId(userId: string) {
  return prisma.consultation.findMany({
    where: { patient: { userId } },
    orderBy: { createdAt: "desc" },
    select: consultationSelect,
  });
}

export async function findTriageQueue() {
  return prisma.consultation.findMany({
    where: { status: "PENDING_TRIAGE" },
    orderBy: { createdAt: "asc" },
    select: consultationSelect,
  });
}

export async function findConsultationsForDoctor(options: {
  doctorId: string;
  departmentId: string | null;
}) {
  return prisma.consultation.findMany({
    where: {
      status: { not: "CANCELLED" },
      OR: [
        { doctorId: options.doctorId },
        ...(options.departmentId
          ? [{ departmentId: options.departmentId, doctorId: null }]
          : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    select: consultationSelect,
  });
}

export async function findAssignedConsultations() {
  return prisma.consultation.findMany({
    where: { status: { not: "PENDING_TRIAGE" } },
    orderBy: { createdAt: "desc" },
    select: consultationSelect,
  });
}

export async function updateConsultationTriageRecord(data: {
  consultationId: string;
  actorId: string;
  type: "TRIAGE_ASSIGNED" | "REFERRED";
  fromDepartmentId: string | null;
  toDepartmentId: string;
  fromDoctorId: string | null;
  toDoctorId: string | null;
  note: string | null;
  status: ConsultationStatus;
}) {
  return prisma.$transaction(async (tx) => {
    await tx.consultation.update({
      where: { id: data.consultationId },
      data: {
        departmentId: data.toDepartmentId,
        doctorId: data.toDoctorId,
        status: data.status,
      },
      select: consultationSelect,
    });

    await tx.consultationEvent.create({
      data: {
        consultationId: data.consultationId,
        actorId: data.actorId,
        type: data.type,
        fromDepartmentId: data.fromDepartmentId,
        toDepartmentId: data.toDepartmentId,
        fromDoctorId: data.fromDoctorId,
        toDoctorId: data.toDoctorId,
        note: data.note,
      },
    });

    await createAuditLog(
      {
        userId: data.actorId,
        action: "UPDATE",
        entity: "Consultation",
        entityId: data.consultationId,
        description:
          data.type === "REFERRED"
            ? "Consultation was referred to another department."
            : "Consultation was assigned to a department.",
        metadata: {
          fromDepartmentId: data.fromDepartmentId,
          toDepartmentId: data.toDepartmentId,
          fromDoctorId: data.fromDoctorId,
          toDoctorId: data.toDoctorId,
        },
      },
      tx,
    );

    return tx.consultation.findUniqueOrThrow({
      where: { id: data.consultationId },
      select: consultationSelect,
    });
  });
}
