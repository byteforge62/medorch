import { z } from "zod";

const instructionLineSchema = z.string().trim().min(1).max(300);

export const careScheduleIdSchema = z.object({
  id: z.string().uuid(),
});

export const carePrescriptionIdSchema = z.object({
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
