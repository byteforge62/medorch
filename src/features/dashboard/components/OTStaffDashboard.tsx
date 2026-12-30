'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { apiClient, ApiClientError } from '@/lib/api/client';
import { useToast } from '@/components/ui/ToastProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { ALERT_SEVERITY } from '@/lib/operational-status';
import { EQUIPMENT_STATUS } from '@/lib/operational-status';
import type { EquipmentStatusValue } from '@/lib/operational-status';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { Bell, CheckCircle } from '@phosphor-icons/react';
import { TheatreStatusCard } from '@/features/dashboard/components/cards';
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
import { EquipmentVisual } from '@/features/equipment/components/EquipmentVisual';
import type {
  SchedulePriority,
  ScheduleStatus,
} from '@/features/schedules/components/ScheduleStatusBadge';

type StaffRole = 'SURGEON' | 'NURSE' | 'ANESTHETIST' | 'TECHNICIAN' | 'OTHER';

type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

type OtAlert = {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  isRead: boolean;
  createdAt: string;
  schedule: { id: string; procedure: string } | null;
};

interface ScheduleEquipmentDetail {
  id: string;
  equipment: Array<{
    id: string;
    releasedAt: string | null;
    equipment: {
      id: string;
      name: string;
      category: string;
      serialNumber: string;
      status: EquipmentStatusValue;
    };
  }>;
}

interface TheatreEquipmentRow {
  assignmentId: string;
  scheduleId: string;
  procedure: string;
  roomCode: string;
  roomName: string;
  startTime: string;
  released: boolean;
  equipment: ScheduleEquipmentDetail['equipment'][number]['equipment'];
}

interface StaffAssignment {
  id: string;
  role: StaffRole;
  assignedAt: string;
  confirmation?: ConfirmationView | null;
  schedule: {
    id: string;
    procedure: string;
    scheduledDate: string;
    startTime: string;
    endTime: string;
    status: ScheduleStatus;
    priority: SchedulePriority;
    patient: { name: string; patientCode: string };
    department: { name: string };
    otRoom: { name: string; code: string };
  };
}


type TheatreState = 'live' | 'next' | 'committed' | 'free';

// A live theatre shares the violet of an OCCUPIED room, so the room reads the same
const THEATRE_STATE: Record<
  TheatreState,
  { label: string; dot: string; text: string; soft: string; rail: string }
> = {
  live: {
    label: 'In theatre',
    dot: 'bg-primary',
    text: 'text-primary',
    soft: 'bg-primary-soft',
    rail: 'bg-primary',
  },
  next: {
    label: 'Next up',
    dot: 'bg-warning',
    text: 'text-warning',
    soft: 'bg-warning-soft',
    rail: 'bg-warning',
  },
  committed: {
    label: 'Booked',
    dot: 'bg-border-strong',
    text: 'text-ink-muted',
    soft: 'bg-surface-muted',
    rail: 'bg-border-strong',
  },
  free: {
    label: 'Free today',
    dot: 'bg-border-strong',
    text: 'text-ink-muted',
    soft: 'bg-surface-muted',
    rail: 'bg-border-strong',
  },
};

// In-progress reads as warning, delay as danger, per the status contract
const ROW_TONE: Record<ScheduleStatus, string> = {
  IN_PROGRESS: 'bg-warning',
  DELAYED: 'bg-danger',
  CONFIRMED: 'bg-primary',
  SCHEDULED: 'bg-border-strong',
  COMPLETED: 'bg-success',
  CANCELLED: 'bg-border-strong',
};

function localTodayKey() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

function clock(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '--:--';

  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function shortDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '-- ---';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
  })
    .format(date)
    .toUpperCase();
}

function minutesOf(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.getHours() * 60 + date.getMinutes();
}

function roleLabel(role: string) {
  return role.charAt(0) + role.slice(1).toLowerCase();
}

// Axis spans earliest start to latest end of the visible day, padded an hour
function axisFor(assignments: StaffAssignment[]) {
  const starts = assignments
    .map((a) => minutesOf(a.schedule.startTime))
    .filter((v): v is number => v !== null);
  const ends = assignments
    .map((a) => minutesOf(a.schedule.endTime))
    .filter((v): v is number => v !== null);

  if (starts.length === 0 || ends.length === 0) {
    return { from: 8 * 60, to: 18 * 60 };
  }

  const from = Math.floor((Math.min(...starts) - 30) / 60) * 60;
  const to = Math.ceil((Math.max(...ends) + 30) / 60) * 60;

  return { from: Math.max(0, from), to: Math.min(24 * 60, to) };
}


export function OTStaffDashboard({ userName }: { userName: string }) {
  const toast = useToast();
  const { preferences } = usePreferences();
  const showPreviews = preferences.showAlertPreviews;
  const [assignments, setAssignments] = useState<StaffAssignment[]>([]);
  const [alerts, setAlerts] = useState<OtAlert[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState('');
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);
  const [alertActionError, setAlertActionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [equipmentRows, setEquipmentRows] = useState<TheatreEquipmentRow[]>([]);
  const [equipmentLoading, setEquipmentLoading] = useState(true);
  const [equipmentError, setEquipmentError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [clockMs, setClockMs] = useState(0);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  function applyConfirmationStatus(
    assignmentId: string,
    status: ConfirmationStatus,
  ) {
    setAssignments((current) =>
      current.map((item) =>
        item.id === assignmentId
          ? { ...item, confirmation: { ...item.confirmation, status } }
          : item,
      ),
    );
  }

  useEffect(() => {
    const update = () => setClockMs(Date.now());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAssignments() {
      try {
        const data = await apiClient.get<StaffAssignment[]>(
          '/api/me/staff-schedules',
        );

        if (!cancelled) {
          setAssignments(data ?? []);
          setError('');
        }
      } catch (caught: unknown) {
        if (!cancelled) {
          setError(
            caught instanceof ApiClientError
              ? caught.message
              : 'Unable to load your staff assignments.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const todayKey = localTodayKey();

  const isTerminal = (status: ScheduleStatus) =>
    status === 'COMPLETED' || status === 'CANCELLED';

  const today = useMemo(
    () =>
      assignments
        .filter((a) => a.schedule.scheduledDate.slice(0, 10) === todayKey)
        .sort(
          (a, b) =>
            Date.parse(a.schedule.startTime) - Date.parse(b.schedule.startTime),
        ),
    [assignments, todayKey],
  );

  const later = useMemo(
    () =>
      assignments
        .filter((a) => a.schedule.scheduledDate.slice(0, 10) !== todayKey)
        .sort(
          (a, b) =>
            Date.parse(a.schedule.startTime) - Date.parse(b.schedule.startTime),
        ),
    [assignments, todayKey],
  );

  // Another case this staff member already accepted in the same time slot
  const confirmedConflictsFor = (assignment: StaffAssignment) =>
    assignments.filter((other) => {
      if (other.id === assignment.id) return false;
      if (other.schedule.id === assignment.schedule.id) return false;
      if (other.schedule.status === 'CANCELLED' || other.schedule.status === 'COMPLETED') {
        return false;
      }
      const accepted =
        other.confirmation?.status === 'CONFIRMED' ||
        other.schedule.status === 'CONFIRMED' ||
        other.schedule.status === 'IN_PROGRESS';
      if (!accepted) return false;
      const start = Date.parse(assignment.schedule.startTime);
      const end = Date.parse(assignment.schedule.endTime);
      return (
        Date.parse(other.schedule.startTime) < end &&
        start < Date.parse(other.schedule.endTime)
      );
    });

  // Equipment is allocated per case, so each of today's cases is read separately
  useEffect(() => {
    const caseIds = [...new Set(today.map((item) => item.schedule.id))].slice(
      0,
      12,
    );

    if (caseIds.length === 0) {
      return;
    }

    let cancelled = false;

    void Promise.allSettled(
      caseIds.map((id) => apiClient.get<ScheduleEquipmentDetail>(`/api/schedules/${id}`)),
    ).then((results) => {
      if (cancelled) return;

      const rows: TheatreEquipmentRow[] = [];
      let failed = false;

      results.forEach((result, index) => {
        if (result.status !== 'fulfilled') {
          failed = true;
          return;
        }

        const assignment = today.find(
          (item) => item.schedule.id === caseIds[index],
        );

        if (!assignment) return;

        for (const allocated of result.value.equipment ?? []) {
          rows.push({
            assignmentId: allocated.id,
            scheduleId: assignment.schedule.id,
            procedure: assignment.schedule.procedure,
            roomCode: assignment.schedule.otRoom.code,
            roomName: assignment.schedule.otRoom.name,
            startTime: assignment.schedule.startTime,
            released: Boolean(allocated.releasedAt),
            equipment: allocated.equipment,
          });
        }
      });

      rows.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
      setEquipmentRows(rows);
      setEquipmentError(
        failed ? 'Some case equipment could not be loaded.' : '',
      );
      setEquipmentLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [today, reloadKey]);

  const theatres = useMemo(() => {
    const map = new Map<
      string,
      {
        code: string;
        name: string;
        items: StaffAssignment[];
        state: TheatreState;
        next?: StaffAssignment;
      }
    >();

    for (const assignment of assignments) {
      const key = assignment.schedule.otRoom.code;
      const entry = map.get(key) ?? {
        code: key,
        name: assignment.schedule.otRoom.name,
        items: [],
        state: 'free' as TheatreState,
      };

      entry.items.push(assignment);
      map.set(key, entry);
    }

    for (const entry of map.values()) {
      const todayItems = entry.items
        .filter((i) => i.schedule.scheduledDate.slice(0, 10) === todayKey)
        .sort(
          (a, b) =>
            Date.parse(a.schedule.startTime) - Date.parse(b.schedule.startTime),
        );

      const live = todayItems.find(
        (i) => i.schedule.status === 'IN_PROGRESS',
      );
      const upcoming = todayItems.find(
        (i) => !isTerminal(i.schedule.status) && i.schedule.status !== 'IN_PROGRESS',
      );

      if (live) {
        entry.state = 'live';
        entry.next = live;
      } else if (upcoming) {
        entry.state = upcoming.schedule.status === 'CONFIRMED' ? 'next' : 'committed';
        entry.next = upcoming;
      } else {
        entry.state = 'free';
        entry.next = todayItems[0];
      }
    }

    return [...map.values()].sort((a, b) => a.code.localeCompare(b.code));
  }, [assignments, todayKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadAlerts() {
      try {
        const data = await apiClient.get<OtAlert[]>('/api/alerts');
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

  function timeAgo(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime()) || !clockMs) return '';
    const minutes = Math.round((clockMs - date.getTime()) / 60_000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days} d ago`;
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(date);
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
    return <LoadingState message="Loading your staff dashboard…" />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  const liveCount = theatres.filter((t) => t.state === 'live').length;
  const openCount = assignments.filter(
    (a) => !isTerminal(a.schedule.status),
  ).length;
  const priorityCount = assignments.filter(
    (a) =>
      a.schedule.priority === 'URGENT' || a.schedule.priority === 'EMERGENCY',
  ).length;

  const axis = axisFor(today);
  const span = axis.to - axis.from;
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const nowVisible = nowMinutes > axis.from && nowMinutes < axis.to;
  const nowLeft = ((nowMinutes - axis.from) / span) * 100;

  const hourMarks: number[] = [];
  for (let m = axis.from; m <= axis.to; m += 60) hourMarks.push(m);
  const localNowLabel = clockMs
    ? clock(new Date(clockMs).toISOString())
    : '--:--';

  return (
    <main className="space-y-6">
      <header className="relative overflow-hidden rounded-[var(--radius-panel)] border border-teal/25 bg-teal-soft px-5 py-6 sm:px-7 sm:py-7">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full border-[18px] border-teal/10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -bottom-24 h-56 w-56 rounded-full border-[22px] border-teal/10"
        />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-teal-ink/70 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase">
              <span className="bg-teal h-1.5 w-1.5 rounded-full" aria-hidden="true" />
              Scrub station
            </p>
            <h1 className="font-display text-midnight mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em]">
              Theatre command
            </h1>
            <p className="text-ink-secondary mt-2 max-w-[58ch] text-[13px] leading-[1.6]">
              Your room state first, then the theatre day as one clock strip.
              Every figure comes from your own assignments.
            </p>
            <p className="text-ink-muted mt-3 text-[11px] font-medium">{userName}</p>
          </div>

          <div className="bg-sheet/80 relative shrink-0 rounded-[14px] border border-teal/20 px-4 py-3 shadow-xs backdrop-blur-sm">
            <p className="text-teal-ink/70 text-[10px] font-semibold tracking-[0.1em] uppercase">
              On the floor now
            </p>
            <p className="font-display text-midnight mt-1 flex items-baseline gap-2 text-[26px] leading-none font-extrabold tabular-nums">
              {liveCount}
              <span className="text-ink-muted font-sans text-[11px] font-medium">
                live {liveCount === 1 ? 'theatre' : 'theatres'}
              </span>
            </p>
            <p className="text-ink-muted mt-1 text-[10.5px] tabular-nums">
              {localNowLabel} local time
            </p>
          </div>
        </div>
      </header>

      <section
        aria-label="Shift summary"
        className="border-teal/20 bg-sheet shadow-xs overflow-hidden rounded-[14px] border"
      >
        <dl className="divide-rule-soft grid grid-cols-2 gap-px divide-y sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            {
              label: 'Live now',
              value: liveCount,
              note: liveCount === 1 ? 'theatre in progress' : 'theatres in progress',
              dot: 'bg-primary',
            },
            {
              label: 'Open cases',
              value: openCount,
              note: 'still on your list',
              dot: 'bg-teal',
            },
            {
              label: 'Priority',
              value: priorityCount,
              note: 'urgent or emergency',
              dot: 'bg-warning',
            },
            {
              label: 'Theatres',
              value: theatres.length,
              note: 'rooms with your cases',
              dot: 'bg-success',
            },
          ].map((item) => (
            <div key={item.label} className="bg-sheet px-4 py-3.5">
              <dt className="text-ink-muted flex items-center gap-1.5 text-[11px] font-medium">
                <span className={`${item.dot} h-1.5 w-1.5 rounded-full`} aria-hidden="true" />
                {item.label}
              </dt>
              <dd className="font-display text-midnight mt-1.5 flex items-baseline gap-1.5 text-[23px] leading-none font-extrabold tabular-nums">
                {item.value}
                <span className="text-ink-subtle font-sans text-[10.5px] font-medium">
                  {item.note}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Theatre board — the room is the unit of operations */}
      {theatres.length === 0 ? (
        <section className="panel">
          <EmptyState
            title="No theatres assigned"
            description="Theatres appear here once you hold an assignment in them."
          />
        </section>
      ) : (
        <section aria-labelledby="theatre-board" className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <h2
              id="theatre-board"
              className="section-title text-ink border-teal border-l-3 pl-3"
            >
              Theatre floor board
            </h2>
            <p className="text-ink-muted text-xs">
              Today, {shortDate(new Date().toISOString())}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {theatres.map((theatre) => {
              const state = THEATRE_STATE[theatre.state];
              const todayItems = theatre.items.filter(
                (i) => i.schedule.scheduledDate.slice(0, 10) === todayKey,
              );

              return (
                <TheatreStatusCard
                  key={theatre.code}
                  code={theatre.code}
                  name={theatre.name}
                  statusLabel={state.label}
                  tone={
                    theatre.state === 'live'
                      ? 'primary'
                      : theatre.state === 'next'
                        ? 'warning'
                        : 'neutral'
                  }
                  live={theatre.state === 'live'}
                  primaryLabel={
                    theatre.state === 'live'
                      ? 'In theatre'
                      : theatre.state === 'free'
                        ? 'Theatre day'
                        : 'Next case'
                  }
                  primaryLine={
                    theatre.next ? theatre.next.schedule.procedure : 'Nothing booked today'
                  }
                  secondaryLine={
                    theatre.next
                      ? `${clock(theatre.next.schedule.startTime)}–${clock(
                          theatre.next.schedule.endTime,
                        )} · ${roleLabel(theatre.next.role)}`
                      : undefined
                  }
                  descriptor={`${todayItems.length} case${
                    todayItems.length === 1 ? '' : 's'
                  } today`}
                  segments={todayItems.flatMap((assignment) => {
                    const start = minutesOf(assignment.schedule.startTime);
                    const end = minutesOf(assignment.schedule.endTime);
                    if (start === null || end === null) return [];

                    return [
                      {
                        id: assignment.id,
                        left: ((start - axis.from) / span) * 100,
                        width: Math.max(2, ((end - start) / span) * 100),
                        className: ROW_TONE[assignment.schedule.status],
                        label: `${assignment.schedule.procedure} ${clock(
                          assignment.schedule.startTime,
                        )}–${clock(assignment.schedule.endTime)}`,
                      },
                    ];
                  })}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Equipment on today's cases */}
      {today.length > 0 ? (
        <section
          aria-labelledby="theatre-equipment-title"
          className="panel-flush"
        >
          <div className="border-rule-soft flex flex-wrap items-end justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2
                id="theatre-equipment-title"
                className="section-title text-ink border-teal border-l-3 pl-3"
              >
                Equipment in your theatres
              </h2>
              <p className="text-ink-muted mt-1 text-[13px]">
                Units allocated to today&apos;s cases, with their current
                register status.
              </p>
            </div>
            <Link
              href="/equipment"
              className="text-primary text-[11.5px] font-semibold hover:underline"
            >
              Equipment register →
            </Link>
          </div>

          {equipmentLoading ? (
            <div className="space-y-2 px-5 py-4">
              <div className="bg-surface-muted h-9 animate-pulse rounded" />
              <div className="bg-surface-muted h-9 animate-pulse rounded" />
            </div>
          ) : equipmentRows.length === 0 ? (
            <div className="px-5 py-5">
              <p className="text-foreground-muted text-[12.5px]">
                No equipment is allocated to today&apos;s cases yet.
                {equipmentError ? ` ${equipmentError}` : ''}
              </p>
            </div>
          ) : (
            <>
              {equipmentError ? (
                <p className="text-warning px-5 pt-3 text-[11.5px]">
                  {equipmentError}
                </p>
              ) : null}
              <ul className="divide-rule-soft divide-y">
                {equipmentRows.map((row) => {
                  const meta = EQUIPMENT_STATUS[row.equipment.status];

                  return (
                    <li
                      key={row.assignmentId}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
                    >
                      <EquipmentVisual
                        name={row.equipment.name}
                        category={row.equipment.category}
                        variant="thumb"
                        className="border-rule h-12 w-16 shrink-0 rounded-[10px] border"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="text-ink flex items-center gap-1.5 truncate text-[13px] font-medium">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`}
                            aria-hidden="true"
                          />
                          {row.equipment.name}
                        </span>
                        <span className="text-ink-muted mt-0.5 block truncate text-[11.5px]">
                          {row.equipment.category} ·{' '}
                          {row.equipment.serialNumber} · {row.roomCode} ·{' '}
                          {row.procedure}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${meta.tone} ${meta.text}`}
                      >
                        {meta.label}
                      </span>
                      <Link
                        href={`/schedules/${row.scheduleId}`}
                        className="text-primary shrink-0 text-[11px] font-semibold hover:underline"
                      >
                        Case →
                      </Link>
                      {row.released ? (
                        <span className="text-ink-subtle shrink-0 text-[10.5px]">
                          Released
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      ) : null}

      {/* The day as one axis */}
      {today.length > 0 ? (
        <section aria-labelledby="timeline-title" className="panel overflow-hidden">
          <div className="border-rule-soft flex flex-wrap items-end justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2
                id="timeline-title"
                className="section-title text-ink border-teal border-l-3 pl-3"
              >
                Today&apos;s theatre clock
              </h2>
              <p className="text-ink-muted mt-1 text-[13px]">
                One lane per theatre; block width is the scheduled duration.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span className="text-ink-muted inline-flex items-center gap-1.5">
                <span className="bg-warning h-2 w-2 rounded-full" aria-hidden="true" />
                In progress
              </span>
              <span className="text-ink-muted inline-flex items-center gap-1.5">
                <span className="bg-primary h-2 w-2 rounded-full" aria-hidden="true" />
                Confirmed
              </span>
              <span className="text-ink-muted inline-flex items-center gap-1.5">
                <span className="bg-success h-2 w-2 rounded-full" aria-hidden="true" />
                Completed
              </span>
              <span className="text-ink-muted inline-flex items-center gap-1.5">
                <span className="bg-danger h-2 w-2 rounded-full" aria-hidden="true" />
                Delayed
              </span>
              <span className="text-ink-muted inline-flex items-center gap-1.5">
                <span className="bg-border-strong h-2 w-2 rounded-full" aria-hidden="true" />
                Scheduled
              </span>
            </div>
          </div>

          <div className="px-5 py-5">
            {/* Hour scale */}
            <div className="relative ml-[7.5rem] h-5">
              {hourMarks.map((mark) => {
                const left = ((mark - axis.from) / span) * 100;
                return (
                  <span
                    key={mark}
                    className="text-ink-subtle absolute -translate-x-1/2 font-mono text-[10px]"
                    style={{ left: `${left}%` }}
                  >
                    {String(Math.floor(mark / 60)).padStart(2, '0')}
                  </span>
                );
              })}
            </div>

            <div className="relative">
              {nowVisible ? (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 z-10 ml-[7.5rem] w-px bg-primary"
                  style={{ left: `calc(${nowLeft}% - 7.5rem)` }}
                  aria-hidden="true"
                />
              ) : null}

              {theatres.map((theatre) => (
                <div
                  key={theatre.code}
                  className="border-rule-soft flex items-center gap-3 border-t py-2"
                >
                  <div className="w-[7.5rem] shrink-0">
                    <p className="text-ink font-mono text-[11px] font-medium">
                      {theatre.code}
                    </p>
                    <p className="text-ink-subtle truncate text-[11px]">
                      {theatre.name}
                    </p>
                  </div>

                  <div className="relative h-12 min-w-0 flex-1">
                    {hourMarks.map((mark) => {
                      const left = ((mark - axis.from) / span) * 100;
                      return (
                        <span
                          key={mark}
                          className="bg-rule-soft absolute inset-y-0 w-px"
                          style={{ left: `${left}%` }}
                          aria-hidden="true"
                        />
                      );
                    })}

                    {theatre.items
                      .filter((i) => i.schedule.scheduledDate.slice(0, 10) === todayKey)
                      .map((assignment) => {
                        const start = minutesOf(assignment.schedule.startTime);
                        const end = minutesOf(assignment.schedule.endTime);

                        if (start === null || end === null) return null;

                        const left = ((start - axis.from) / span) * 100;
                        const width = Math.max(((end - start) / span) * 100, 8);

                        return (
                          <Link
                            key={assignment.id}
                            href={`/schedules/${assignment.schedule.id}`}
                            className="border-ice-border bg-sheet absolute top-0.5 bottom-0.5 overflow-hidden rounded-[10px] border px-1.5 py-1 shadow-xs transition-shadow hover:border-cobalt/30 hover:shadow-sm"
                            style={{ left: `${left}%`, width: `${width}%` }}
                            title={`${assignment.schedule.procedure} · ${clock(
                              assignment.schedule.startTime,
                            )}–${clock(assignment.schedule.endTime)}`}
                          >
                            <span
                              className={`absolute inset-y-0 left-0 w-[2px] ${
                                ROW_TONE[assignment.schedule.status]
                              }`}
                              aria-hidden="true"
                            />
                            <span className="text-ink block truncate pl-1 text-[11px] leading-tight font-medium">
                              {assignment.schedule.procedure}
                            </span>
                            <span className="text-ink-muted block truncate pl-1 font-mono text-[10px]">
                              {clock(assignment.schedule.startTime)}
                            </span>
                          </Link>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Run sheet — the assignment line a scrub nurse reads */}
      <section aria-labelledby="run-sheet-title" className="panel-flush">
        <div className="border-rule-soft flex items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2
              id="run-sheet-title"
              className="section-title text-ink border-teal border-l-3 pl-3"
            >
              Scrub run sheet
            </h2>
            <p className="text-ink-muted mt-1 text-[13px]">
              Your role on each case, newest first after today.
            </p>
          </div>
          <span className="text-ink-muted font-mono text-[11px]">
            {assignments.length} total
          </span>
        </div>

        {assignments.length === 0 ? (
          <EmptyState
            title="No assignments found"
            description="Procedures assigned to your staff account will appear here."
          />
        ) : (
          <ul className="divide-rule-soft divide-y">
            {[...today, ...later].map((assignment) => {
              const terminal = isTerminal(assignment.schedule.status);
              const conflicts = terminal
                ? []
                : confirmedConflictsFor(assignment);

              return (
                <li
                  key={assignment.id}
                  className="hover:bg-surface-subtle px-5 py-3.5 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <Link
                      href={`/schedules/${assignment.schedule.id}`}
                      className="flex min-w-0 flex-1 basis-64 items-center gap-x-4"
                    >
                      <span className="w-[6.5rem] shrink-0">
                        <span className="text-ink block font-mono text-[11px] font-medium">
                          {clock(assignment.schedule.startTime)}
                        </span>
                        <span className="text-ink-subtle block text-[10px]">
                          {shortDate(assignment.schedule.scheduledDate)}
                        </span>
                      </span>

                      <span
                        className={`min-w-0 flex-1 ${terminal ? 'opacity-60' : ''}`}
                      >
                        <span className="text-ink block truncate text-[14px] font-medium">
                          {assignment.schedule.procedure}
                        </span>
                        <span className="text-ink-muted mt-0.5 block truncate text-[12px]">
                          {assignment.schedule.patient.name} ·{' '}
                          {assignment.schedule.otRoom.code} ·{' '}
                          {roleLabel(assignment.role)}
                        </span>
                      </span>
                    </Link>

                    <span className="flex shrink-0 flex-wrap items-center gap-2">
                      <SchedulePriorityBadge
                        priority={assignment.schedule.priority}
                      />
                      <ScheduleStatusBadge status={assignment.schedule.status} />
                      {!terminal ? (
                        <>
                          <ConfirmationStatusPill
                            status={
                              assignment.confirmation?.status ?? 'PENDING'
                            }
                          />
                          <ScheduleConfirmationActions
                            compact
                            scheduleId={assignment.schedule.id}
                            scheduleLabel={assignment.schedule.procedure}
                            status={
                              assignment.confirmation?.status ?? 'PENDING'
                            }
                            confirmDisabled={conflicts.length > 0}
                            conflictNote={
                              conflicts.length > 0
                                ? `This case overlaps your confirmed schedule ${conflicts
                                    .map(
                                      (conflict) =>
                                        `"${conflict.schedule.procedure}" (${clock(
                                          conflict.schedule.startTime,
                                        )}–${clock(conflict.schedule.endTime)})`,
                                    )
                                    .join(', ')}. You cannot confirm overlapping cases. Mark this case unavailable or ask the admin team to reschedule it.`
                                : undefined
                            }
                            onUpdated={(status) =>
                              applyConfirmationStatus(assignment.id, status)
                            }
                            onOptimisticChange={(status) =>
                              applyConfirmationStatus(assignment.id, status)
                            }
                          />
                        </>
                      ) : null}
                    </span>
                  </div>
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
