import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { getPatientPrescriptions } from "@/server/services/patient-care.service";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "prescriptions:read:own",
      requestId,
    );

    if (!session) {
      return response;
    }

    const prescriptions = await getPatientPrescriptions(session.user.id);

    return apiSuccess(prescriptions, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/me/prescriptions error:`, error);

    return apiError(
      "Failed to load your prescriptions.",
      500,
      undefined,
      requestId,
    );
  }
}
