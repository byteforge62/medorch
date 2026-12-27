'use client';

import React, { useId, useState } from 'react';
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
  const reasonId = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isDeclining, setIsDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  const submit = async (next: 'CONFIRMED' | 'REJECTED', note?: string) => {
    const previousStatus = status;

    // Show the new answer at once; roll it back if the server rejects it
    onOptimisticChange?.(next);
    setIsSubmitting(true);
    setError('');

    try {
      await apiClient.post(`/api/schedules/${scheduleId}/confirmations`, {
        status: next,
        ...(note ? { note } : {}),
      });

      toast.success(
        next === 'CONFIRMED'
          ? 'Availability confirmed.'
          : 'Marked unavailable. The admin team was notified.',
      );
      if (next === 'REJECTED') {
        setIsDeclining(false);
        setReason('');
        setReasonError('');
      }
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

  const handleDecline = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reason.trim();

    if (!trimmed) {
      setReasonError('Please give a short reason for the admin team.');
      return;
    }

    setReasonError('');
    void submit('REJECTED', trimmed);
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={status === 'CONFIRMED' ? 'secondary' : 'primary'}
          isLoading={isSubmitting && !isDeclining}
          disabled={status === 'CONFIRMED' || isSubmitting}
          aria-label={
            scheduleLabel
              ? `Confirm availability for ${scheduleLabel}`
              : 'Confirm availability'
          }
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setIsDeclining(false);
            setReasonError('');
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
          aria-expanded={isDeclining}
          aria-label={
            scheduleLabel
              ? `Mark unavailable for ${scheduleLabel}`
              : 'Mark unavailable'
          }
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setError('');
            setReasonError('');
            setIsDeclining(true);
          }}
        >
          {compact ? 'Unavailable' : 'Not available'}
        </Button>
      </div>

      {isDeclining && status !== 'REJECTED' ? (
        <form
          onSubmit={handleDecline}
          className="border-rule bg-surface-subtle/50 mt-2 max-w-sm space-y-1.5 rounded-[10px] border p-2.5"
        >
          <label
            htmlFor={reasonId}
            className="text-ink-secondary block text-[11px] font-semibold"
          >
            Why can you not attend?
          </label>
          <textarea
            id={reasonId}
            name="confirmation-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError('');
            }}
            rows={2}
            maxLength={500}
            autoFocus
            required
            placeholder={
              scheduleLabel
                ? `Reason for ${scheduleLabel}`
                : 'For example: illness, emergency leave'
            }
            className="border-rule bg-sheet text-ink placeholder:text-ink-subtle focus:border-primary focus-visible:outline-primary w-full resize-y rounded-[8px] border px-2.5 py-1.5 text-[12px] leading-snug focus-visible:outline-2 focus-visible:outline-offset-1"
          />
          <p className="text-ink-muted text-[10.5px]">
            The admin team sees this reason in the notification and on the
            schedule.
          </p>
          {reasonError ? (
            <p role="alert" className="text-danger text-[11px]">
              {reasonError}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="submit"
              size="sm"
              variant="outline"
              isLoading={isSubmitting}
            >
              Send not available
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => {
                setIsDeclining(false);
                setReason('');
                setReasonError('');
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="text-danger mt-1.5 text-[11px]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
