import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { listSymptomTags } from "@/server/services/triage.service";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "triage:read",
      requestId,
    );

    if (!session) {
      return response;
    }

    const query = new URL(request.url).searchParams.get("q") ?? undefined;
    const tags = await listSymptomTags(query);

    return apiSuccess(tags, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/triage/symptoms error:`, error);

    return apiError(
      "Failed to load the symptom list.",
      500,
      undefined,
      requestId,
    );
  }
}
