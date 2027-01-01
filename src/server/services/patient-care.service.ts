import "server-only";

import {
  createPrescriptionRecord,
  findInstructionsForPatientUserId,
  findInstructionsForSchedule,
  findPrescriptionById,
  findPrescriptionsForPatientUserId,
  findPrescriptionsForSchedule,
  findScheduleCareContext,
  updatePrescriptionStatusRecord,
  upsertPatientInstruction,
} from "@/server/repositories/patient-care.repository";
import { createAlert } from "@/server/repositories/alerts.repository";
import type {
  PrescriptionStatus,
  UserRole,
} from "@/generated/prisma/enums";
import type { CreatePrescriptionInput } from "@/server/validation/patient-care.validation";

type Actor = { id: string; role: UserRole };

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
