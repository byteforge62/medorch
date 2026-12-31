import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  getMyConsultancyAvailability,
  setMyConsultancyAvailability,
} from "@/server/services/patient-care.service";
import { updateConsultancyAvailabilitySchema } from "@/server/validation/patient-care.validation";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "consultancies:manage",
      requestId,
      ["DOCTOR"],
      "Only doctors can set online consultation availability.",
    );

    if (!session) {
      return response;
    }

    const availability = await getMyConsultancyAvailability(session.user.id);

    return apiSuccess(availability, 200);
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/me/consultancy-availability error:`,
      error,
    );

    if (
      error instanceof Error &&
      error.message === "DOCTOR_PROFILE_NOT_FOUND"
    ) {
      return apiError(
        "No doctor profile is linked to this account.",
        404,
        undefined,
        requestId,
      );
    }

    return apiError(
      "Failed to load your consultation availability.",
      500,
      undefined,
      requestId,
    );
  }
}

export async function PATCH(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "consultancies:manage",
      requestId,
      ["DOCTOR"],
      "Only doctors can set online consultation availability.",
    );

    if (!session) {
      return response;
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = updateConsultancyAvailabilitySchema.safeParse(
      bodyResult.data,
    );

    if (!validation.success) {
      return apiError(
        "Invalid availability value.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const availability = await setMyConsultancyAvailability(
      session.user.id,
      validation.data.available,
    );

    return apiSuccess(availability, 200);
  } catch (error) {
    console.error(
      `[${requestId}] PATCH /api/me/consultancy-availability error:`,
      error,
    );

    if (
      error instanceof Error &&
      error.message === "DOCTOR_PROFILE_NOT_FOUND"
    ) {
      return apiError(
        "No doctor profile is linked to this account.",
        404,
        undefined,
        requestId,
      );
    }

    return apiError(
      "Failed to update your consultation availability.",
      500,
      undefined,
      requestId,
    );
  }
}
