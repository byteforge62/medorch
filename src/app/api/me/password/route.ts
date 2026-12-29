import { getApiSession } from '@/server/auth/authorization';
import { getRequestId } from '@/server/api/request-id';
import { readJsonBody } from '@/server/api/validation';
import { apiError, apiSuccess } from '@/server/api/response';
import { changeOwnPassword } from '@/server/services/preferences.service';
import { changePasswordSchema } from '@/server/validation/preferences.validation';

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

    const parsed = changePasswordSchema.safeParse(bodyResult.data);

    if (!parsed.success) {
      return apiError(
        'Use a new password between 12 and 128 characters.',
        400,
        parsed.error.flatten(),
        requestId,
      );
    }

    const result = await changeOwnPassword(
      session.user.id,
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );

    if (!result.changed) {
      if (result.reason === 'invalid_current') {
        return apiError(
          'Current password is incorrect.',
          400,
          undefined,
          requestId,
        );
      }

      if (result.reason === 'reused') {
        return apiError(
          'Choose a new password that is different from your current password.',
          400,
          undefined,
          requestId,
        );
      }

      return apiError('Account not found.', 404, undefined, requestId);
    }

    return apiSuccess(
      {
        message:
          'Your password was changed. Sign in again with your new password.',
      },
      200,
    );
  } catch (error) {
    console.error(`[${requestId}] PATCH /api/me/password error:`, error);

    return apiError(
      'Unable to change your password. Please try again later.',
      500,
      undefined,
      requestId,
    );
  }
}
