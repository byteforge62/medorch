'use client';

import React, { useState } from 'react';
import { apiClient, ApiClientError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import { DATA_CHANGED_EVENT } from '@/lib/hooks/useAutoRefresh';

export type ConfirmationStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface ConfirmationView {
  status: ConfirmationStatus;
  note?: string | null;
  respondedAt?: string | null;
}

export const CONFIRMATION_LABEL: Record<ConfirmationStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Unavailable',
};

const PILL_TONE: Record<ConfirmationStatus, string> = {
  PENDING: 'bg-warning-soft text-warning',
  CONFIRMED: 'bg-success-soft text-success',
  REJECTED: 'bg-danger-soft text-danger',
};

export function ConfirmationStatusPill({
  status,
  className = '',
}: {
  status: ConfirmationStatus;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${PILL_TONE[status]} ${className}`}
    >
      {CONFIRMATION_LABEL[status]}
    </span>
  );
}

export function ScheduleConfirmationActions({
  scheduleId,
  scheduleLabel,
  status = 'PENDING',
  onUpdated,
  onOptimisticChange,
  compact = false,
}: {
  scheduleId: string;
  scheduleLabel?: string;
  status?: ConfirmationStatus;
  onUpdated?: (status: ConfirmationStatus) => void;
  onOptimisticChange?: (status: ConfirmationStatus) => void;
  compact?: boolean;
}) {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (next: 'CONFIRMED' | 'REJECTED') => {
    if (next === 'REJECTED') {
      const confirmed = window.confirm(
        'Mark yourself unavailable for this case? The admin team will be notified.',
      );
      if (!confirmed) return;
    }

    const previousStatus = status;

    // Show the new answer at once; roll it back if the server rejects it
    onOptimisticChange?.(next);
    setIsSubmitting(true);
    setError('');

    try {
      await apiClient.post(`/api/schedules/${scheduleId}/confirmations`, {
        status: next,
      });

      toast.success(
        next === 'CONFIRMED'
          ? 'Availability confirmed.'
          : 'Marked unavailable. The admin team was notified.',
      );
      window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
      onUpdated?.(next);
    } catch (caught: unknown) {
      onOptimisticChange?.(previousStatus);
      const message =
        caught instanceof ApiClientError
          ? caught.message
          : 'Could not save your response.';
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={status === 'CONFIRMED' ? 'secondary' : 'primary'}
          isLoading={isSubmitting}
          disabled={status === 'CONFIRMED'}
          aria-label={
            scheduleLabel
              ? `Confirm availability for ${scheduleLabel}`
              : 'Confirm availability'
          }
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void submit('CONFIRMED');
          }}
        >
          {compact ? 'Confirm' : 'Confirm availability'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSubmitting || status === 'REJECTED'}
          aria-label={
            scheduleLabel
              ? `Mark unavailable for ${scheduleLabel}`
              : 'Mark unavailable'
          }
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void submit('REJECTED');
          }}
        >
          {compact ? 'Unavailable' : 'Not available'}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-danger mt-1.5 text-[11px]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
