import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { updatePrescriptionStatus } from "@/server/services/patient-care.service";
import {
  carePrescriptionIdSchema,
  updatePrescriptionStatusSchema,
} from "@/server/validation/patient-care.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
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
    const idValidation = carePrescriptionIdSchema.safeParse({ id });

    if (!idValidation.success) {
      return apiError(
        "Invalid prescription ID.",
        400,
        idValidation.error.flatten(),
        requestId,
      );
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = updatePrescriptionStatusSchema.safeParse(
      bodyResult.data,
    );

    if (!validation.success) {
      return apiError(
        "Invalid prescription status.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const prescription = await updatePrescriptionStatus(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data.status,
    );

    return apiSuccess(prescription, 200);
  } catch (error) {
    console.error(
      `[${requestId}] PATCH /api/prescriptions/[id] error:`,
      error,
    );

    if (error instanceof Error) {
      if (error.message === "PRESCRIPTION_NOT_FOUND") {
        return apiError("Prescription not found.", 404, undefined, requestId);
      }

      if (error.message === "PRESCRIPTION_FORBIDDEN") {
        return apiError(
          "You are not allowed to change this prescription.",
          403,
          undefined,
          requestId,
        );
      }
    }

    return apiError(
      "Failed to update the prescription.",
      500,
      undefined,
      requestId,
    );
  }
}
