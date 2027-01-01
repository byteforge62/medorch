'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { VideoCamera } from '@phosphor-icons/react';

import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConsultancyThread } from './ConsultancyThread';
import { TriageQueue } from '@/features/triage/components/TriageQueue';
import { ConsultationReferrals } from '@/features/triage/components/ConsultationReferrals';

type ConsultancyStatus =
  | 'REQUESTED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DECLINED';

type DoctorConsultancy = {
  id: string;
  mode: 'ONLINE' | 'OFFLINE';
  reason: string;
  symptoms: string | null;
  preferredAt: string | null;
  scheduledAt: string | null;
  meetingUrl: string | null;
  status: ConsultancyStatus;
  doctorResponse: string | null;
  advice: string | null;
  createdAt: string;
  unreadMessageCount?: number;
  patient: { id: string; patientCode: string; name: string };
};

const STATUS_LABEL: Record<ConsultancyStatus, string> = {
  REQUESTED: 'Requested',
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  DECLINED: 'Declined',
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function ConsultancyManage() {
  const toast = useToast();
  const { data: session } = useSession();
  const role = session?.user?.role;
  const [consultancies, setConsultancies] = useState<DoctorConsultancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [availability, setAvailability] = useState<boolean | null>(null);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const threadIdRef = useRef<string | null>(null);
  const [draft, setDraft] = useState<
    Record<string, { scheduledAt: string; meetingUrl: string; response: string }>
  >({});
  const [reloadKey, setReloadKey] = useState(0);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  useEffect(() => {
    let cancelled = false;

    async function loadConsultancies() {
      try {
        const data = await apiClient.get<DoctorConsultancy[]>(
          '/api/consultancies',
        );
        if (!cancelled) {
          const list = Array.isArray(data) ? data : [];
          let openId = threadIdRef.current;

          if (!openId) {
            openId =
              list.find((item) => (item.unreadMessageCount ?? 0) > 0)?.id ??
              null;
            if (openId) {
              threadIdRef.current = openId;
              setThreadId(openId);
            }
          }

          setConsultancies(
            openId
              ? list.map((item) =>
                  item.id === openId ? { ...item, unreadMessageCount: 0 } : item,
                )
              : list,
          );
        }
      } catch {
        // Keep the last good list on screen
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    async function loadAvailability() {
      try {
        const data = await apiClient.get<{ available: boolean }>(
          '/api/me/consultancy-availability',
        );
        if (!cancelled) {
          setAvailability(Boolean(data?.available));
        }
      } catch {
        // Keep the last known availability on screen
      }
    }

    void loadConsultancies();
    void loadAvailability();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function toggleAvailability() {
    if (availability === null) return;

    setAvailabilitySaving(true);

    try {
      const data = await apiClient.patch<{ available: boolean }>(
        '/api/me/consultancy-availability',
        { available: !availability },
      );
      setAvailability(Boolean(data?.available));
      toast.success(
        data?.available
          ? 'You are available for online consultations.'
          : 'Online consultation requests are paused.',
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not change your availability.',
      );
    } finally {
      setAvailabilitySaving(false);
    }
  }

  async function updateConsultancy(
    id: string,
    body: {
      status: 'SCHEDULED' | 'COMPLETED' | 'DECLINED' | 'CANCELLED';
      scheduledAt?: string | null;
      meetingUrl?: string | null;
      doctorResponse?: string | null;
    },
  ) {
    setSavingId(id);

    try {
      const updated = await apiClient.patch<DoctorConsultancy>(
        `/api/consultancies/${id}`,
        body,
      );
      setConsultancies((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      );
      toast.success('Consultation updated.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not update the consultation.',
      );
    } finally {
      setSavingId(null);
    }
  }

  const unreadTotal = consultancies.reduce(
    (total, item) => total + (item.unreadMessageCount ?? 0),
    0,
  );

  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
              Patient care
            </p>
            <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
              Consultancy
            </h1>
            <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
              Online consultation and hospital visit requests. Accept with a
              time, or decline with a reason.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={availability === true}
            aria-label="Available for online consultations"
            disabled={availability === null || availabilitySaving}
            onClick={() => void toggleAvailability()}
            className="inline-flex items-center gap-2 self-start rounded-full border border-white/20 px-4 py-2 text-[12px] font-semibold text-white/85 disabled:opacity-60 lg:self-auto"
          >
            <span>
              {availability === null
                ? 'Checking…'
                : availability
                  ? 'Available for online'
                  : 'Paused for online'}
            </span>
            <span
              aria-hidden="true"
              className={`relative h-5 w-9 rounded-full transition-colors ${
                availability ? 'bg-success' : 'bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  availability ? 'translate-x-4' : ''
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      {availability === false ? (
        <p className="panel text-ink-secondary px-4 py-3 text-[12px] sm:px-5">
          You are paused. Patients cannot see you for online consultations and
          new online requests are rejected. Hospital visit requests still reach
          you. Turn the switch on when you are free.
        </p>
      ) : null}

      {role === 'ADMIN' ? <TriageQueue /> : null}

      {role === 'DOCTOR' || role === 'ADMIN' ? (
        <ConsultationReferrals
          canRefer={role === 'DOCTOR' || role === 'ADMIN'}
        />
      ) : null}

      <section className="panel overflow-hidden" aria-labelledby="requests-heading">
        <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <h2
            id="requests-heading"
            className="text-foreground inline-flex items-center gap-1.5 text-[13px] font-semibold"
          >
            <VideoCamera size={15} aria-hidden="true" />
            Requests
          </h2>
          <span className="text-ink-subtle font-mono text-[10px] tracking-[0.12em] uppercase">
            {consultancies.filter((item) => item.status === 'REQUESTED').length}{' '}
            pending
            {unreadTotal > 0 ? (
              <span className="text-danger ml-2">
                {unreadTotal} unread {unreadTotal === 1 ? 'message' : 'messages'}
              </span>
            ) : null}
          </span>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">
            <div className="bg-surface-muted h-16 animate-pulse rounded" />
          </div>
        ) : consultancies.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<VideoCamera size={24} weight="duotone" aria-hidden="true" />}
              title="No requests yet"
              description="When a patient asks for an online consultation or a hospital visit, it appears here."
            />
          </div>
        ) : (
          <ul className="divide-border divide-y">
            {consultancies.map((item) => {
              const itemDraft = draft[item.id] ?? {
                scheduledAt: item.scheduledAt
                  ? item.scheduledAt.slice(0, 16)
                  : '',
                meetingUrl: item.meetingUrl ?? '',
                response: item.doctorResponse ?? '',
              };
              const busy = savingId === item.id;
              const open =
                item.status === 'REQUESTED' || item.status === 'SCHEDULED';
              const isVisit = item.mode === 'OFFLINE';
              const unread = item.unreadMessageCount ?? 0;

              return (
                <li key={item.id} className="px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-foreground text-[12.5px] font-semibold">
                        {item.patient.name}{' '}
                        <span className="text-ink-subtle font-mono text-[10.5px] font-normal">
                          {item.patient.patientCode}
                        </span>
                      </p>
                      <p className="text-foreground-muted mt-0.5 text-[12px]">
                        {item.reason}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isVisit
                            ? 'bg-primary-soft text-primary'
                            : 'bg-surface-muted text-ink-secondary'
                        }`}
                      >
                        {isVisit ? 'Hospital visit' : 'Online'}
                      </span>
                      <span className="bg-surface-muted text-ink-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {STATUS_LABEL[item.status]}
                      </span>
                    </div>
                  </div>

                  {item.symptoms ? (
                    <p className="text-ink-muted mt-1.5 text-[11.5px]">
                      Symptoms: {item.symptoms}
                    </p>
                  ) : null}
                  {item.preferredAt ? (
                    <p className="text-ink-muted mt-1 text-[11.5px]">
                      Preferred time: {formatDate(item.preferredAt)}{' '}
                      {formatTime(item.preferredAt)}
                    </p>
                  ) : null}
                  {item.status === 'SCHEDULED' && item.scheduledAt ? (
                    <p className="text-primary mt-1.5 text-[11.5px] font-semibold">
                      {isVisit ? 'Visit' : 'Consultation'} time:{' '}
                      {formatDate(item.scheduledAt)} {formatTime(item.scheduledAt)}
                    </p>
                  ) : null}
                  {item.doctorResponse ? (
                    <p className="text-ink-secondary mt-1.5 text-[11.5px]">
                      Your reply: {item.doctorResponse}
                    </p>
                  ) : null}
                  {item.meetingUrl && open && !isVisit ? (
                    <a
                      href={item.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline"
                    >
                      <VideoCamera size={12} aria-hidden="true" />
                      Meeting link
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      const opening = threadId !== item.id;
                      threadIdRef.current = opening ? item.id : null;
                      setThreadId(opening ? item.id : null);
                      if (opening && unread > 0) {
                        setConsultancies((current) =>
                          current.map((entry) =>
                            entry.id === item.id
                              ? { ...entry, unreadMessageCount: 0 }
                              : entry,
                          ),
                        );
                      }
                    }}
                    aria-expanded={threadId === item.id}
                    className="text-primary mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold hover:underline"
                  >
                    {threadId === item.id ? 'Hide discussion' : 'Discussion'}
                    {unread > 0 ? (
                      <span className="bg-danger rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {unread > 9 ? '9+' : unread} new
                      </span>
                    ) : null}
                  </button>
                  {threadId === item.id ? (
                    <div className="mt-2">
                      <ConsultancyThread
                        consultancyId={item.id}
                        viewerRole="DOCTOR"
                        closed={!open}
                      />
                    </div>
                  ) : null}

                  {open ? (
                    <div className="mt-3 space-y-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="block">
                          <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                            {isVisit ? 'Visit time' : 'Consultation time'}
                          </span>
                          <input
                            type="datetime-local"
                            value={itemDraft.scheduledAt}
                            onChange={(event) =>
                              setDraft((current) => ({
                                ...current,
                                [item.id]: {
                                  ...itemDraft,
                                  scheduledAt: event.target.value,
                                },
                              }))
                            }
                            disabled={busy}
                            className="control text-ink h-9 w-full px-2.5 text-[12px] outline-none"
                          />
                        </label>
                        {!isVisit ? (
                          <label className="block">
                            <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                              Meeting link (optional)
                            </span>
                            <input
                              type="url"
                              value={itemDraft.meetingUrl}
                              onChange={(event) =>
                                setDraft((current) => ({
                                  ...current,
                                  [item.id]: {
                                    ...itemDraft,
                                    meetingUrl: event.target.value,
                                  },
                                }))
                              }
                              placeholder="https://…"
                              disabled={busy}
                              className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                            />
                          </label>
                        ) : null}
                      </div>
                      <label className="block">
                        <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                          Reply or decline reason (optional)
                        </span>
                        <input
                          type="text"
                          value={itemDraft.response}
                          onChange={(event) =>
                            setDraft((current) => ({
                              ...current,
                              [item.id]: {
                                ...itemDraft,
                                response: event.target.value,
                              },
                            }))
                          }
                          placeholder="For example: not available on that day; please visit on Monday."
                          maxLength={1000}
                          disabled={busy}
                          className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy || !itemDraft.scheduledAt}
                          onClick={() =>
                            void updateConsultancy(item.id, {
                              status: 'SCHEDULED',
                              scheduledAt: new Date(
                                itemDraft.scheduledAt,
                              ).toISOString(),
                              meetingUrl: isVisit
                                ? null
                                : itemDraft.meetingUrl.trim() || null,
                              doctorResponse:
                                itemDraft.response.trim() || null,
                            })
                          }
                          className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-3 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-50"
                        >
                          {busy
                            ? 'Saving…'
                            : isVisit
                              ? 'Accept visit'
                              : 'Schedule'}
                        </button>
                        {item.status === 'SCHEDULED' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void updateConsultancy(item.id, {
                                status: 'COMPLETED',
                                doctorResponse:
                                  itemDraft.response.trim() || null,
                              })
                            }
                            className="border-rule text-ink-secondary hover:text-foreground rounded-[var(--radius-control)] border px-3 py-1.5 text-[11.5px] font-semibold disabled:opacity-50"
                          >
                            Mark completed
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void updateConsultancy(item.id, {
                              status:
                                item.status === 'REQUESTED'
                                  ? 'DECLINED'
                                  : 'CANCELLED',
                              doctorResponse:
                                itemDraft.response.trim() || null,
                            })
                          }
                          className="text-danger px-2 py-1.5 text-[11.5px] font-semibold disabled:opacity-50"
                        >
                          {item.status === 'REQUESTED' ? 'Decline' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
