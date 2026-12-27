import { apiError } from '@/server/api/response';
import { getRequestId } from '@/server/api/request-id';
import { getApiSession } from '@/server/auth/authorization';
import { handleStaffSchedules } from '@/server/api/me-read-handlers';
import { getSchedulesForStaff } from '@/server/services/schedule.service';
import { runConfirmationReminderDispatch } from '@/server/services/confirmations.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const session = await getApiSession();

    return handleStaffSchedules({
      session,
      requestId,
      getData: async (userId) => {
        await runConfirmationReminderDispatch();

        const assignments = await getSchedulesForStaff(userId);

        return assignments.map(({ schedule, ...assignment }) => {
          const { confirmations, ...scheduleWithoutConfirmations } = schedule;

          return {
            ...assignment,
            schedule: scheduleWithoutConfirmations,
            confirmation: confirmations[0] ?? null,
          };
        });
      },
    });
  } catch (error) {
    console.error(
      `[${requestId}] GET /api/me/staff-schedules session error:`,
      error,
    );

    return apiError(
      'Failed to fetch your staff assignments.',
      500,
      undefined,
      requestId,
    );
  }
}
