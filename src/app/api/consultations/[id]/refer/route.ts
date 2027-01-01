import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { referConsultation } from "@/server/services/triage.service";
import {
  referConsultationSchema,
  triageIdSchema,
} from "@/server/validation/triage.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      ["consultancies:manage", "triage:manage"],
      requestId,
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

    const validation = referConsultationSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid referral.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const consultation = await referConsultation(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data,
    );

    return apiSuccess(consultation, 200);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/consultations/[id]/refer error:`,
      error,
    );

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        CONSULTATION_NOT_FOUND: ["Consultation not found.", 404],
        CONSULTATION_FORBIDDEN: [
          "Only the assigned doctor can refer this consultation.",
          403,
        ],
        CONSULTATION_CLOSED: ["This consultation is already closed.", 409],
        DEPARTMENT_NOT_FOUND: ["Selected department was not found.", 400],
        DOCTOR_NOT_FOUND: ["Selected doctor was not found.", 400],
        REFERRAL_SAME_TARGET: [
          "Choose a different department or doctor for the referral.",
          400,
        ],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to refer the consultation.",
      500,
      undefined,
      requestId,
    );
  }
}
