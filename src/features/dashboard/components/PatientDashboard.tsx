'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  ArrowRight,
  Bell,
  CalendarBlank,
  CalendarX,
  CheckCircle,
  ClockCounterClockwise,
  MapPin,
  Pill,
  Plus,
  UserCircle,
  VideoCamera,
  XCircle,
} from '@phosphor-icons/react';

import { ScheduleStatusBadge } from '@/features/schedules/components/ScheduleStatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { ALERT_SEVERITY } from '@/lib/operational-status';


type PortalScheduleStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DELAYED';

type PortalPriority = 'ELECTIVE' | 'URGENT' | 'EMERGENCY';

type Appointment = {
  id: string;
  procedure: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: PortalScheduleStatus;
  priority: PortalPriority;
  department: { name: string } | null;
  otRoom: { name: string; code: string } | null;
};

type PatientPortal = {
  id: string;
  patientCode: string;
  name: string;
  schedules: Appointment[];
  currentTime?: string;
};

type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

type PatientAlert = {
  id: string;
  scheduleId: string | null;
  type: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  isRead: boolean;
  createdAt: string;
  schedule: {
    id: string;
    procedure: string;
    scheduledDate: string;
    status: PortalScheduleStatus;
  } | null;
};

type InstructionPhase = 'BEFORE' | 'AFTER';

type PatientInstruction = {
  id: string;
  scheduleId: string;
  phase: InstructionPhase;
  doItems: string[];
  dontItems: string[];
  note: string | null;
  updatedAt: string;
  author: { id: string; name: string };
  schedule: {
    id: string;
    procedure: string;
    scheduledDate: string;
    startTime: string;
    status: PortalScheduleStatus;
  };
};

type PrescriptionItem = {
  id: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
};

type Prescription = {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  advice: string | null;
  issuedAt: string;
  doctor: { id: string; name: string };
  schedule: { id: string; procedure: string } | null;
  items: PrescriptionItem[];
};

type ConsultancyStatus =
  | 'REQUESTED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DECLINED';

type OnlineConsultancy = {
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
  doctor: {
    id: string;
    name: string;
    doctorProfile: {
      specialization: string | null;
      department?: { name: string } | null;
    } | null;
  };
};

type PortalDoctor = {
  userId: string;
  name: string;
  specialization: string | null;
  department: string | null;
};

const CONSULTANCY_STATUS_LABEL: Record<ConsultancyStatus, string> = {
  REQUESTED: 'Requested',
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  DECLINED: 'Declined',
};

const PRIORITY_LABEL: Record<PortalPriority, string> = {
  ELECTIVE: 'Elective',
  URGENT: 'Urgent',
  EMERGENCY: 'Emergency',
};

function parseWhen(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions) {
  const date = parseWhen(value);
  if (!date) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', options).format(date);
}

function formatTime(value: string) {
  return formatDate(value, { hour: '2-digit', minute: '2-digit' });
}

function formatTimeRange(start: string, end: string) {
  return `${formatTime(start)}–${formatTime(end)}`;
}

function dayParts(value: string) {
  const date = parseWhen(value);
  if (!date) return { weekday: '—', day: '--', month: '---' };
  return {
    weekday: new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
      .format(date)
      .toUpperCase(),
    day: new Intl.DateTimeFormat('en-GB', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(date),
  };
}

function countdown(target: string, from: number) {
  const when = parseWhen(target);
  if (!when) return null;

  const diff = when.getTime() - from;
  const minutes = Math.round(Math.abs(diff) / 60_000);

  if (minutes < 60) {
    return diff >= 0 ? `in ${minutes} min` : `${minutes} min ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return diff >= 0 ? `in ${hours} h` : `${hours} h ago`;
  }

  const days = Math.round(hours / 24);
  return diff >= 0 ? `in ${days} d` : `${days} d ago`;
}

function timeAgo(value: string, now: number) {
  const then = parseWhen(value);
  if (!then) return '';

  const minutes = Math.round((now - then.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;

  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;

  return formatDate(value, { day: '2-digit', month: 'short' });
}

function AppointmentRow({ appointment }: { appointment: Appointment }) {
  const parts = dayParts(appointment.startTime);

  return (
    <Link
      href={`/patients/appointments/${appointment.id}`}
      className="hover:border-cobalt/25 hover:bg-cobalt-soft/20 group flex items-center gap-4 rounded-[var(--radius-md)] border border-transparent px-3 py-3 transition-colors"
    >
      <span className="bg-surface-muted flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[9px]">
        <span className="text-ink-subtle text-[10.5px] leading-none font-semibold tracking-[0.08em]">
          {parts.month}
        </span>
        <span className="text-foreground mt-0.5 text-[15px] leading-none font-semibold tabular-nums">
          {parts.day}
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="text-foreground block truncate text-[13.5px] font-semibold">
          {appointment.procedure}
        </span>
        <span className="text-foreground-muted mt-0.5 block truncate text-[11.5px]">
          {parts.weekday} · {formatTimeRange(appointment.startTime, appointment.endTime)}
          {appointment.department ? ` · ${appointment.department.name}` : ''}
          {appointment.otRoom ? ` · ${appointment.otRoom.name}` : ''}
        </span>
      </span>

      <span className="hidden shrink-0 items-center gap-2 sm:flex">
        {appointment.priority === 'EMERGENCY' ? (
          <span className="text-danger text-[10px] font-semibold tracking-[0.06em]">
            {PRIORITY_LABEL.EMERGENCY.toUpperCase()}
          </span>
        ) : null}
        <ScheduleStatusBadge status={appointment.status} />
      </span>

      <ArrowRight
        size={14}
        className="text-ink-subtle group-hover:text-primary shrink-0 transition-colors"
        aria-hidden="true"
      />
    </Link>
  );
}

export function PatientDashboard({ userName }: { userName?: string }) {
  const toast = useToast();
  const { preferences } = usePreferences();
  const showPreviews = preferences.showAlertPreviews;
  const { data: session } = useSession();
  const [patient, setPatient] = useState<PatientPortal | null>(null);
  const [alerts, setAlerts] = useState<PatientAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);
  const [alertActionError, setAlertActionError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [reloadKey, setReloadKey] = useState(0);
  const [instructions, setInstructions] = useState<PatientInstruction[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [consultancies, setConsultancies] = useState<OnlineConsultancy[]>([]);
  const [portalDoctors, setPortalDoctors] = useState<PortalDoctor[]>([]);
  const [careLoading, setCareLoading] = useState(true);
  const [consultFormOpen, setConsultFormOpen] = useState(false);
  const [consultCategory, setConsultCategory] = useState('');
  const [consultDoctorId, setConsultDoctorId] = useState('');
  const [consultReason, setConsultReason] = useState('');
  const [consultSymptoms, setConsultSymptoms] = useState('');
  const [consultPreferredAt, setConsultPreferredAt] = useState('');
  const [consultSaving, setConsultSaving] = useState(false);
  const [consultError, setConsultError] = useState('');
  const [busyConsultId, setBusyConsultId] = useState<string | null>(null);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await apiClient.get<PatientPortal>('/api/me/appointments');
      setPatient(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load your appointments.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsLoading(true);
    setAlertsError(null);

    try {
      const data = await apiClient.get<PatientAlert[]>('/api/alerts');
      setAlerts(Array.isArray(data) ? data : []);
    } catch (err) {
      setAlertsError(
        err instanceof Error ? err.message : 'Failed to load your notifications.',
      );
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  // Feed and appointments load independently; one failure must not blank the other
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiClient.get<PatientPortal>('/api/me/appointments');
        if (!cancelled) {
          setPatient(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load your appointments.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      try {
        const data = await apiClient.get<PatientAlert[]>('/api/alerts');
        if (!cancelled) {
          setAlerts(Array.isArray(data) ? data : []);
          setAlertsError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setAlertsError(
            err instanceof Error
              ? err.message
              : 'Failed to load your notifications.',
          );
        }
      } finally {
        if (!cancelled) setAlertsLoading(false);
      }

      // Care details load together; one failure keeps the others visible.
      try {
        const [instructionData, prescriptionData, consultancyData, doctorData] =
          await Promise.all([
            apiClient.get<PatientInstruction[]>('/api/me/instructions'),
            apiClient.get<Prescription[]>('/api/me/prescriptions'),
            apiClient.get<OnlineConsultancy[]>('/api/me/consultancies'),
            apiClient.get<PortalDoctor[]>('/api/me/doctors'),
          ]);

        if (!cancelled) {
          setInstructions(Array.isArray(instructionData) ? instructionData : []);
          setPrescriptions(Array.isArray(prescriptionData) ? prescriptionData : []);
          setConsultancies(Array.isArray(consultancyData) ? consultancyData : []);
          setPortalDoctors(Array.isArray(doctorData) ? doctorData : []);
        }
      } catch {
        // Keep the last good care details on screen
      } finally {
        if (!cancelled) setCareLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  async function requestConsultancy() {
    const reason = consultReason.trim();
    if (!consultCategory || !consultDoctorId || reason.length < 3) {
      setConsultError(
        'Choose a specialist category, a doctor and the reason for the visit.',
      );
      return;
    }

    setConsultSaving(true);
    setConsultError('');

    try {
      const created = await apiClient.post<OnlineConsultancy>(
        '/api/me/consultancies',
        {
          doctorId: consultDoctorId,
          reason,
          symptoms: consultSymptoms.trim() || null,
          preferredAt: consultPreferredAt
            ? new Date(consultPreferredAt).toISOString()
            : null,
        },
      );
      setConsultancies((current) => [created, ...current]);
      setConsultReason('');
      setConsultSymptoms('');
      setConsultPreferredAt('');
      setConsultDoctorId('');
      setConsultCategory('');
      setConsultFormOpen(false);
      toast.success('Online consultation requested.');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not send the online consultation request.';
      setConsultError(message);
      toast.error(message);
    } finally {
      setConsultSaving(false);
    }
  }

  async function cancelConsultancy(id: string) {
    setBusyConsultId(id);
    setConsultError('');

    try {
      const cancelled = await apiClient.patch<OnlineConsultancy>(
        `/api/consultancies/${id}`,
        { status: 'CANCELLED' },
      );
      setConsultancies((current) =>
        current.map((item) => (item.id === id ? cancelled : item)),
      );
      toast.success('Online consultation cancelled.');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not cancel the online consultation.';
      setConsultError(message);
      toast.error(message);
    } finally {
      setBusyConsultId(null);
    }
  }

  async function markAlertRead(id: string) {
    setBusyAlertId(id);
    setAlertActionError(null);

    try {
      await apiClient.patch<unknown>(`/api/alerts/${id}/read`);
      setAlerts((current) =>
        current.map((alert) =>
          alert.id === id ? { ...alert, isRead: true } : alert,
        ),
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not update the notification.';
      setAlertActionError(msg);
      toast.error(msg);
    } finally {
      setBusyAlertId(null);
    }
  }

  const schedules = patient?.schedules ?? [];
  const upcoming = schedules
    .filter(
      (schedule) =>
        schedule.status !== 'CANCELLED' &&
        schedule.status !== 'COMPLETED' &&
        (parseWhen(schedule.endTime)?.getTime() ?? 0) >= now,
    )
    .sort(
      (a, b) =>
        (parseWhen(a.startTime)?.getTime() ?? 0) -
        (parseWhen(b.startTime)?.getTime() ?? 0),
    );
  const nextAppointment = upcoming[0] ?? null;
  const laterUpcoming = upcoming.slice(1);
  const recent = schedules
    .filter(
      (schedule) =>
        schedule.status === 'COMPLETED' ||
        (schedule.status !== 'CANCELLED' &&
          (parseWhen(schedule.endTime)?.getTime() ?? 0) < now),
    )
    .sort(
      (a, b) =>
        (parseWhen(b.endTime)?.getTime() ?? 0) -
        (parseWhen(a.endTime)?.getTime() ?? 0),
    )
    .slice(0, 6);

  const unreadCount = alerts.filter((alert) => !alert.isRead).length;
  const nextCountdown = nextAppointment
    ? countdown(nextAppointment.startTime, now)
    : null;
  const nextParts = nextAppointment ? dayParts(nextAppointment.startTime) : null;
  const nextInstructions = nextAppointment
    ? instructions.filter((item) => item.scheduleId === nextAppointment.id)
    : [];
  const beforeInstruction =
    nextInstructions.find((item) => item.phase === 'BEFORE') ?? null;
  const afterInstruction =
    nextInstructions.find((item) => item.phase === 'AFTER') ?? null;
  const activePrescriptions = prescriptions.filter(
    (item) => item.status === 'ACTIVE',
  );
  // Group doctors by specialist category (their department), so the patient
  // first picks the problem area and then sees only the doctors in it.
  const doctorsByCategory = new Map<string, PortalDoctor[]>();
  for (const doctor of portalDoctors) {
    const category =
      doctor.department || doctor.specialization || 'General medicine';
    const list = doctorsByCategory.get(category) ?? [];
    list.push(doctor);
    doctorsByCategory.set(category, list);
  }
  const doctorCategories = [...doctorsByCategory.keys()].sort((a, b) =>
    a.localeCompare(b),
  );
  const doctorsInCategory = consultCategory
    ? (doctorsByCategory.get(consultCategory) ?? [])
    : [];
  const displayName =
    patient?.name || userName || session?.user?.name || 'Patient';
  const email = session?.user?.email ?? null;
  const accountActive = session?.user?.status === 'ACTIVE';

  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative mb-6 overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
              Patient portal
            </p>
            <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
              Good day, {displayName}
            </h1>
            <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
              Your scheduled procedures, theatre details and messages from your
              care team.
            </p>
          </div>
          <Link
            href="/patients/appointments"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-[12px] font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <CalendarBlank size={15} aria-hidden="true" />
            All my appointments
          </Link>
        </div>
      </header>

      {/* Next appointment ------------------------------------------------ */}
      <section className="mt-6" aria-label="Next appointment">
        {loading ? (
          <div className="panel animate-pulse p-6">
            <div className="bg-surface-muted h-3 w-28 rounded" />
            <div className="bg-surface-muted mt-4 h-6 w-64 max-w-full rounded" />
            <div className="bg-surface-muted mt-3 h-3 w-40 rounded" />
          </div>
        ) : error ? (
          <div className="panel p-6">
            <p className="text-danger text-[13px] font-semibold">
              We could not load your appointments.
            </p>
            <p className="text-foreground-muted mt-1 text-[12.5px]">{error}</p>
            <button
              type="button"
              onClick={() => void loadAppointments()}
              className="border-ice-border bg-sheet text-ink-secondary hover:border-cobalt/35 hover:text-cobalt mt-4 inline-flex items-center rounded-full border px-4 py-2 text-[12px] font-semibold shadow-xs transition-colors"
            >
              Try again
            </button>
          </div>
        ) : nextAppointment && nextParts ? (
          <div className="panel overflow-hidden">
            <div className="grid gap-5 p-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
              <div className="bg-primary-soft text-primary flex h-[68px] w-[68px] flex-col items-center justify-center rounded-[14px]">
                <span className="text-[10px] leading-none font-semibold tracking-[0.08em]">
                  {nextParts.month}
                </span>
                <span className="mt-1 text-[24px] leading-none font-semibold tabular-nums">
                  {nextParts.day}
                </span>
                <span className="mt-1 text-[9px] leading-none font-semibold tracking-[0.06em]">
                  {nextParts.weekday}
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.1em] uppercase">
                  Next appointment
                </p>
                <h2 className="text-foreground mt-1 truncate text-[19px] font-semibold">
                  {nextAppointment.procedure}
                </h2>
                <p className="text-foreground-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
                  <span className="tabular-nums">
                    {formatTimeRange(
                      nextAppointment.startTime,
                      nextAppointment.endTime,
                    )}
                  </span>
                  {nextAppointment.department ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{nextAppointment.department.name}</span>
                    </>
                  ) : null}
                  {nextAppointment.otRoom ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} aria-hidden="true" />
                        {nextAppointment.otRoom.name}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <ScheduleStatusBadge status={nextAppointment.status} />
                {nextCountdown ? (
                  <span className="text-primary inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums">
                    <ClockCounterClockwise size={13} aria-hidden="true" />
                    {nextCountdown}
                  </span>
                ) : null}
                <Link
                  href={`/patients/appointments/${nextAppointment.id}`}
                  className="text-primary inline-flex items-center gap-1 text-[12px] font-semibold hover:underline"
                >
                  View details
                  <ArrowRight size={12} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<CalendarX size={24} weight="duotone" aria-hidden="true" />}
            title="No upcoming appointments"
            description="When your care team schedules a procedure, its date, theatre and status will appear here."
            action={
              <Link
                href="/patients/appointments"
                className="text-primary text-[12px] font-semibold hover:underline"
              >
                View appointment history
              </Link>
            }
          />
        )}
      </section>

      {/* Visit instructions from the doctor ----------------------------- */}
      {nextAppointment && (beforeInstruction || afterInstruction) ? (
        <section aria-labelledby="visit-instructions-heading">
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="visit-instructions-heading"
              className="text-foreground text-[13px] font-semibold"
            >
              Notes for {nextAppointment.procedure}
            </h2>
            <span className="text-ink-subtle text-[11px]">
              From your doctor
            </span>
          </div>

          <div className="mt-2.5 grid gap-4 md:grid-cols-2">
            {([beforeInstruction, afterInstruction] as const).map(
              (instruction) =>
                instruction ? (
                  <article
                    key={instruction.id}
                    className="panel overflow-hidden"
                  >
                    <div className="border-border bg-surface-subtle flex items-center justify-between gap-2 border-b px-4 py-3">
                      <h3 className="text-foreground text-[12.5px] font-semibold">
                        {instruction.phase === 'BEFORE'
                          ? 'Before your visit'
                          : 'After your visit'}
                      </h3>
                      <span className="text-ink-subtle text-[10.5px]">
                        {instruction.author.name}
                      </span>
                    </div>
                    <div className="space-y-3 px-4 py-3.5">
                      {instruction.doItems.length > 0 ? (
                        <div>
                          <p className="text-success text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                            Do
                          </p>
                          <ul className="mt-1.5 space-y-1.5">
                            {instruction.doItems.map((line, index) => (
                              <li
                                key={`${instruction.id}-do-${index}`}
                                className="text-ink-secondary flex items-start gap-2 text-[12.5px] leading-snug"
                              >
                                <CheckCircle
                                  size={14}
                                  className="text-success mt-0.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {instruction.dontItems.length > 0 ? (
                        <div>
                          <p className="text-danger text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                            Do not
                          </p>
                          <ul className="mt-1.5 space-y-1.5">
                            {instruction.dontItems.map((line, index) => (
                              <li
                                key={`${instruction.id}-dont-${index}`}
                                className="text-ink-secondary flex items-start gap-2 text-[12.5px] leading-snug"
                              >
                                <XCircle
                                  size={14}
                                  className="text-danger mt-0.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {instruction.note ? (
                        <p className="text-ink-secondary border-rule-soft border-t pt-2.5 text-[12px] leading-relaxed whitespace-pre-wrap">
                          {instruction.note}
                        </p>
                      ) : null}
                    </div>
                  </article>
                ) : null,
            )}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Appointments ------------------------------------------------- */}
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="later-appointments-heading">
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="later-appointments-heading"
                className="text-foreground text-[13px] font-semibold"
              >
                Also coming up
              </h2>
              <span className="text-ink-subtle text-[11px] tabular-nums">
                {laterUpcoming.length}
              </span>
            </div>

            <div className="panel mt-2.5 overflow-hidden p-1.5">
              {loading ? (
                <div className="space-y-2 p-3">
                  <div className="bg-surface-muted h-11 animate-pulse rounded" />
                  <div className="bg-surface-muted h-11 animate-pulse rounded" />
                </div>
              ) : laterUpcoming.length === 0 ? (
                <p className="text-foreground-muted px-3 py-5 text-center text-[12.5px]">
                  No other upcoming appointments are scheduled.
                </p>
              ) : (
                <ul className="divide-border divide-y">
                  {laterUpcoming.map((appointment) => (
                    <li key={appointment.id}>
                      <AppointmentRow appointment={appointment} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section aria-labelledby="online-consultancy-heading">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="online-consultancy-heading"
                  className="text-foreground text-[13px] font-semibold"
                >
                  Online consultation
                </h2>
                <p className="text-ink-muted mt-0.5 text-[11.5px]">
                  Talk to a doctor from home when a visit to the hospital is not
                  needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConsultFormOpen((open) => !open)}
                className="text-primary inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold hover:underline"
              >
                {consultFormOpen ? 'Close' : 'Request'}
                {consultFormOpen ? null : (
                  <Plus size={12} aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="panel mt-2.5 overflow-hidden">
              {consultFormOpen ? (
                <form
                  className="space-y-3 border-b border-border px-4 py-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void requestConsultancy();
                  }}
                >
                  <label className="block">
                    <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                      1. What do you need help with?
                    </span>
                    <select
                      value={consultCategory}
                      onChange={(event) => {
                        setConsultCategory(event.target.value);
                        setConsultDoctorId('');
                      }}
                      disabled={consultSaving}
                      className="control text-ink h-10 w-full px-3 text-[12.5px] outline-none"
                      required
                    >
                      <option value="">Choose a specialist category</option>
                      {doctorCategories.map((category) => (
                        <option key={category} value={category}>
                          {category} ({doctorsByCategory.get(category)?.length ?? 0})
                        </option>
                      ))}
                    </select>
                    <span className="text-ink-muted mt-1 block text-[11px]">
                      {!careLoading && portalDoctors.length === 0
                        ? 'No doctor is accepting online consultations right now. Please try again later.'
                        : 'For example, choose Orthopaedics for bone or joint problems.'}
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                      2. Choose a doctor
                    </span>
                    <select
                      value={consultDoctorId}
                      onChange={(event) =>
                        setConsultDoctorId(event.target.value)
                      }
                      disabled={consultSaving || !consultCategory}
                      className="control text-ink h-10 w-full px-3 text-[12.5px] outline-none disabled:opacity-60"
                      required
                    >
                      <option value="">
                        {consultCategory
                          ? 'Select a doctor'
                          : 'Choose a category first'}
                      </option>
                      {doctorsInCategory.map((doctor) => (
                        <option key={doctor.userId} value={doctor.userId}>
                          {doctor.name}
                          {doctor.specialization
                            ? ` · ${doctor.specialization}`
                            : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                      3. Reason for the consultation
                    </span>
                    <textarea
                      value={consultReason}
                      onChange={(event) => setConsultReason(event.target.value)}
                      rows={2}
                      maxLength={1000}
                      disabled={consultSaving}
                      placeholder="What do you need help with?"
                      className="control text-ink placeholder:text-ink-subtle h-auto min-h-16 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                      Symptoms (optional)
                    </span>
                    <textarea
                      value={consultSymptoms}
                      onChange={(event) =>
                        setConsultSymptoms(event.target.value)
                      }
                      rows={2}
                      maxLength={2000}
                      disabled={consultSaving}
                      placeholder="Describe how you feel."
                      className="control text-ink placeholder:text-ink-subtle h-auto min-h-16 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                      Preferred time (optional)
                    </span>
                    <input
                      type="datetime-local"
                      value={consultPreferredAt}
                      onChange={(event) =>
                        setConsultPreferredAt(event.target.value)
                      }
                      disabled={consultSaving}
                      className="control text-ink h-10 w-full px-3 text-[12px] outline-none"
                    />
                  </label>
                  {consultError ? (
                    <p role="alert" className="text-danger text-[11.5px]">
                      {consultError}
                    </p>
                  ) : null}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={consultSaving}
                      className="bg-primary hover:bg-primary-hover inline-flex items-center rounded-[var(--radius-control)] px-4 py-2 text-[12px] font-semibold text-white shadow-sm transition-colors disabled:opacity-60"
                    >
                      {consultSaving ? 'Sending…' : 'Send request'}
                    </button>
                  </div>
                </form>
              ) : null}

              {careLoading ? (
                <div className="space-y-2 p-3">
                  <div className="bg-surface-muted h-11 animate-pulse rounded" />
                </div>
              ) : consultancies.length === 0 ? (
                <p className="text-foreground-muted px-3 py-5 text-center text-[12.5px]">
                  No online consultations yet. Request one when you do not need
                  to visit the hospital.
                </p>
              ) : (
                <ul className="divide-border divide-y">
                  {consultancies.map((item) => {
                    const open =
                      item.status === 'REQUESTED' ||
                      item.status === 'SCHEDULED';
                    const doctorLabel =
                      item.doctor.doctorProfile?.specialization ??
                      item.doctor.doctorProfile?.department?.name ??
                      null;
                    return (
                      <li key={item.id} className="px-4 py-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-foreground text-[12.5px] font-semibold">
                              {item.doctor.name}
                              {doctorLabel ? ` · ${doctorLabel}` : ''}
                            </p>
                            <p className="text-foreground-muted mt-0.5 text-[11.5px] leading-snug">
                              {item.reason}
                            </p>
                          </div>
                          <span className="bg-surface-muted text-ink-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                            {CONSULTANCY_STATUS_LABEL[item.status]}
                          </span>
                        </div>
                        {item.symptoms ? (
                          <p className="text-ink-muted mt-1.5 text-[11.5px]">
                            Symptoms: {item.symptoms}
                          </p>
                        ) : null}
                        {item.status === 'SCHEDULED' && item.scheduledAt ? (
                          <p className="text-primary mt-1.5 text-[11.5px] font-semibold">
                            Scheduled for{' '}
                            {formatDate(item.scheduledAt, {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                        ) : null}
                        {item.meetingUrl && open ? (
                          <a
                            href={item.meetingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline"
                          >
                            <VideoCamera size={13} aria-hidden="true" />
                            Join video consultation
                          </a>
                        ) : null}
                        {item.doctorResponse ? (
                          <p className="text-ink-secondary mt-1.5 text-[11.5px]">
                            Doctor: {item.doctorResponse}
                          </p>
                        ) : null}
                        {item.advice ? (
                          <p className="text-ink-secondary mt-1.5 text-[11.5px]">
                            Advice: {item.advice}
                          </p>
                        ) : null}
                        {open ? (
                          <button
                            type="button"
                            disabled={busyConsultId === item.id}
                            onClick={() => void cancelConsultancy(item.id)}
                            className="text-danger mt-2 text-[11px] font-semibold disabled:opacity-60"
                          >
                            {busyConsultId === item.id
                              ? 'Cancelling…'
                              : 'Cancel request'}
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section aria-labelledby="past-appointments-heading">
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="past-appointments-heading"
                className="text-foreground text-[13px] font-semibold"
              >
                Past appointments
              </h2>
              <Link
                href="/patients/appointments"
                className="text-primary text-[11px] font-semibold hover:underline"
              >
                See all
              </Link>
            </div>

            <div className="panel mt-2.5 overflow-hidden p-1.5">
              {loading ? (
                <div className="space-y-2 p-3">
                  <div className="bg-surface-muted h-11 animate-pulse rounded" />
                </div>
              ) : recent.length === 0 ? (
                <p className="text-foreground-muted px-3 py-5 text-center text-[12.5px]">
                  No past appointments are recorded for your account yet.
                </p>
              ) : (
                <ul className="divide-border divide-y">
                  {recent.map((appointment) => (
                    <li key={appointment.id}>
                      <AppointmentRow appointment={appointment} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* Side column --------------------------------------------------- */}
        <div className="min-w-0 space-y-6">
          {/* Prescriptions ------------------------------------------------ */}
          <section className="panel" aria-labelledby="prescriptions-heading">
            <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3">
              <h2
                id="prescriptions-heading"
                className="text-foreground inline-flex items-center gap-1.5 text-[13px] font-semibold"
              >
                <Pill size={15} aria-hidden="true" />
                Your prescriptions
              </h2>
              <span className="text-ink-subtle text-[10.5px]">
                {activePrescriptions.length} active
              </span>
            </div>

            <div className="p-2">
              {careLoading ? (
                <div className="space-y-2 p-2">
                  <div className="bg-surface-muted h-10 animate-pulse rounded" />
                </div>
              ) : prescriptions.length === 0 ? (
                <p className="text-foreground-muted px-2 py-4 text-center text-[12px]">
                  No prescriptions are on your record yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {prescriptions.slice(0, 4).map((prescription) => (
                    <li
                      key={prescription.id}
                      className="border-rule-soft bg-surface-subtle rounded-[10px] border px-3 py-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-foreground text-[12px] font-semibold">
                            {prescription.doctor.name}
                          </p>
                          <p className="text-ink-subtle text-[10.5px]">
                            {formatDate(prescription.issuedAt, {
                              dateStyle: 'medium',
                            })}
                            {prescription.schedule
                              ? ` · ${prescription.schedule.procedure}`
                              : ''}
                          </p>
                        </div>
                        <span className="text-ink-secondary shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold uppercase">
                          {prescription.status}
                        </span>
                      </div>
                      <ul className="mt-2 space-y-1">
                        {prescription.items.map((item) => (
                          <li
                            key={item.id}
                            className="text-ink-secondary text-[11.5px] leading-snug"
                          >
                            <span className="text-foreground font-semibold">
                              {item.medicineName}
                            </span>{' '}
                            · {item.dosage} · {item.frequency} ·{' '}
                            {item.duration}
                            {item.instructions
                              ? ` · ${item.instructions}`
                              : ''}
                          </li>
                        ))}
                      </ul>
                      {prescription.advice ? (
                        <p className="text-foreground-muted mt-1.5 text-[11px] leading-snug">
                          {prescription.advice}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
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
              {unreadCount > 0 ? (
                <span className="bg-primary-soft text-primary rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums">
                  {unreadCount} unread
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
                  <p className="text-foreground-muted text-[12px]">
                    {alertsError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadAlerts()}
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
                  <p className="text-foreground-muted mt-1 text-[11.5px]">
                    Messages about your appointments will appear here.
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
                              {timeAgo(alert.createdAt, now)}
                            </span>
                            {showPreviews && alert.schedule ? (
                              <Link
                                href={`/patients/appointments/${alert.schedule.id}`}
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
                                {busyAlertId === alert.id
                                  ? 'Saving…'
                                  : 'Mark as read'}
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
                <p className="text-danger px-2 pt-1 text-[11px]">
                  {alertActionError}
                </p>
              ) : null}
            </div>
          </section>

          {/* Record -------------------------------------------------------- */}
          <section className="panel" aria-labelledby="record-heading">
            <div className="border-border flex items-center gap-1.5 border-b px-4 py-3">
              <UserCircle size={15} aria-hidden="true" />
              <h2
                id="record-heading"
                className="text-foreground text-[13px] font-semibold"
              >
                Your record
              </h2>
            </div>

            <dl className="divide-border divide-y">
              <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <dt className="text-ink-subtle text-[11px]">Patient ID</dt>
                <dd className="text-foreground font-mono text-[11.5px]">
                  {loading ? '—' : (patient?.patientCode ?? 'Not assigned')}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <dt className="text-ink-subtle text-[11px]">Name</dt>
                <dd className="text-foreground text-right text-[11.5px]">
                  {displayName}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <dt className="text-ink-subtle text-[11px]">Email</dt>
                <dd className="text-foreground max-w-[60%] truncate text-right text-[11.5px]">
                  {email ?? 'Not available'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <dt className="text-ink-subtle text-[11px]">Account</dt>
                <dd
                  className={`text-[11.5px] font-semibold ${
                    accountActive ? 'text-success' : 'text-warning'
                  }`}
                >
                  {accountActive ? 'Active' : 'Restricted'}
                </dd>
              </div>
            </dl>

            <p className="text-foreground-muted border-border border-t px-4 py-3 text-[11px] leading-relaxed">
              Your doctor shares visit instructions and prescriptions here.
              Contact the hospital if any detail above is incorrect.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
