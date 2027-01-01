'use client';

import { useEffect, useState } from 'react';
import { PaperPlaneTilt } from '@phosphor-icons/react';

import { apiClient } from '@/lib/api/client';
import { useToast } from '@/components/ui/ToastProvider';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';

export type ConsultancyMessage = {
  id: string;
  consultancyId: string;
  senderId: string;
  senderRole: 'ADMIN' | 'DOCTOR' | 'OT_STAFF' | 'PATIENT';
  body: string;
  createdAt: string;
  sender: { id: string; name: string };
};

const ROLE_LABEL: Record<ConsultancyMessage['senderRole'], string> = {
  ADMIN: 'Administrator',
  DOCTOR: 'Doctor',
  OT_STAFF: 'Theatre staff',
  PATIENT: 'Patient',
};

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** Discussion thread for one online consultation, shared by patient and doctor. */
export function ConsultancyThread({
  consultancyId,
  viewerRole,
  closed,
}: {
  consultancyId: string;
  viewerRole: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  closed: boolean;
}) {
  const toast = useToast();
  const [messages, setMessages] = useState<ConsultancyMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiClient.get<ConsultancyMessage[]>(
          `/api/consultancies/${consultancyId}/messages`,
        );
        if (!cancelled) {
          setMessages(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load the discussion.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [consultancyId, reloadKey]);

  async function send() {
    const body = draft.trim();
    if (!body) return;

    setSending(true);

    try {
      const created = await apiClient.post<ConsultancyMessage>(
        `/api/consultancies/${consultancyId}/messages`,
        { body },
      );
      setMessages((current) => [...current, created]);
      setDraft('');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not send the message.',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <p className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.08em] uppercase">
        Problem discussion
      </p>

      {loading ? (
        <div className="bg-surface-muted h-14 animate-pulse rounded" />
      ) : error ? (
        <p className="text-danger text-[11.5px]">{error}</p>
      ) : messages.length === 0 ? (
        <p className="text-ink-muted text-[11.5px]">
          No messages yet. Write a message to discuss the problem.
        </p>
      ) : (
        <ul className="space-y-2">
          {messages.map((message) => {
            const mine = message.senderRole === viewerRole;
            return (
              <li
                key={message.id}
                className={`rounded-[var(--radius-md)] border px-3 py-2 ${
                  mine
                    ? 'border-primary/20 bg-primary-soft/40'
                    : 'border-border bg-surface-subtle'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-foreground text-[11.5px] font-semibold">
                    {mine
                      ? 'You'
                      : `${message.sender.name} · ${ROLE_LABEL[message.senderRole]}`}
                  </span>
                  <span className="text-ink-subtle text-[10px] tabular-nums">
                    {formatWhen(message.createdAt)}
                  </span>
                </div>
                <p className="text-ink-secondary mt-1 text-[12px] leading-relaxed whitespace-pre-wrap">
                  {message.body}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {closed ? (
        <p className="text-ink-muted text-[11px]">
          This consultation is closed. The discussion is read-only.
        </p>
      ) : (
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={2}
            maxLength={2000}
            disabled={sending}
            placeholder={
              viewerRole === 'PATIENT'
                ? 'Describe your problem or reply to the doctor…'
                : 'Reply to the patient…'
            }
            aria-label="Message"
            className="control text-ink placeholder:text-ink-subtle h-auto min-h-16 w-full flex-1 resize-y px-3 py-2 text-[12px] outline-none"
          />
          <button
            type="submit"
            disabled={sending || draft.trim().length === 0}
            className="bg-primary hover:bg-primary-hover inline-flex items-center gap-1.5 rounded-[var(--radius-control)] px-3 py-2 text-[11.5px] font-semibold text-white disabled:opacity-50"
          >
            <PaperPlaneTilt size={13} aria-hidden="true" />
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      )}
    </div>
  );
}
