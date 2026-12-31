import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { getPatientInstructions } from "@/server/services/patient-care.service";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "schedules:instructions:read:own",
      requestId,
    );

    if (!session) {
      return response;
    }

    const instructions = await getPatientInstructions(session.user.id);

    return apiSuccess(instructions, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/me/instructions error:`, error);

    return apiError(
      "Failed to load your visit instructions.",
      500,
      undefined,
      requestId,
    );
  }
}
