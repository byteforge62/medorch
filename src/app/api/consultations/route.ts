import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  createConsultation,
  listConsultationsForPatient,
  listConsultationsForStaff,
} from "@/server/services/triage.service";
import { createConsultationSchema } from "@/server/validation/triage.validation";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      ["consultancies:read:own", "triage:read"],
      requestId,
    );

    if (!session) {
      return response;
    }

    const consultations =
      session.user.role === "PATIENT"
        ? await listConsultationsForPatient(session.user.id)
        : await listConsultationsForStaff({
            id: session.user.id,
            role: session.user.role,
          });

    return apiSuccess(consultations, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/consultations error:`, error);

    return apiError(
      "Failed to load consultations.",
      500,
      undefined,
      requestId,
    );
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "consultancies:request",
      requestId,
      ["PATIENT"],
      "Only patients can create a consultation request.",
    );

    if (!session) {
      return response;
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = createConsultationSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid consultation request.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const consultation = await createConsultation(
      session.user.id,
      validation.data,
    );

    return apiSuccess(consultation, 201);
  } catch (error) {
    console.error(`[${requestId}] POST /api/consultations error:`, error);

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        PATIENT_NOT_FOUND: [
          "No patient record is linked to this account.",
          404,
        ],
        SYMPTOM_TAG_NOT_FOUND: [
          "One or more selected symptoms were not found. Search and pick again.",
          400,
        ],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to create the consultation.",
      500,
      undefined,
      requestId,
    );
  }
}
