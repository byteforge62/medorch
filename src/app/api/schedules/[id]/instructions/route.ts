import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  getScheduleInstructions,
  saveScheduleInstruction,
} from "@/server/services/patient-care.service";
import {
  careScheduleIdSchema,
  upsertInstructionSchema,
} from "@/server/validation/patient-care.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      ["schedules:instructions:manage", "schedules:read:own"],
      requestId,
    );

    if (!session) {
      return response;
    }

    const { id } = await params;
    const validation = careScheduleIdSchema.safeParse({ id });

    if (!validation.success) {
      return apiError(
        "Invalid schedule ID.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const instructions = await getScheduleInstructions(validation.data.id);

    return apiSuccess(instructions, 200);
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/schedules/[id]/instructions error:`,
      error,
    );

    if (error instanceof Error && error.message === "SCHEDULE_NOT_FOUND") {
      return apiError("Schedule not found.", 404, undefined, requestId);
    }

    return apiError(
      "Failed to fetch patient instructions.",
      500,
      undefined,
      requestId,
    );
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "schedules:instructions:manage",
      requestId,
    );

    if (!session) {
      return response;
    }

    const { id } = await params;
    const idValidation = careScheduleIdSchema.safeParse({ id });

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

    const validation = upsertInstructionSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid patient instructions.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const instruction = await saveScheduleInstruction(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data,
    );

    return apiSuccess(instruction, 200);
  } catch (error) {
    console.error(
      `[${requestId}] PUT /api/schedules/[id]/instructions error:`,
      error,
    );

    if (error instanceof Error && error.message === "SCHEDULE_NOT_FOUND") {
      return apiError("Schedule not found.", 404, undefined, requestId);
    }

    return apiError(
      "Failed to save patient instructions.",
      500,
      undefined,
      requestId,
    );
  }
}
