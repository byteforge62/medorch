import { z } from "zod";

export const triageIdSchema = z.object({
  id: z.string().uuid(),
});

export const createConsultationSchema = z.object({
  chiefComplaint: z.string().trim().min(3).max(2000),
  selectedTagIds: z.array(z.string().uuid()).max(8).optional().default([]),
  notSure: z.boolean().optional().default(false),
});

export type CreateConsultationInput = z.infer<typeof createConsultationSchema>;

export const assignTriageSchema = z.object({
  departmentId: z.string().uuid(),
  doctorId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
});

export type AssignTriageInput = z.infer<typeof assignTriageSchema>;

export const referConsultationSchema = z.object({
  departmentId: z.string().uuid(),
  doctorId: z.string().uuid().nullable().optional(),
  reason: z.string().trim().max(1000).nullable().optional(),
});

export type ReferConsultationInput = z.infer<typeof referConsultationSchema>;
