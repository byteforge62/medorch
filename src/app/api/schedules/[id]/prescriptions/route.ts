import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  createSchedulePrescription,
  getSchedulePrescriptions,
} from "@/server/services/patient-care.service";
import {
  careScheduleIdSchema,
  createPrescriptionSchema,
} from "@/server/validation/patient-care.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "prescriptions:manage",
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

    const prescriptions = await getSchedulePrescriptions(validation.data.id);

    return apiSuccess(prescriptions, 200);
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/schedules/[id]/prescriptions error:`,
      error,
    );

    if (error instanceof Error && error.message === "SCHEDULE_NOT_FOUND") {
      return apiError("Schedule not found.", 404, undefined, requestId);
    }

    return apiError(
      "Failed to fetch prescriptions.",
      500,
      undefined,
      requestId,
    );
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "prescriptions:manage",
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

    const validation = createPrescriptionSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid prescription.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const prescription = await createSchedulePrescription(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data,
    );

    return apiSuccess(prescription, 201);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/schedules/[id]/prescriptions error:`,
      error,
    );

    if (error instanceof Error && error.message === "SCHEDULE_NOT_FOUND") {
      return apiError("Schedule not found.", 404, undefined, requestId);
    }

    return apiError(
      "Failed to create the prescription.",
      500,
      undefined,
      requestId,
    );
  }
}
