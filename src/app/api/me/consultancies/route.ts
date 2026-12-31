import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  getPatientConsultancies,
  requestOnlineConsultancy,
} from "@/server/services/patient-care.service";
import { createConsultancyRequestSchema } from "@/server/validation/patient-care.validation";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "consultancies:read:own",
      requestId,
    );

    if (!session) {
      return response;
    }

    const consultancies = await getPatientConsultancies(session.user.id);

    return apiSuccess(consultancies, 200);
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/me/consultancies error:`,
      error,
    );

    return apiError(
      "Failed to load your online consultations.",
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
    );

    if (!session) {
      return response;
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = createConsultancyRequestSchema.safeParse(
      bodyResult.data,
    );

    if (!validation.success) {
      return apiError(
        "Invalid consultation request.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const consultancy = await requestOnlineConsultancy(
      session.user.id,
      validation.data,
    );

    return apiSuccess(consultancy, 201);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/me/consultancies error:`,
      error,
    );

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        PATIENT_NOT_FOUND: [
          "No patient record is linked to this account.",
          404,
        ],
        DOCTOR_NOT_FOUND: ["Selected doctor was not found.", 400],
        DOCTOR_INACTIVE: ["Selected doctor is not active.", 400],
        DOCTOR_UNAVAILABLE: [
          "This doctor is not accepting online consultations right now. Choose another doctor or try again later.",
          409,
        ],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to request an online consultation.",
      500,
      undefined,
      requestId,
    );
  }
}
