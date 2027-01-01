import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { listTriageQueue } from "@/server/services/triage.service";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "triage:read",
      requestId,
      ["ADMIN", "OT_STAFF"],
      "Only admin or staff can view the triage queue.",
    );

    if (!session) {
      return response;
    }

    const queue = await listTriageQueue();

    return apiSuccess(queue, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/triage/queue error:`, error);

    return apiError(
      "Failed to load the triage queue.",
      500,
      undefined,
      requestId,
    );
  }
}
