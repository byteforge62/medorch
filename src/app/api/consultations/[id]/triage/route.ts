import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { assignConsultationTriage } from "@/server/services/triage.service";
import {
  assignTriageSchema,
  triageIdSchema,
} from "@/server/validation/triage.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "triage:manage",
      requestId,
      ["ADMIN", "OT_STAFF"],
      "Only admin or staff can assign a consultation.",
    );

    if (!session) {
      return response;
    }

    const { id } = await params;
    const idValidation = triageIdSchema.safeParse({ id });

    if (!idValidation.success) {
      return apiError(
        "Invalid consultation ID.",
        400,
        idValidation.error.flatten(),
        requestId,
      );
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = assignTriageSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid triage assignment.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const consultation = await assignConsultationTriage(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data,
    );

    return apiSuccess(consultation, 200);
  } catch (error) {
    console.error(
      `[${requestId}] PATCH /api/consultations/[id]/triage error:`,
      error,
    );

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        CONSULTATION_NOT_FOUND: ["Consultation not found.", 404],
        DEPARTMENT_NOT_FOUND: ["Selected department was not found.", 400],
        DOCTOR_NOT_FOUND: ["Selected doctor was not found.", 400],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to assign the consultation.",
      500,
      undefined,
      requestId,
    );
  }
}
