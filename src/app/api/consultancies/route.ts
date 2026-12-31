import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { listConsultancies } from "@/server/services/patient-care.service";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "consultancies:manage",
      requestId,
    );

    if (!session) {
      return response;
    }

    const consultancies = await listConsultancies({
      id: session.user.id,
      role: session.user.role,
    });

    return apiSuccess(consultancies, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/consultancies error:`, error);

    return apiError(
      "Failed to fetch online consultations.",
      500,
      undefined,
      requestId,
    );
  }
}
