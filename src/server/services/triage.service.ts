import type { UserRole } from "@/generated/prisma/enums";
import {
  countSymptomTags,
  createConsultationRecord,
  createDepartmentByName,
  createSymptomTags,
  findActiveDepartments,
  findAssignedConsultations,
  findConsultationById,
  findConsultationsForDoctor,
  findConsultationsForPatientUserId,
  findDepartmentByName,
  findDoctorAccessContext,
  findPatientByUserId,
  findSymptomTags,
  findSymptomTagsByIds,
  findTriageQueue,
  updateConsultationTriageRecord,
} from "@/server/repositories/triage.repository";
import type {
  AssignTriageInput,
  CreateConsultationInput,
  ReferConsultationInput,
} from "@/server/validation/triage.validation";

type Actor = { id: string; role: UserRole };

const GENERAL_MEDICINE_NAME = "General Medicine";

/// Default layman keywords mapped to a department name fragment. A tag is
/// created only when a matching department exists.
const DEFAULT_SYMPTOM_TAGS: {
  keyword: string;
  bodyArea: string;
  departmentPattern: string;
}[] = [
  { keyword: "knee pain", bodyArea: "Legs and knees", departmentPattern: "orthop" },
  { keyword: "back pain", bodyArea: "Back", departmentPattern: "orthop" },
  { keyword: "shoulder pain", bodyArea: "Arms and shoulders", departmentPattern: "orthop" },
  { keyword: "joint pain", bodyArea: "Joints", departmentPattern: "orthop" },
  { keyword: "bone fracture", bodyArea: "Bones", departmentPattern: "orthop" },
  { keyword: "chest pain", bodyArea: "Chest", departmentPattern: "cardio" },
  { keyword: "heart racing", bodyArea: "Chest", departmentPattern: "cardio" },
  { keyword: "shortness of breath", bodyArea: "Chest", departmentPattern: "cardio" },
  { keyword: "high blood pressure", bodyArea: "Chest", departmentPattern: "cardio" },
  { keyword: "headache", bodyArea: "Head", departmentPattern: "neuro" },
  { keyword: "dizziness", bodyArea: "Head", departmentPattern: "neuro" },
  { keyword: "numbness in hands", bodyArea: "Hands", departmentPattern: "neuro" },
  { keyword: "seizure", bodyArea: "Head", departmentPattern: "neuro" },
  { keyword: "stomach pain", bodyArea: "Abdomen", departmentPattern: "general surgery" },
  { keyword: "wound", bodyArea: "Skin", departmentPattern: "general surgery" },
  { keyword: "lump", bodyArea: "Skin", departmentPattern: "general surgery" },
  { keyword: "fever", bodyArea: "Whole body", departmentPattern: "general medicine" },
  { keyword: "cough", bodyArea: "Chest", departmentPattern: "general medicine" },
  { keyword: "cold and flu", bodyArea: "Nose and throat", departmentPattern: "general medicine" },
  { keyword: "skin rash", bodyArea: "Skin", departmentPattern: "general medicine" },
  { keyword: "body ache", bodyArea: "Whole body", departmentPattern: "general medicine" },
];

async function ensureGeneralMedicineDepartment() {
  const existing = await findDepartmentByName(GENERAL_MEDICINE_NAME);

  if (existing) {
    return existing;
  }

  return createDepartmentByName(
    GENERAL_MEDICINE_NAME,
    "First point of care for general and unclear problems.",
  );
}

async function ensureDefaultSymptomTags() {
  if ((await countSymptomTags()) > 0) {
    return;
  }

  await ensureGeneralMedicineDepartment();
  const departments = await findActiveDepartments();

  const tags: { keyword: string; bodyArea: string; departmentId: string }[] =
    [];

  for (const tag of DEFAULT_SYMPTOM_TAGS) {
    const match = departments.find((department) =>
      department.name.toLowerCase().includes(tag.departmentPattern),
    );

    if (match) {
      tags.push({
        keyword: tag.keyword,
        bodyArea: tag.bodyArea,
        departmentId: match.id,
      });
    }
  }

  if (tags.length > 0) {
    await createSymptomTags(tags);
  }
}

export async function listSymptomTags(query?: string) {
  await ensureDefaultSymptomTags();
  const tags = await findSymptomTags(query?.trim() || undefined);

  return tags.map((tag) => ({
    id: tag.id,
    keyword: tag.keyword,
    bodyArea: tag.bodyArea,
    departmentId: tag.departmentId,
    departmentName: tag.department.name,
  }));
}

export async function listTriageFilterOptions() {
  const departments = await findActiveDepartments();
  return { departments };
}

export async function createConsultation(
  userId: string,
  input: CreateConsultationInput,
) {
  const patient = await findPatientByUserId(userId);

  if (!patient) {
    throw new Error("PATIENT_NOT_FOUND");
  }

  let departmentId: string | null = null;
  let selectedTags: string[] = [];

  if (input.notSure) {
    const general = await ensureGeneralMedicineDepartment();
    departmentId = general.id;
  } else if (input.selectedTagIds.length > 0) {
    await ensureDefaultSymptomTags();
    const tags = await findSymptomTagsByIds(input.selectedTagIds);

    if (tags.length === 0) {
      throw new Error("SYMPTOM_TAG_NOT_FOUND");
    }

    // The department with the most votes wins; ties go to the first pick.
    const counts = new Map<string, number>();
    for (const tag of tags) {
      if (!tag.department.isActive) continue;
      counts.set(tag.departmentId, (counts.get(tag.departmentId) ?? 0) + 1);
    }

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    departmentId = sorted[0]?.[0] ?? null;
    selectedTags = tags.map((tag) => tag.keyword);
  }

  const status = departmentId ? "ASSIGNED" : "PENDING_TRIAGE";

  return createConsultationRecord({
    patientId: patient.id,
    chiefComplaint: input.chiefComplaint,
    selectedTags,
    departmentId,
    doctorId: null,
    status,
    actorUserId: userId,
  });
}

export async function listConsultationsForPatient(userId: string) {
  return findConsultationsForPatientUserId(userId);
}

export async function listTriageQueue() {
  return findTriageQueue();
}

export async function listConsultationsForStaff(actor: Actor) {
  if (actor.role === "DOCTOR") {
    const doctor = await findDoctorAccessContext(actor.id);

    return findConsultationsForDoctor({
      doctorId: actor.id,
      departmentId: doctor?.doctorProfile?.departmentId ?? null,
    });
  }

  if (actor.role === "ADMIN" || actor.role === "OT_STAFF") {
    return findAssignedConsultations();
  }

  return [];
}

async function assertActiveDepartment(departmentId: string) {
  const departments = await findActiveDepartments();
  const department = departments.find((item) => item.id === departmentId);

  if (!department) {
    throw new Error("DEPARTMENT_NOT_FOUND");
  }
}

async function assertDoctor(doctorId: string) {
  const doctor = await findDoctorAccessContext(doctorId);

  if (
    !doctor ||
    doctor.role !== "DOCTOR" ||
    doctor.status !== "ACTIVE"
  ) {
    throw new Error("DOCTOR_NOT_FOUND");
  }
}

export async function assignConsultationTriage(
  consultationId: string,
  actor: Actor,
  input: AssignTriageInput,
) {
  const consultation = await findConsultationById(consultationId);

  if (!consultation) {
    throw new Error("CONSULTATION_NOT_FOUND");
  }

  await assertActiveDepartment(input.departmentId);

  const doctorId = input.doctorId ?? null;
  if (doctorId) {
    await assertDoctor(doctorId);
  }

  return updateConsultationTriageRecord({
    consultationId,
    actorId: actor.id,
    type: "TRIAGE_ASSIGNED",
    fromDepartmentId: consultation.departmentId,
    toDepartmentId: input.departmentId,
    fromDoctorId: consultation.doctorId,
    toDoctorId: doctorId,
    note: input.note ?? null,
    status: "ASSIGNED",
  });
}

export async function referConsultation(
  consultationId: string,
  actor: Actor,
  input: ReferConsultationInput,
) {
  const consultation = await findConsultationById(consultationId);

  if (!consultation) {
    throw new Error("CONSULTATION_NOT_FOUND");
  }

  if (
    actor.role !== "ADMIN" &&
    actor.role !== "OT_STAFF" &&
    consultation.doctorId !== actor.id
  ) {
    throw new Error("CONSULTATION_FORBIDDEN");
  }

  if (
    consultation.status === "COMPLETED" ||
    consultation.status === "CANCELLED"
  ) {
    throw new Error("CONSULTATION_CLOSED");
  }

  await assertActiveDepartment(input.departmentId);

  const doctorId = input.doctorId ?? null;
  if (doctorId) {
    await assertDoctor(doctorId);
  }

  if (
    consultation.departmentId === input.departmentId &&
    consultation.doctorId === doctorId
  ) {
    throw new Error("REFERRAL_SAME_TARGET");
  }

  return updateConsultationTriageRecord({
    consultationId,
    actorId: actor.id,
    type: "REFERRED",
    fromDepartmentId: consultation.departmentId,
    toDepartmentId: input.departmentId,
    fromDoctorId: consultation.doctorId,
    toDoctorId: doctorId,
    note: input.reason ?? null,
    status: "ASSIGNED",
  });
}

export async function getConsultationDetail(id: string, actor: Actor) {
  const consultation = await findConsultationById(id);

  if (!consultation) {
    throw new Error("CONSULTATION_NOT_FOUND");
  }

  if (actor.role === "PATIENT" && consultation.patient.userId !== actor.id) {
    throw new Error("CONSULTATION_FORBIDDEN");
  }

  return consultation;
}
