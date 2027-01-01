import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import {
  getConsultancyMessages,
  sendConsultancyMessage,
} from "@/server/services/patient-care.service";
import {
  careConsultancyIdSchema,
  createConsultancyMessageSchema,
} from "@/server/validation/patient-care.validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      ["consultancies:manage", "consultancies:read:own"],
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

    const messages = await getConsultancyMessages(idValidation.data.id, {
      id: session.user.id,
      role: session.user.role,
    });

    return apiSuccess(messages, 200);
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/consultancies/[id]/messages error:`,
      error,
    );

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        CONSULTANCY_NOT_FOUND: ["Online consultation not found.", 404],
        CONSULTANCY_FORBIDDEN: [
          "You are not allowed to read this discussion.",
          403,
        ],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to load the consultation messages.",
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
      ["consultancies:manage", "consultancies:read:own"],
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

    const validation = createConsultancyMessageSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid message.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const message = await sendConsultancyMessage(
      idValidation.data.id,
      { id: session.user.id, role: session.user.role },
      validation.data.body,
    );

    return apiSuccess(message, 201);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/consultancies/[id]/messages error:`,
      error,
    );

    if (error instanceof Error) {
      const messages: Record<string, [string, number]> = {
        CONSULTANCY_NOT_FOUND: ["Online consultation not found.", 404],
        CONSULTANCY_FORBIDDEN: [
          "You are not allowed to write in this discussion.",
          403,
        ],
        CONSULTANCY_CLOSED: ["This online consultation is already closed.", 409],
      };

      const mapped = messages[error.message];

      if (mapped) {
        return apiError(mapped[0], mapped[1], undefined, requestId);
      }
    }

    return apiError(
      "Failed to send the message.",
      500,
      undefined,
      requestId,
    );
  }
}
