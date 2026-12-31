import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { updateOnlineConsultancy } from "@/server/services/patient-care.service";
import {
  careConsultancyIdSchema,
  updateConsultancySchema,
} from "@/server/validation/patient-care.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      ["consultancies:manage", "consultancies:request"],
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

    const validation = updateConsultancySchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid consultation update.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const consultancy = await updateOnlineConsultancy(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data,
    );

    return apiSuccess(consultancy, 200);
  } catch (error) {
    console.error(
      `[${requestId}] PATCH /api/consultancies/[id] error:`,
      error,
    );

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        CONSULTANCY_NOT_FOUND: ["Online consultation not found.", 404],
        CONSULTANCY_FORBIDDEN: [
          "You are not allowed to change this online consultation.",
          403,
        ],
        CONSULTANCY_CLOSED: [
          "This online consultation is already closed.",
          409,
        ],
        CONSULTANCY_TIME_REQUIRED: [
          "Choose a date and time to schedule the consultation.",
          400,
        ],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to update the online consultation.",
      500,
      undefined,
      requestId,
    );
  }
}
