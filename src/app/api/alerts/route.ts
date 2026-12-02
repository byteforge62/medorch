import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { getAlerts, createAlert } from "@/server/services/alerts.service";
import {
  createAlertSchema,
  getAlertsQuerySchema,
} from "@/server/validation/alerts.validation";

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

    const { searchParams } = new URL(request.url);
    const rawQuery = {
      userId: searchParams.get("userId") || undefined,
      isRead: searchParams.get("isRead") || undefined,
      severity: searchParams.get("severity") || undefined,
      type: searchParams.get("type") || undefined,
    };

    const validation = getAlertsQuerySchema.safeParse(rawQuery);

    if (!validation.success) {
      return apiError(
        "Invalid query parameters.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const alerts = await getAlerts(validation.data, session.user);

    return apiSuccess(alerts, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/alerts error:`, error);

    return apiError("Failed to fetch alerts.", 500, undefined, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "alerts:create",
      requestId,
    );

    if (!session) {
      return response;
    }

    const bodyResult = await readJsonBody(request);
    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = createAlertSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid alert data.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    /* The service, not the form, decides who may receive the alert: a
       non-admin caller is always pinned to their own account. */
    const alert = await createAlert(validation.data, session.user);

    return apiSuccess(alert, 200);
  } catch (error) {
    console.error(`[${requestId}] POST /api/alerts error:`, error);

    if (error instanceof Error && error.message === "USER_NOT_FOUND") {
      return apiError("Recipient user not found.", 404, undefined, requestId);
    }

    if (error instanceof Error && error.message === "SCHEDULE_NOT_FOUND") {
      return apiError("Referenced schedule not found.", 404, undefined, requestId);
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2003"
    ) {
      return apiError(
        "Invalid foreign key reference.",
        400,
        undefined,
        requestId,
      );
    }

    return apiError("Failed to create alert.", 500, undefined, requestId);
  }
}
