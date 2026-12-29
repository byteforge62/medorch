import { getApiSession } from '@/server/auth/authorization';
import { getRequestId } from '@/server/api/request-id';
import { readJsonBody } from '@/server/api/validation';
import { apiError, apiSuccess } from '@/server/api/response';
import {
  getUserPreferences,
  updateUserPreferences,
} from '@/server/services/preferences.service';
import { updatePreferencesSchema } from '@/server/validation/preferences.validation';

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const session = await getApiSession();

    if (!session?.user) {
      return apiError('Unauthorized', 401, undefined, requestId);
    }

    const preferences = await getUserPreferences(session.user.id);

    return apiSuccess(preferences, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/me/preferences error:`, error);

    return apiError(
      'Failed to load your settings.',
      500,
      undefined,
      requestId,
    );
  }
}

export async function PATCH(request: Request) {
  const requestId = getRequestId(request);

  try {
    const session = await getApiSession();

    if (!session?.user) {
      return apiError('Unauthorized', 401, undefined, requestId);
    }

    const bodyResult = await readJsonBody(request);

    if (!bodyResult.success) {
      return apiError('Invalid JSON request body.', 400, undefined, requestId);
    }

    const parsed = updatePreferencesSchema.safeParse(bodyResult.data);

    if (!parsed.success) {
      return apiError(
        'Invalid settings. Choose a valid theme and toggle value.',
        400,
        parsed.error.flatten(),
        requestId,
      );
    }

    const preferences = await updateUserPreferences(
      session.user.id,
      parsed.data,
    );

    return apiSuccess(preferences, 200);
  } catch (error) {
    console.error(`[${requestId}] PATCH /api/me/preferences error:`, error);

    return apiError(
      'Failed to save your settings.',
      500,
      undefined,
      requestId,
    );
  }
}
