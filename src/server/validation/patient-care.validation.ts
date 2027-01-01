import { z } from "zod";

const instructionLineSchema = z.string().trim().min(1).max(300);

export const careScheduleIdSchema = z.object({
  id: z.string().uuid(),
});

export const carePrescriptionIdSchema = z.object({
  id: z.string().uuid(),
});

export const careConsultancyIdSchema = z.object({
  id: z.string().uuid(),
});

export const instructionPhaseSchema = z.enum(["BEFORE", "AFTER"]);

export const upsertInstructionSchema = z
  .object({
    phase: instructionPhaseSchema,
    doItems: z.array(instructionLineSchema).max(20).default([]),
    dontItems: z.array(instructionLineSchema).max(20).default([]),
    note: z.string().trim().max(2000).nullable().optional(),
  })
  .refine(
    (data) =>
      data.doItems.length > 0 ||
      data.dontItems.length > 0 ||
      Boolean(data.note?.trim()),
    { message: "Add at least one point or a note for the patient." },
  );

export type UpsertInstructionInput = z.infer<typeof upsertInstructionSchema>;

export const prescriptionItemSchema = z.object({
  medicineName: z.string().trim().min(1).max(200),
  dosage: z.string().trim().min(1).max(100),
  frequency: z.string().trim().min(1).max(100),
  duration: z.string().trim().min(1).max(100),
  instructions: z.string().trim().max(300).nullable().optional(),
});

export const createPrescriptionSchema = z.object({
  advice: z.string().trim().max(2000).nullable().optional(),
  items: z.array(prescriptionItemSchema).min(1).max(20),
});

export type CreatePrescriptionInput = z.infer<
  typeof createPrescriptionSchema
>;

export const updatePrescriptionStatusSchema = z.object({
  status: z.enum(["ACTIVE", "COMPLETED", "CANCELLED"]),
});

export const createConsultancyRequestSchema = z.object({
  doctorId: z.string().uuid(),
  mode: z.enum(["ONLINE", "OFFLINE"]).optional(),
  reason: z.string().trim().min(3).max(1000),
  symptoms: z.string().trim().max(2000).nullable().optional(),
  preferredAt: z.coerce.date().nullable().optional(),
});

export type CreateConsultancyRequestInput = z.infer<
  typeof createConsultancyRequestSchema
>;

export const updateConsultancySchema = z.object({
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "DECLINED"]),
  scheduledAt: z.coerce.date().nullable().optional(),
  meetingUrl: z.string().trim().url().max(500).nullable().optional(),
  doctorResponse: z.string().trim().max(1000).nullable().optional(),
  advice: z.string().trim().max(2000).nullable().optional(),
});

export type UpdateConsultancyInput = z.infer<typeof updateConsultancySchema>;

export const updateConsultancyAvailabilitySchema = z.object({
  available: z.boolean(),
});

export const createConsultancyMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export type CreateConsultancyMessageInput = z.infer<
  typeof createConsultancyMessageSchema
>;
