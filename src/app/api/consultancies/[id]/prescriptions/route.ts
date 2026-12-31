import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { createConsultancyPrescription } from "@/server/services/patient-care.service";
import {
  careConsultancyIdSchema,
  createPrescriptionSchema,
} from "@/server/validation/patient-care.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
    const idValidation = careConsultancyIdSchema.safeParse({ id });

    if (!idValidation.success) {
      return apiError(
        "Invalid consultation ID.",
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

    const prescription = await createConsultancyPrescription(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data,
    );

    return apiSuccess(prescription, 201);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/consultancies/[id]/prescriptions error:`,
      error,
    );

    if (error instanceof Error) {
      if (error.message === "CONSULTANCY_NOT_FOUND") {
        return apiError("Online consultation not found.", 404, undefined, requestId);
      }

      if (error.message === "CONSULTANCY_FORBIDDEN") {
        return apiError(
          "You are not allowed to add a prescription to this consultation.",
          403,
          undefined,
          requestId,
        );
      }
    }

    return apiError(
      "Failed to create the prescription.",
      500,
      undefined,
      requestId,
    );
  }
}
