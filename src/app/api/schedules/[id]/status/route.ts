import { getScheduleConstraintConflictMessage } from "@/server/errors/schedule-conflict-error";
import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import {
  getScheduleById,
  updateScheduleStatusById,
} from "@/server/services/schedule.service";
import { getDoctorDepartmentId } from "@/server/services/doctor.service";
import { doctorCanAccessSchedule } from "@/server/auth/schedule-access";
import {
  scheduleIdSchema,
  updateScheduleStatusSchema,
} from "@/server/validation/schedule.validation";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "schedules:manage",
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

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return apiError(
        "Invalid JSON request body.",
        400,
        undefined,
        requestId,
      );
    }

    const validation = updateScheduleStatusSchema.safeParse(body);

    if (!validation.success) {
      return apiError(
        "Invalid schedule status.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    if (session.user.role === "DOCTOR") {
      const existing = await getScheduleById(idValidation.data.id);
      const departmentId = await getDoctorDepartmentId(session.user.id);

      if (
        !existing ||
        !doctorCanAccessSchedule(existing, session.user.id, departmentId)
      ) {
        return apiError(
          "Schedule not found.",
          404,
          undefined,
          requestId,
        );
      }
    }

    const schedule = await updateScheduleStatusById(
      idValidation.data.id,
      validation.data.status,
      session.user.id
    );

    return apiSuccess(schedule, 200);
  } catch (error) {
    console.error(
      `[${requestId}] PATCH /api/schedules/[id]/status error:`,
      error,
    );

    const conflictMessage = getScheduleConstraintConflictMessage(error);

    if (conflictMessage) {
      return apiError(
        conflictMessage,
        409,
        undefined,
        requestId,
      );
    }

    if (error instanceof Error) {
      if (error.message === "SCHEDULE_NOT_FOUND") {
        return apiError(
          "Schedule not found.",
          404,
          undefined,
          requestId,
        );
      }

      if (
        error.message === "INVALID_STATUS_TRANSITION"
      ) {
        return apiError(
          "Invalid schedule status transition.",
          409,
          undefined,
          requestId,
        );
      }

      if (error.message === "SCHEDULE_STATUS_CONFLICT") {
        return apiError(
          "Schedule status changed concurrently. Refresh and retry.",
          409,
          undefined,
          requestId,
        );
      }
    }

    return apiError(
      "Failed to update schedule status.",
      500,
      undefined,
      requestId,
    );
  }
}