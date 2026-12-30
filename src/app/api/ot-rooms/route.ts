import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { getOTRooms, createOTRoom } from "@/server/services/ot-room.service";
import { getDoctorDepartmentId } from "@/server/services/doctor.service";
import { createOTRoomSchema } from "@/server/validation/ot-room.validation";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "otRooms:read",
      requestId,
    );

    if (!session) {
      return response;
    }

    if (session.user.role === "DOCTOR") {
      const departmentId = await getDoctorDepartmentId(session.user.id);

      if (!departmentId) {
        return apiSuccess([], 200);
      }

      const otRooms = await getOTRooms(departmentId);

      return apiSuccess(otRooms, 200);
    }

    const otRooms = await getOTRooms();

    return apiSuccess(otRooms, 200);
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/ot-rooms error:`,
      error,
    );

    return apiError(
      "Failed to fetch OT rooms.",
      500,
      undefined,
      requestId,
    );
  }
}
export async function POST(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission(
      "otRooms:manage",
      requestId,
    );

    if (!session) {
      return response;
    }

    const bodyResult = await readJsonBody(request);
    if (!bodyResult.success) {
      return apiError("Invalid JSON request body.", 400, undefined, requestId);
    }

    const validation = createOTRoomSchema.safeParse(bodyResult.data);

    if (!validation.success) {
      return apiError(
        "Invalid OT room data.",
        400,
        validation.error.flatten(),
        requestId,
      );
    }

    const otRoom = await createOTRoom(validation.data,session.user.id);

    return apiSuccess(otRoom, 200);
  } catch (error) {
    console.error(
      `[${requestId}] POST /api/ot-rooms error:`,
      error,
    );

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return apiError(
        "An OT room with this code already exists.",
        409,
        undefined,
        requestId,
      );
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2003"
    ) {
      return apiError(
        "The specified department does not exist.",
        400,
        undefined,
        requestId,
      );
    }

    return apiError(
      "Failed to create OT room.",
      500,
      undefined,
      requestId,
    );
  }
}