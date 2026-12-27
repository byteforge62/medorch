import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readLiveDataVersion } from "@/server/services/live.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "alerts:read",
      requestId,
    );

    if (!session) {
      return response;
    }

    const version = await readLiveDataVersion();

    return apiSuccess({ version }, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/live/version error:`, error);

    return apiError(
      "Failed to read the live data version.",
      500,
      undefined,
      requestId,
    );
  }
}
