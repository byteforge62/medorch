'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { apiClient, ApiClientError } from '@/lib/api/client';
import { ALERT_SEVERITY } from '@/lib/operational-status';
import { SCHEDULE_STATUS } from '@/lib/operational-status';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/ToastProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import {
  Bell,
  CalendarCheck,
  CheckCircle,
  Heartbeat,
  VideoCamera,
  Warning,
} from '@phosphor-icons/react';
import { MetricCard } from '@/features/dashboard/components/cards';
import { ConsultancyThread } from '@/features/consultancy/components/ConsultancyThread';
import {
  SchedulePriorityBadge,
  ScheduleStatusBadge,
} from '@/features/schedules/components/ScheduleStatusBadge';
import {
  ConfirmationStatusPill,
  ScheduleConfirmationActions,
  type ConfirmationStatus,
  type ConfirmationView,
} from '@/features/schedules/components/ScheduleConfirmationActions';
import type {
  SchedulePriority,
  ScheduleStatus,
} from '@/features/schedules/components/ScheduleStatusBadge';

interface DoctorSchedule {
  id: string;
  procedure: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: ScheduleStatus;
  priority: SchedulePriority;
  patient: {
    name: string;
    patientCode: string;
  };
  department: {
    name: string;
  };
  otRoom: {
    name: string;
    code: string;
  };
  confirmation?: ConfirmationView | null;
}

const railTone: Record<ScheduleStatus, string> = {
  IN_PROGRESS: SCHEDULE_STATUS.IN_PROGRESS.rail,
  DELAYED: SCHEDULE_STATUS.DELAYED.rail,
  CONFIRMED: SCHEDULE_STATUS.CONFIRMED.rail,
  SCHEDULED: SCHEDULE_STATUS.SCHEDULED.rail,
  COMPLETED: SCHEDULE_STATUS.COMPLETED.rail,
  CANCELLED: SCHEDULE_STATUS.CANCELLED.rail,
};

interface DoctorProfile {
  id: string;
  userId: string;
  specialization: string | null;
  licenseNumber: string | null;
  user: {
    name: string;
    email: string;
    phone: string | null;
    status: string;
  };
  department: { name: string } | null;
}

type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

type DoctorAlert = {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  isRead: boolean;
  createdAt: string;
  schedule: { id: string; procedure: string } | null;
};

type ConsultancyStatus =
  | 'REQUESTED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DECLINED';

type DoctorConsultancy = {
  id: string;
  reason: string;
  symptoms: string | null;
  preferredAt: string | null;
  scheduledAt: string | null;
  meetingUrl: string | null;
  status: ConsultancyStatus;
  doctorResponse: string | null;
  advice: string | null;
  createdAt: string;
  patient: { id: string; patientCode: string; name: string };
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(date);
}

function localTodayKey() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

function timeAgo(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(date);
}

function formatTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Time unavailable';
  }

  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function DoctorDashboard({ userName }: { userName: string }) {
  const { data: session } = useSession();
  const [schedules, setSchedules] = useState<DoctorSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [alerts, setAlerts] = useState<DoctorAlert[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState('');
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);
  const [alertActionError, setAlertActionError] = useState('');
  const [consultancies, setConsultancies] = useState<DoctorConsultancy[]>([]);
  const [consultAvailability, setConsultAvailability] = useState<
    boolean | null
  >(null);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [consultSavingId, setConsultSavingId] = useState<string | null>(null);
  const [consultThreadId, setConsultThreadId] = useState<string | null>(null);
  const [consultDraft, setConsultDraft] = useState<
    Record<string, { scheduledAt: string; meetingUrl: string }>
  >({});
  const toast = useToast();
  const { preferences } = usePreferences();
  const showPreviews = preferences.showAlertPreviews;
  const userId = session?.user?.id;
  const [reloadKey, setReloadKey] = useState(0);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  function applyConfirmationStatus(
    scheduleId: string,
    status: ConfirmationStatus,
  ) {
    setSchedules((current) =>
      current.map((item) =>
        item.id === scheduleId
          ? {
              ...item,
              confirmation: { ...item.confirmation, status },
            }
          : item,
      ),
    );
  }

  useEffect(() => {
    let cancelled = false;

    async function loadSchedules() {
      try {
        const data = await apiClient.get<DoctorSchedule[]>('/api/me/schedules');

        if (!cancelled) {
          setSchedules(data);
          setError('');
        }
      } catch (caught: unknown) {
        if (!cancelled) {
          setError(
            caught instanceof ApiClientError
              ? caught.message
              : 'Unable to load your assigned procedures.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSchedules();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Own profile only, matched inside the directory the clinician may read
  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    async function loadProfile() {
      try {
        const doctors = await apiClient.get<DoctorProfile[]>('/api/doctors');

        if (!cancelled) {
          setProfile(doctors.find((doctor) => doctor.userId === userId) ?? null);
          setProfileError('');
        }
      } catch {
        if (!cancelled) {
          setProfileError('Your profile details could not be loaded.');
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadAlerts() {
      try {
        const data = await apiClient.get<DoctorAlert[]>('/api/alerts');
        if (!cancelled) {
          setAlerts(Array.isArray(data) ? data : []);
          setAlertsError('');
        }
      } catch (caught: unknown) {
        if (!cancelled) {
          setAlertsError(
            caught instanceof ApiClientError
              ? caught.message
              : 'Failed to load your notifications.',
          );
        }
      } finally {
        if (!cancelled) setAlertsLoading(false);
      }
    }

    void loadAlerts();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadConsultancies() {
      try {
        const data = await apiClient.get<DoctorConsultancy[]>(
          '/api/consultancies',
        );
        if (!cancelled) {
          setConsultancies(Array.isArray(data) ? data : []);
        }
      } catch {
        // Keep the last good list on screen
      }
    }

    void loadConsultancies();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadAvailability() {
      try {
        const data = await apiClient.get<{ available: boolean }>(
          '/api/me/consultancy-availability',
        );
        if (!cancelled) {
          setConsultAvailability(Boolean(data?.available));
        }
      } catch {
        // Keep the last known availability on screen
      }
    }

    void loadAvailability();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function toggleConsultAvailability() {
    if (consultAvailability === null) return;

    setAvailabilitySaving(true);

    try {
      const data = await apiClient.patch<{ available: boolean }>(
        '/api/me/consultancy-availability',
        { available: !consultAvailability },
      );
      setConsultAvailability(Boolean(data?.available));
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
    },
  ) {
    setConsultSavingId(id);

    try {
      const updated = await apiClient.patch<DoctorConsultancy>(
        `/api/consultancies/${id}`,
        body,
      );
      setConsultancies((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      );
      toast.success('Online consultation updated.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not update the online consultation.',
      );
    } finally {
      setConsultSavingId(null);
    }
  }

  async function markAlertRead(id: string) {
    setBusyAlertId(id);
    setAlertActionError('');

    try {
      await apiClient.patch<unknown>(`/api/alerts/${id}/read`);
      setAlerts((current) =>
        current.map((alert) =>
          alert.id === id ? { ...alert, isRead: true } : alert,
        ),
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not update the notification.';
      setAlertActionError(msg);
      toast.error(msg);
    } finally {
      setBusyAlertId(null);
    }
  }

  if (loading) {
    return <LoadingState message="Loading your surgical schedule…" />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  const activeSchedules = schedules
    .filter(
      (schedule) =>
        schedule.status !== 'COMPLETED' && schedule.status !== 'CANCELLED',
    )
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));

  const nextSchedule = activeSchedules[0];
  const inTheatre = schedules.filter(
    (schedule) => schedule.status === 'IN_PROGRESS',
  ).length;
  const completedCount = schedules.filter(
    (schedule) => schedule.status === 'COMPLETED',
  ).length;
  const urgentCount = schedules.filter(
    (schedule) =>
      schedule.priority === 'URGENT' || schedule.priority === 'EMERGENCY',
  ).length;

  const isTerminal = (schedule: DoctorSchedule) =>
    schedule.status === 'COMPLETED' || schedule.status === 'CANCELLED';

  const sortedSchedules = [...schedules].sort((a, b) => {
    const terminalDelta = Number(isTerminal(a)) - Number(isTerminal(b));

    if (terminalDelta !== 0) return terminalDelta;

    return Date.parse(a.startTime) - Date.parse(b.startTime);
  });

  const todayKey = localTodayKey();

  return (
    <main className="space-y-7">
      <header className="dashboard-command bg-rail relative mb-6 overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <div className="relative z-10">
          <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
            Clinical workspace
          </p>
          <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
            Day plan
          </h1>
          <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
            Your assigned procedures in time order — next case first, finished
            cases pushed to the foot of the list.
          </p>
          <p className="mt-3 text-[11px] text-white/45">{userName}</p>
        </div>
      </header>

      <section
        aria-label="My clinical profile"
        className="panel px-4 py-3 sm:px-5"
      >
        {profileLoading ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="bg-surface-muted h-3 w-40 animate-pulse rounded" />
            <div className="bg-surface-muted h-3 w-28 animate-pulse rounded" />
          </div>
        ) : profileError ? (
          <p className="text-foreground-muted text-[12px]">{profileError}</p>
        ) : profile ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="min-w-0">
              <p className="eyebrow">Clinician</p>
              <p className="text-foreground mt-1 text-[13px] font-semibold">
                {profile.user.name}
                {profile.specialization ? (
                  <span className="text-foreground-muted font-normal">
                    {' '}
                    · {profile.specialization}
                  </span>
                ) : null}
              </p>
            </div>
            <div>
              <p className="eyebrow">Department</p>
              <p className="text-foreground mt-1 text-[12.5px]">
                {profile.department?.name ?? 'Unassigned'}
              </p>
            </div>
            <div>
              <p className="eyebrow">Licence</p>
              <p className="text-foreground mt-1 font-mono text-[11.5px]">
                {profile.licenseNumber ?? 'Not recorded'}
              </p>
            </div>
            <div className="min-w-0">
              <p className="eyebrow">Contact</p>
              <p className="text-foreground mt-1 truncate text-[12px]">
                {profile.user.email}
                {profile.user.phone ? ` · ${profile.user.phone}` : ''}
              </p>
            </div>
            <Link
              href={`/doctors/${profile.id}`}
              className="text-primary ml-auto text-[11.5px] font-semibold hover:underline"
            >
              Open profile →
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-foreground-muted text-[12px]">
              No clinician profile is linked to your account yet.
            </p>
            <Link
              href="/doctors"
              className="text-primary text-[11.5px] font-semibold hover:underline"
            >
              Clinician directory →
            </Link>
          </div>
        )}
      </section>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Open cases"
          value={activeSchedules.length}
          unit="assigned"
          icon={<CalendarCheck size={18} weight="duotone" aria-hidden="true" />}
          support="Still to complete in your list"
        />
        <MetricCard
          label="In theatre"
          value={inTheatre}
          unit={inTheatre === 1 ? 'case' : 'cases'}
          tone="primary"
          icon={<Heartbeat size={18} weight="duotone" aria-hidden="true" />}
          support="Marked in progress now"
        />
        <MetricCard
          label="Priority"
          value={urgentCount}
          unit="urgent"
          tone="warning"
          icon={<Warning size={18} weight="duotone" aria-hidden="true" />}
          support="Urgent or emergency priority"
        />
        <MetricCard
          label="Completed"
          value={completedCount}
          unit="done"
          tone="success"
          icon={<CheckCircle size={18} weight="duotone" aria-hidden="true" />}
          support="Recorded as completed"
        />
      </div>

      {/* Focus: the next case, split panel with a spec list */}
      <section aria-labelledby="next-case-title" className="panel-flush">
        <div className="border-border flex items-center justify-between gap-3 border-b bg-surface-subtle px-4 py-2.5 sm:px-5">
          <p className="eyebrow">Next case</p>
          {nextSchedule ? (
            <p className="text-foreground-muted font-mono text-[10px] tracking-[0.14em] uppercase">
              {nextSchedule.scheduledDate.slice(0, 10) === localTodayKey()
                ? 'Today'
                : formatDate(nextSchedule.scheduledDate)}
            </p>
          ) : null}
        </div>

        {nextSchedule ? (
          <div className="grid bg-surface lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="border-border relative border-b p-5 sm:p-6 lg:border-r lg:border-b-0">
              <span
                className={`absolute top-0 bottom-0 left-0 w-1 ${railTone[nextSchedule.status]}`}
                aria-hidden="true"
              />

              <div className="flex flex-wrap items-center gap-2 pl-3">
                <SchedulePriorityBadge priority={nextSchedule.priority} />
                <ScheduleStatusBadge status={nextSchedule.status} />
                <ConfirmationStatusPill
                  status={nextSchedule.confirmation?.status ?? 'PENDING'}
                />
              </div>

              {!isTerminal(nextSchedule) ? (
                <div className="mt-3 pl-3">
                  <ScheduleConfirmationActions
                    compact
                    scheduleId={nextSchedule.id}
                    scheduleLabel={nextSchedule.procedure}
                    status={nextSchedule.confirmation?.status ?? 'PENDING'}
                    onUpdated={(status) =>
                      applyConfirmationStatus(nextSchedule.id, status)
                    }
                    onOptimisticChange={(status) =>
                      applyConfirmationStatus(nextSchedule.id, status)
                    }
                  />
                </div>
              ) : null}

              <h2
                id="next-case-title"
                className="text-foreground mt-3 pl-3 text-[clamp(1.35rem,2.4vw,1.9rem)] leading-tight font-semibold tracking-[-0.02em]"
              >
                {nextSchedule.procedure}
              </h2>

              <p className="text-foreground-muted mt-2 pl-3 text-sm">
                {nextSchedule.department.name}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3 pl-3">
                <Link
                  href={`/schedules/${nextSchedule.id}`}
                  className="bg-primary hover:bg-primary-hover inline-flex items-center gap-2 rounded-[var(--radius-control)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors"
                >
                  Open schedule
                  <span aria-hidden="true">→</span>
                </Link>

                <span className="text-foreground-muted font-mono text-[11px] tracking-[0.12em] uppercase">
                  Case record below
                </span>
              </div>
            </div>

            <dl className="bg-surface divide-y divide-border text-sm">
              {[
                {
                  term: 'Theatre time',
                  detail: `${formatTime(nextSchedule.startTime)} – ${formatTime(nextSchedule.endTime)}`,
                  meta: formatDate(nextSchedule.scheduledDate),
                },
                {
                  term: 'Patient',
                  detail: nextSchedule.patient.name,
                  meta: nextSchedule.patient.patientCode,
                },
                {
                  term: 'Operating theatre',
                  detail: nextSchedule.otRoom.name,
                  meta: nextSchedule.otRoom.code,
                },
              ].map((item) => (
                <div key={item.term} className="px-5 py-4">
                  <dt className="eyebrow">{item.term}</dt>
                  <dd className="text-foreground mt-1.5 font-medium">
                    {item.detail}
                  </dd>
                  <dd className="text-foreground-muted mt-0.5 font-mono text-[11px] tabular-nums">
                    {item.meta}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <div className="bg-surface p-5">
            <EmptyState
              title="No active procedures"
              description="You currently have no procedures awaiting completion."
            />
          </div>
        )}
      </section>

      {/* Run sheet */}
      <section aria-labelledby="run-sheet-title" className="panel-flush">
        <div className="border-border flex flex-wrap items-end justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
          <div>
            <p className="eyebrow">Assigned list</p>
            <h2
              id="run-sheet-title"
              className="text-foreground mt-1.5 text-base font-semibold tracking-tight"
            >
              My surgical schedule
            </h2>
          </div>

          <span className="text-foreground-muted font-mono text-[10px] tracking-[0.14em] uppercase">
            {schedules.length} records
          </span>
        </div>

        {schedules.length === 0 ? (
          <div className="bg-surface">
            <EmptyState
              title="No assigned procedures"
              description="Procedures assigned to you will appear here."
            />
          </div>
        ) : (
          <ul className="bg-border divide-y divide-border">
            {sortedSchedules.map((schedule) => {
              const terminal =
                schedule.status === 'COMPLETED' ||
                schedule.status === 'CANCELLED';
              const isToday =
                schedule.scheduledDate.slice(0, 10) === todayKey;

              return (
                <li key={schedule.id} className="bg-surface">
                  <div
                    className={`relative flex flex-col gap-3 py-4 pr-4 pl-5 sm:flex-row sm:items-center sm:gap-5 ${
                      terminal ? 'opacity-65' : ''
                    }`}
                  >
                    <span
                      className={`absolute top-0 bottom-0 left-0 w-[3px] ${railTone[schedule.status]}`}
                      aria-hidden="true"
                    />

                    <div className="shrink-0 sm:w-44">
                      <p className="text-foreground font-mono text-xs font-semibold tabular-nums">
                        {formatDate(schedule.scheduledDate)}
                        {isToday ? (
                          <span className="text-primary ml-2">TODAY</span>
                        ) : null}
                      </p>
                      <p className="text-foreground-muted mt-0.5 font-mono text-[11px] tabular-nums">
                        {formatTime(schedule.startTime)} –{' '}
                        {formatTime(schedule.endTime)}
                      </p>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-foreground font-semibold">
                        {schedule.procedure}
                      </p>

                      <p className="text-foreground-muted mt-1 text-sm">
                        {schedule.patient.name} ({schedule.patient.patientCode}){' '}
                        · {schedule.department.name} · {schedule.otRoom.name} (
                        {schedule.otRoom.code})
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <SchedulePriorityBadge priority={schedule.priority} />
                      <ScheduleStatusBadge status={schedule.status} />

                      {!terminal ? (
                        <>
                          <ConfirmationStatusPill
                            status={schedule.confirmation?.status ?? 'PENDING'}
                          />
                          <ScheduleConfirmationActions
                            compact
                            scheduleId={schedule.id}
                            scheduleLabel={schedule.procedure}
                            status={
                              schedule.confirmation?.status ?? 'PENDING'
                            }
                            onUpdated={(status) =>
                              applyConfirmationStatus(schedule.id, status)
                            }
                            onOptimisticChange={(status) =>
                              applyConfirmationStatus(schedule.id, status)
                            }
                          />
                        </>
                      ) : null}

                      <Link
                        href={`/schedules/${schedule.id}`}
                        aria-label={`View schedule for ${schedule.procedure}`}
                        className="text-primary hover:text-primary-hover focus-visible:outline-ring ml-1 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase underline-offset-4 hover:underline focus-visible:outline-2"
                      >
                        Open →
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {/* Online consultancy ------------------------------------------- */}
      <section className="panel overflow-hidden" aria-labelledby="consultancy-heading">
        <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <div>
            <h2
              id="consultancy-heading"
              className="text-foreground inline-flex items-center gap-1.5 text-[13px] font-semibold"
            >
              <VideoCamera size={15} aria-hidden="true" />
              Online consultancy
            </h2>
            <p className="text-ink-muted mt-0.5 text-[11.5px]">
              Patient requests for a remote consultation. Answer with a time
              and a video link, or decline.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="text-ink-subtle font-mono text-[10px] tracking-[0.12em] uppercase">
              {consultancies.filter((item) => item.status === 'REQUESTED').length}{' '}
              pending
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={consultAvailability === true}
              aria-label="Available for online consultations"
              disabled={consultAvailability === null || availabilitySaving}
              onClick={() => void toggleConsultAvailability()}
              className="inline-flex items-center gap-2 text-[11.5px] font-semibold disabled:opacity-60"
            >
              <span className="text-ink-secondary">
                {consultAvailability === null
                  ? 'Checking…'
                  : consultAvailability
                    ? 'Available'
                    : 'Paused'}
              </span>
              <span
                aria-hidden="true"
                className={`relative h-5 w-9 rounded-full transition-colors ${
                  consultAvailability ? 'bg-success' : 'bg-surface-muted'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                    consultAvailability ? 'translate-x-4' : ''
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {consultAvailability === false ? (
          <p className="border-border bg-surface-subtle text-ink-secondary border-b px-4 py-2.5 text-[11.5px] sm:px-5">
            You are paused. Patients cannot see you in the doctor list and new
            online consultation requests are rejected. Turn the switch on when
            you are free.
          </p>
        ) : null}

        {consultancies.length === 0 ? (
          <p className="text-foreground-muted px-4 py-5 text-[12px] sm:px-5">
            No online consultation requests yet.
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {consultancies.map((item) => {
              const draft = consultDraft[item.id] ?? {
                scheduledAt: item.scheduledAt
                  ? item.scheduledAt.slice(0, 16)
                  : '',
                meetingUrl: item.meetingUrl ?? '',
              };
              const busy = consultSavingId === item.id;
              const open =
                item.status === 'REQUESTED' || item.status === 'SCHEDULED';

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
                    <span className="bg-surface-muted text-ink-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase">
                      {item.status}
                    </span>
                  </div>

                  {item.symptoms ? (
                    <p className="text-ink-muted mt-1.5 text-[11.5px]">
                      Symptoms: {item.symptoms}
                    </p>
                  ) : null}
                  {item.preferredAt ? (
                    <p className="text-ink-muted mt-1 text-[11.5px]">
                      Preferred time:{' '}
                      {formatDate(item.preferredAt)}{' '}
                      {formatTime(item.preferredAt)}
                    </p>
                  ) : null}

                  {item.status === 'SCHEDULED' && item.scheduledAt ? (
                    <p className="text-primary mt-1.5 text-[11.5px] font-semibold">
                      Scheduled: {formatDate(item.scheduledAt)}{' '}
                      {formatTime(item.scheduledAt)}
                    </p>
                  ) : null}
                  {item.meetingUrl && open ? (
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
                    onClick={() =>
                      setConsultThreadId((current) =>
                        current === item.id ? null : item.id,
                      )
                    }
                    aria-expanded={consultThreadId === item.id}
                    className="text-primary mt-2 text-[11.5px] font-semibold hover:underline"
                  >
                    {consultThreadId === item.id
                      ? 'Hide discussion'
                      : 'Discussion'}
                  </button>
                  {consultThreadId === item.id ? (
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
                            Consultation time
                          </span>
                          <input
                            type="datetime-local"
                            value={draft.scheduledAt}
                            onChange={(event) =>
                              setConsultDraft((current) => ({
                                ...current,
                                [item.id]: {
                                  ...draft,
                                  scheduledAt: event.target.value,
                                },
                              }))
                            }
                            disabled={busy}
                            className="control text-ink h-9 w-full px-2.5 text-[12px] outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                            Meeting link (optional)
                          </span>
                          <input
                            type="url"
                            value={draft.meetingUrl}
                            onChange={(event) =>
                              setConsultDraft((current) => ({
                                ...current,
                                [item.id]: {
                                  ...draft,
                                  meetingUrl: event.target.value,
                                },
                              }))
                            }
                            placeholder="https://…"
                            disabled={busy}
                            className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy || !draft.scheduledAt}
                          onClick={() =>
                            void updateConsultancy(item.id, {
                              status: 'SCHEDULED',
                              scheduledAt: new Date(
                                draft.scheduledAt,
                              ).toISOString(),
                              meetingUrl: draft.meetingUrl.trim() || null,
                            })
                          }
                          className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-3 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-50"
                        >
                          {busy ? 'Saving…' : 'Schedule'}
                        </button>
                        {item.status === 'SCHEDULED' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void updateConsultancy(item.id, {
                                status: 'COMPLETED',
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

      {/* Notifications ------------------------------------------------ */}
      <section className="panel" aria-labelledby="notifications-heading">
        <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2
            id="notifications-heading"
            className="text-foreground inline-flex items-center gap-1.5 text-[13px] font-semibold"
          >
            <Bell size={15} aria-hidden="true" />
            Notifications
          </h2>
          {alerts.filter((a) => !a.isRead).length > 0 ? (
            <span className="bg-primary-soft text-primary rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums">
              {alerts.filter((a) => !a.isRead).length} unread
            </span>
          ) : (
            <span className="text-ink-subtle text-[10.5px]">Up to date</span>
          )}
        </div>

        <div className="p-2">
          {alertsLoading ? (
            <div className="space-y-2 p-2">
              <div className="bg-surface-muted h-10 animate-pulse rounded" />
              <div className="bg-surface-muted h-10 animate-pulse rounded" />
            </div>
          ) : alertsError ? (
            <div className="p-2">
              <p className="text-foreground-muted text-[12px]">{alertsError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="text-primary mt-2 text-[11.5px] font-semibold hover:underline"
              >
                Try again
              </button>
            </div>
          ) : alerts.length === 0 ? (
            <div className="px-2 py-4 text-center">
              <CheckCircle
                size={22}
                weight="duotone"
                className="text-success mx-auto"
                aria-hidden="true"
              />
              <p className="text-foreground mt-2 text-[12.5px] font-semibold">
                No notifications
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {alerts.slice(0, 6).map((alert) => {
                const severity = ALERT_SEVERITY[alert.severity];
                return (
                  <li
                    key={alert.id}
                    className={`relative rounded-[8px] px-2.5 py-2.5 ${
                      alert.isRead ? '' : 'bg-surface-subtle'
                    }`}
                  >
                    <span
                      className={`absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full ${severity.rail}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 pl-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-[12px] leading-snug ${
                            alert.isRead
                              ? 'text-ink-secondary'
                              : 'text-foreground font-semibold'
                          }`}
                        >
                          {showPreviews ? alert.title : 'New notification'}
                        </p>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${severity.chip}`}
                        >
                          {severity.label}
                        </span>
                      </div>
                      <p className="text-foreground-muted mt-0.5 text-[11.5px] leading-snug">
                        {showPreviews
                          ? alert.message
                          : 'Open Alerts to view this notification.'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-ink-subtle text-[10.5px]">
                          {timeAgo(alert.createdAt)}
                        </span>
                        {showPreviews && alert.schedule ? (
                          <Link
                            href={`/schedules/${alert.schedule.id}`}
                            className="text-primary text-[10.5px] font-semibold hover:underline"
                          >
                            {alert.schedule.procedure}
                          </Link>
                        ) : null}
                        {!alert.isRead ? (
                          <button
                            type="button"
                            onClick={() => void markAlertRead(alert.id)}
                            disabled={busyAlertId === alert.id}
                            aria-busy={busyAlertId === alert.id}
                            className="text-ink-secondary hover:text-foreground ml-auto text-[10.5px] font-semibold disabled:opacity-60"
                          >
                            {busyAlertId === alert.id ? 'Saving…' : 'Mark as read'}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {alertActionError ? (
            <p className="text-danger px-2 pt-1 text-[11px]">{alertActionError}</p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
