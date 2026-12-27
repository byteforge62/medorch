import type {
  WorkspaceConfirmation,
  WorkspaceSchedule,
} from '@/types/schedule-workspace.types';

export type ScheduleConfirmationSummary = {
  total: number;
  confirmed: number;
  pending: number;
  rejected: number;
  rejectedNames: string[];
};

export function confirmationRecordFor(
  schedule: WorkspaceSchedule,
  userId: string,
): WorkspaceConfirmation | null {
  return (
    schedule.confirmations?.find(
      (confirmation) => confirmation.userId === userId,
    ) ?? null
  );
}

export function confirmationStatusFor(
  schedule: WorkspaceSchedule,
  userId: string,
): WorkspaceConfirmation['status'] {
  return confirmationRecordFor(schedule, userId)?.status ?? 'PENDING';
}

export function summarizeScheduleConfirmations(
  schedule: WorkspaceSchedule,
): ScheduleConfirmationSummary {
  const team = new Map<string, string>();

  if (schedule.surgeon) {
    team.set(schedule.surgeon.id, schedule.surgeon.name);
  }

  for (const assignment of schedule.staff) {
    if (!team.has(assignment.userId)) {
      team.set(assignment.userId, assignment.user.name);
    }
  }

  const summary: ScheduleConfirmationSummary = {
    total: 0,
    confirmed: 0,
    pending: 0,
    rejected: 0,
    rejectedNames: [],
  };

  for (const [userId, name] of team) {
    const status = confirmationStatusFor(schedule, userId);
    summary.total += 1;

    if (status === 'CONFIRMED') {
      summary.confirmed += 1;
    } else if (status === 'REJECTED') {
      summary.rejected += 1;
      summary.rejectedNames.push(name);
    } else {
      summary.pending += 1;
    }
  }

  return summary;
}

export function confirmationSummaryLabel(
  summary: ScheduleConfirmationSummary,
) {
  if (summary.total === 0) return 'No team assigned';
  if (summary.rejected > 0) {
    return `${summary.rejected} unavailable · ${summary.confirmed}/${summary.total} confirmed`;
  }
  if (summary.pending > 0) {
    return `${summary.confirmed}/${summary.total} confirmed · ${summary.pending} pending`;
  }
  return `All ${summary.total} confirmed`;
}
