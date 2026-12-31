import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { getPortalDoctors } from "@/server/services/patient-care.service";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "consultancies:request",
      requestId,
    );

    if (!session) {
      return response;
    }

    const doctors = await getPortalDoctors();

    return apiSuccess(doctors, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/me/doctors error:`, error);

    return apiError(
      "Failed to load the doctor list.",
      500,
      undefined,
      requestId,
    );
  }
}
