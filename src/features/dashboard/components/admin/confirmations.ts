import type { ConfirmationStatus, ScheduleDetail } from './types';

export type TeamConfirmationSummary = {
  total: number;
  confirmed: number;
  pending: number;
  rejected: number;
  pendingNames: string[];
  rejectedNames: string[];
  rejectedDetails: string[];
};

export function confirmationStatusFor(
  detail: ScheduleDetail | undefined,
  userId: string,
): ConfirmationStatus {
  return (
    detail?.confirmations?.find((confirmation) => confirmation.userId === userId)
      ?.status ?? 'PENDING'
  );
}

export function summarizeTeamConfirmations(
  detail: ScheduleDetail | undefined,
): TeamConfirmationSummary {
  const summary: TeamConfirmationSummary = {
    total: 0,
    confirmed: 0,
    pending: 0,
    rejected: 0,
    pendingNames: [],
    rejectedNames: [],
    rejectedDetails: [],
  };

  if (!detail) return summary;

  const team = new Map<string, string>();
  if (detail.surgeon) team.set(detail.surgeon.id, detail.surgeon.name);
  for (const assignment of detail.staff) {
    if (!team.has(assignment.userId)) {
      team.set(assignment.userId, assignment.user.name);
    }
  }

  for (const [userId, name] of team) {
    const status = confirmationStatusFor(detail, userId);
    summary.total += 1;
    if (status === 'CONFIRMED') {
      summary.confirmed += 1;
    } else if (status === 'REJECTED') {
      summary.rejected += 1;
      summary.rejectedNames.push(name);
      const note = detail.confirmations?.find(
        (confirmation) => confirmation.userId === userId,
      )?.note;
      summary.rejectedDetails.push(note ? `${name}: ${note}` : name);
    } else {
      summary.pending += 1;
      summary.pendingNames.push(name);
    }
  }

  return summary;
}
