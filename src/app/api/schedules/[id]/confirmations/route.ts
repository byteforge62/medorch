import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  ConfirmationCooldownError,
  ConfirmationOverlapError,
  respondToScheduleConfirmation,
} from "@/server/services/confirmations.service";
import {
  scheduleConfirmationResponseSchema,
  scheduleIdSchema,
} from "@/server/validation/schedule.validation";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "schedules:confirm",
      requestId,
    );

    if (!session) {
      return response;
    }

    const { id } = await params;
    const idValidation = scheduleIdSchema.safeParse({ id });

    if (!idValidation.success) {
      return apiError(
        "Invalid schedule ID.",
        400,
        idValidation.error.flatten(),
        requestId,
      );
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = scheduleConfirmationResponseSchema.safeParse(
      bodyResult.data,
    );

    if (!validation.success) {
      return apiError(
        "Invalid confirmation response.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const result = await respondToScheduleConfirmation({
      scheduleId: idValidation.data.id,
      userId: session.user.id,
      status: validation.data.status,
      note: validation.data.note,
    });

    return apiSuccess(result, 200);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/schedules/[id]/confirmations error:`,
      error,
    );

    if (error instanceof ConfirmationOverlapError) {
      const slot = (value: Date) =>
        new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(value);
      const conflicts = error.conflicts.map((conflict) => ({
        id: conflict.id,
        procedure: conflict.procedure,
        startTime: conflict.startTime.toISOString(),
        endTime: conflict.endTime.toISOString(),
        slot: slot(conflict.startTime),
      }));

      return apiError(
        `This case overlaps your accepted schedule ${conflicts
          .map((conflict) => `"${conflict.procedure}" at ${conflict.slot}`)
          .join(", ")}. You cannot confirm overlapping cases. Mark this case unavailable or ask the admin team to reschedule it.`,
        409,
        { conflicts },
        requestId,
      );
    }

    if (error instanceof ConfirmationCooldownError) {
      return apiError(
        `Your response was just updated. Try again in ${error.retryAfterMinutes} minute${
          error.retryAfterMinutes === 1 ? "" : "s"
        }.`,
        429,
        undefined,
        requestId,
      );
    }

    if (error instanceof Error) {
      if (error.message === "SCHEDULE_NOT_FOUND") {
        return apiError("Schedule not found.", 404, undefined, requestId);
      }

      if (error.message === "NOT_ASSIGNED_TO_SCHEDULE") {
        return apiError(
          "You are not assigned to this schedule.",
          403,
          undefined,
          requestId,
        );
      }

      if (error.message === "SCHEDULE_CLOSED") {
        return apiError(
          "Completed or cancelled schedules cannot be confirmed.",
          409,
          undefined,
          requestId,
        );
      }
    }

    return apiError(
      "Failed to record your confirmation.",
      500,
      undefined,
      requestId,
    );
  }
}
