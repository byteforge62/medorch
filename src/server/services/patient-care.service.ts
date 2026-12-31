import "server-only";

import {
  createConsultancyRecord,
  createPrescriptionRecord,
  findConsultancies,
  findConsultanciesForPatientUserId,
  findConsultancyById,
  findDoctorConsultancyAvailability,
  findDoctorUserForConsultancy,
  findInstructionsForPatientUserId,
  findInstructionsForSchedule,
  findPatientByUserId,
  findPortalDoctors,
  findPrescriptionById,
  findPrescriptionsForPatientUserId,
  findPrescriptionsForSchedule,
  findScheduleCareContext,
  setDoctorConsultancyAvailability,
  updateConsultancyRecord,
  updatePrescriptionStatusRecord,
  upsertPatientInstruction,
} from "@/server/repositories/patient-care.repository";
import { createAlert } from "@/server/repositories/alerts.repository";
import type {
  ConsultancyStatus,
  PrescriptionStatus,
  UserRole,
} from "@/generated/prisma/enums";
import type {
  CreateConsultancyRequestInput,
  CreatePrescriptionInput,
} from "@/server/validation/patient-care.validation";

type Actor = { id: string; role: UserRole };

const TERMINAL_CONSULTANCY_STATUSES: ConsultancyStatus[] = [
  "COMPLETED",
  "CANCELLED",
  "DECLINED",
];

/* ----------------------------- Instructions ---------------------------- */

export async function getScheduleInstructions(scheduleId: string) {
  const schedule = await findScheduleCareContext(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  return findInstructionsForSchedule(scheduleId);
}

export async function saveScheduleInstruction(
  scheduleId: string,
  actor: Actor,
  input: {
    phase: "BEFORE" | "AFTER";
    doItems: string[];
    dontItems: string[];
    note?: string | null;
  },
) {
  const schedule = await findScheduleCareContext(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  const instruction = await upsertPatientInstruction({
    scheduleId,
    authorId: actor.id,
    phase: input.phase,
    doItems: input.doItems,
    dontItems: input.dontItems,
    note: input.note ?? null,
  });

  if (schedule.patient.userId) {
    await createAlert(
      {
        userId: schedule.patient.userId,
        type: "SYSTEM",
        title: `${input.phase === "BEFORE" ? "Before" : "After"} your visit: instructions updated`,
        message: `Your doctor added ${input.phase === "BEFORE" ? "before-visit" : "after-visit"} instructions for ${schedule.procedure}.`,
      },
      actor.id,
      schedule.patient.name,
    );
  }

  return instruction;
}

export async function getPatientInstructions(userId: string) {
  return findInstructionsForPatientUserId(userId);
}

/* ----------------------------- Prescriptions --------------------------- */

export async function getSchedulePrescriptions(scheduleId: string) {
  const schedule = await findScheduleCareContext(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  return findPrescriptionsForSchedule(scheduleId);
}

export async function getPatientPrescriptions(userId: string) {
  return findPrescriptionsForPatientUserId(userId);
}

export async function createSchedulePrescription(
  scheduleId: string,
  actor: Actor,
  input: CreatePrescriptionInput,
) {
  const schedule = await findScheduleCareContext(scheduleId);

  if (!schedule) {
    throw new Error("SCHEDULE_NOT_FOUND");
  }

  const prescription = await createPrescriptionRecord({
    patientId: schedule.patientId,
    doctorId: actor.id,
    actorUserId: actor.id,
    scheduleId,
    advice: input.advice ?? null,
    items: input.items,
  });

  if (schedule.patient.userId) {
    await createAlert(
      {
        userId: schedule.patient.userId,
        type: "SYSTEM",
        title: "New prescription available",
        message: `Your doctor added a prescription for ${schedule.procedure}.`,
      },
      actor.id,
      schedule.patient.name,
    );
  }

  return prescription;
}

export async function createConsultancyPrescription(
  consultancyId: string,
  actor: Actor,
  input: CreatePrescriptionInput,
) {
  const consultancy = await findConsultancyById(consultancyId);

  if (!consultancy) {
    throw new Error("CONSULTANCY_NOT_FOUND");
  }

  if (actor.role !== "ADMIN" && consultancy.doctorId !== actor.id) {
    throw new Error("CONSULTANCY_FORBIDDEN");
  }

  const prescription = await createPrescriptionRecord({
    patientId: consultancy.patientId,
    doctorId: consultancy.doctorId,
    actorUserId: actor.id,
    consultancyId,
    advice: input.advice ?? null,
    items: input.items,
  });

  if (consultancy.patient.userId) {
    await createAlert(
      {
        userId: consultancy.patient.userId,
        type: "SYSTEM",
        title: "New prescription available",
        message: "Your doctor added a prescription after your online consultation.",
      },
      actor.id,
      consultancy.patient.name,
    );
  }

  return prescription;
}

export async function updatePrescriptionStatus(
  prescriptionId: string,
  actor: Actor,
  status: PrescriptionStatus,
) {
  const prescription = await findPrescriptionById(prescriptionId);

  if (!prescription) {
    throw new Error("PRESCRIPTION_NOT_FOUND");
  }

  if (actor.role !== "ADMIN" && prescription.doctorId !== actor.id) {
    throw new Error("PRESCRIPTION_FORBIDDEN");
  }

  return updatePrescriptionStatusRecord(prescriptionId, status, actor.id);
}

/* ------------------------- Online consultancies ------------------------ */

export async function requestOnlineConsultancy(
  userId: string,
  input: CreateConsultancyRequestInput,
) {
  const patient = await findPatientByUserId(userId);

  if (!patient) {
    throw new Error("PATIENT_NOT_FOUND");
  }

  const doctor = await findDoctorUserForConsultancy(input.doctorId);

  if (!doctor || doctor.role !== "DOCTOR" || !doctor.doctorProfile) {
    throw new Error("DOCTOR_NOT_FOUND");
  }

  if (doctor.status !== "ACTIVE") {
    throw new Error("DOCTOR_INACTIVE");
  }

  if (!doctor.doctorProfile.onlineConsultancyAvailable) {
    throw new Error("DOCTOR_UNAVAILABLE");
  }

  const consultancy = await createConsultancyRecord({
    patientId: patient.id,
    doctorId: doctor.id,
    actorUserId: userId,
    reason: input.reason,
    symptoms: input.symptoms ?? null,
    preferredAt: input.preferredAt ?? null,
  });

  await createAlert(
    {
      userId: doctor.id,
      type: "SYSTEM",
      title: "New online consultation request",
      message: `${patient.name} asked for an online consultation.`,
    },
    userId,
    doctor.id,
  );

  return consultancy;
}

export async function getPatientConsultancies(userId: string) {
  return findConsultanciesForPatientUserId(userId);
}

export async function listConsultancies(actor: Actor) {
  return findConsultancies(
    actor.role === "ADMIN" ? undefined : { doctorId: actor.id },
  );
}

export async function updateOnlineConsultancy(
  consultancyId: string,
  actor: Actor,
  input: {
    status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "DECLINED";
    scheduledAt?: Date | null;
    meetingUrl?: string | null;
    doctorResponse?: string | null;
    advice?: string | null;
  },
) {
  const consultancy = await findConsultancyById(consultancyId);

  if (!consultancy) {
    throw new Error("CONSULTANCY_NOT_FOUND");
  }

  if (TERMINAL_CONSULTANCY_STATUSES.includes(consultancy.status)) {
    throw new Error("CONSULTANCY_CLOSED");
  }

  // A patient can only cancel their own open request.
  if (actor.role === "PATIENT") {
    if (consultancy.patient.userId !== actor.id) {
      throw new Error("CONSULTANCY_FORBIDDEN");
    }

    if (input.status !== "CANCELLED") {
      throw new Error("CONSULTANCY_FORBIDDEN");
    }

    const cancelled = await updateConsultancyRecord(
      consultancyId,
      { status: "CANCELLED" },
      actor.id,
    );

    await createAlert(
      {
        userId: consultancy.doctorId,
        type: "SYSTEM",
        title: "Online consultation cancelled",
        message: `${consultancy.patient.name} cancelled the online consultation request.`,
      },
      actor.id,
      consultancy.doctorId,
    );

    return cancelled;
  }

  if (actor.role !== "ADMIN" && consultancy.doctorId !== actor.id) {
    throw new Error("CONSULTANCY_FORBIDDEN");
  }

  const status = input.status as ConsultancyStatus;
  const data: {
    status: ConsultancyStatus;
    scheduledAt?: Date | null;
    meetingUrl?: string | null;
    doctorResponse?: string | null;
    advice?: string | null;
    completedAt?: Date | null;
  } = { status };

  if (input.meetingUrl !== undefined) data.meetingUrl = input.meetingUrl;
  if (input.doctorResponse !== undefined) {
    data.doctorResponse = input.doctorResponse;
  }

  if (status === "SCHEDULED") {
    const scheduledAt = input.scheduledAt ?? consultancy.scheduledAt;

    if (!scheduledAt) {
      throw new Error("CONSULTANCY_TIME_REQUIRED");
    }

    data.scheduledAt = scheduledAt;
  }

  if (status === "COMPLETED") {
    data.completedAt = new Date();
    if (input.advice !== undefined) data.advice = input.advice;
  }

  const updated = await updateConsultancyRecord(
    consultancyId,
    data,
    actor.id,
  );

  if (consultancy.patient.userId) {
    const titles: Record<ConsultancyStatus, string> = {
      REQUESTED: "Online consultation updated",
      SCHEDULED: "Online consultation scheduled",
      COMPLETED: "Online consultation completed",
      CANCELLED: "Online consultation cancelled",
      DECLINED: "Online consultation declined",
    };

    const messages: Record<ConsultancyStatus, string> = {
      REQUESTED: "Your online consultation request was updated.",
      SCHEDULED: `Your online consultation is scheduled${
        updated.scheduledAt
          ? ` for ${updated.scheduledAt.toISOString()}`
          : ""
      }.`,
      COMPLETED: "Your online consultation is complete. Open it to read the doctor's advice.",
      CANCELLED: "Your online consultation was cancelled.",
      DECLINED: "Your doctor declined the online consultation request.",
    };

    await createAlert(
      {
        userId: consultancy.patient.userId,
        type: "SYSTEM",
        title: titles[status],
        message: messages[status],
      },
      actor.id,
      consultancy.patient.name,
    );
  }

  return updated;
}

/* ------------------------------- Portal -------------------------------- */

export async function getPortalDoctors() {
  const doctors = await findPortalDoctors();

  return doctors.map((doctor) => ({
    userId: doctor.userId,
    name: doctor.user.name,
    specialization: doctor.specialization,
    department: doctor.department?.name ?? null,
  }));
}

export async function getMyConsultancyAvailability(userId: string) {
  const profile = await findDoctorConsultancyAvailability(userId);

  if (!profile) {
    throw new Error("DOCTOR_PROFILE_NOT_FOUND");
  }

  return { available: profile.onlineConsultancyAvailable };
}

export async function setMyConsultancyAvailability(
  userId: string,
  available: boolean,
) {
  const profile = await findDoctorConsultancyAvailability(userId);

  if (!profile) {
    throw new Error("DOCTOR_PROFILE_NOT_FOUND");
  }

  const updated = await setDoctorConsultancyAvailability(userId, available);

  return { available: updated.onlineConsultancyAvailable };
}
