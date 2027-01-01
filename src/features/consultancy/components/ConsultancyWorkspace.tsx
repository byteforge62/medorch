'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  FirstAidKit,
  MapPin,
  Stethoscope,
  VideoCamera,
} from '@phosphor-icons/react';

import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import { ConsultancyThread } from './ConsultancyThread';

type ConsultancyStatus =
  | 'REQUESTED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DECLINED';

type ConsultancyMode = 'ONLINE' | 'OFFLINE';

type OnlineConsultancy = {
  id: string;
  mode: ConsultancyMode;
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

const STATUS_LABEL: Record<ConsultancyStatus, string> = {
  REQUESTED: 'Requested',
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  DECLINED: 'Declined',
};

const STATUS_TONE: Record<ConsultancyStatus, string> = {
  REQUESTED: 'bg-amber-50 text-amber-800',
  SCHEDULED: 'bg-primary-soft text-primary',
  COMPLETED: 'bg-emerald-50 text-emerald-800',
  CANCELLED: 'bg-surface-muted text-ink-secondary',
  DECLINED: 'bg-red-50 text-red-700',
};

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function ConsultancyWorkspace() {
  const toast = useToast();
  const [doctors, setDoctors] = useState<PortalDoctor[]>([]);
  const [consultancies, setConsultancies] = useState<OnlineConsultancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [composerOpen, setComposerOpen] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [category, setCategory] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [reason, setReason] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [preferredAt, setPreferredAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [mode, setMode] = useState<ConsultancyMode>('ONLINE');
  const [prefillDoctor, setPrefillDoctor] = useState<PortalDoctor | null>(
    null,
  );

  const [activeId, setActiveId] = useState<string | null>(null);
  const [busyCancelId, setBusyCancelId] = useState<string | null>(null);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  const load = useCallback(async () => {
    try {
      const [doctorData, consultancyData] = await Promise.all([
        apiClient.get<PortalDoctor[]>('/api/me/doctors'),
        apiClient.get<OnlineConsultancy[]>('/api/me/consultancies'),
      ]);
      setDoctors(Array.isArray(doctorData) ? doctorData : []);
      setConsultancies(Array.isArray(consultancyData) ? consultancyData : []);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load online consultations.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadConsultations() {
      try {
        const [doctorData, consultancyData] = await Promise.all([
          apiClient.get<PortalDoctor[]>('/api/me/doctors'),
          apiClient.get<OnlineConsultancy[]>('/api/me/consultancies'),
        ]);
        if (!cancelled) {
          setDoctors(Array.isArray(doctorData) ? doctorData : []);
          setConsultancies(Array.isArray(consultancyData) ? consultancyData : []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load online consultations.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadConsultations();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const doctorsByCategory = useMemo(() => {
    const map = new Map<string, PortalDoctor[]>();
    for (const doctor of doctors) {
      const key = doctor.department || doctor.specialization || 'General medicine';
      const list = map.get(key) ?? [];
      list.push(doctor);
      map.set(key, list);
    }
    return map;
  }, [doctors]);

  const categories = useMemo(
    () => [...doctorsByCategory.keys()].sort((a, b) => a.localeCompare(b)),
    [doctorsByCategory],
  );
  const doctorsInCategory = category
    ? (doctorsByCategory.get(category) ?? [])
    : [];
  const selectedDoctor =
    doctors.find((doctor) => doctor.userId === doctorId) ?? prefillDoctor;
  const isVisit = mode === 'OFFLINE';
  const active = consultancies.find((item) => item.id === activeId) ?? null;

  function resetComposer() {
    setStep(0);
    setCategory('');
    setDoctorId('');
    setReason('');
    setSymptoms('');
    setPreferredAt('');
    setFormError('');
    setMode('ONLINE');
    setPrefillDoctor(null);
  }

  function requestVisitWith(item: OnlineConsultancy) {
    setCategory(
      item.doctor.doctorProfile?.department?.name ??
        item.doctor.doctorProfile?.specialization ??
        '',
    );
    setDoctorId(item.doctor.id);
    setPrefillDoctor({
      userId: item.doctor.id,
      name: item.doctor.name,
      specialization: item.doctor.doctorProfile?.specialization ?? null,
      department: item.doctor.doctorProfile?.department?.name ?? null,
    });
    setMode('OFFLINE');
    setReason(item.reason);
    setSymptoms('');
    setPreferredAt('');
    setFormError('');
    setComposerOpen(true);
    setStep(2);
  }

  async function sendRequest() {
    const trimmedReason = reason.trim();
    if (!doctorId || trimmedReason.length < 3) {
      setFormError('Choose a doctor and write the reason for the consultation.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const created = await apiClient.post<OnlineConsultancy>(
        '/api/me/consultancies',
        {
          doctorId,
          mode,
          reason: trimmedReason,
          symptoms: symptoms.trim() || null,
          preferredAt: preferredAt
            ? new Date(preferredAt).toISOString()
            : null,
        },
      );
      setConsultancies((current) => [created, ...current]);
      setActiveId(created.id);
      setComposerOpen(false);
      resetComposer();
      toast.success('Online consultation requested.');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not send the online consultation request.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function cancelConsultancy(id: string) {
    setBusyCancelId(id);

    try {
      const cancelled = await apiClient.patch<OnlineConsultancy>(
        `/api/consultancies/${id}`,
        { status: 'CANCELLED' },
      );
      setConsultancies((current) =>
        current.map((item) => (item.id === id ? cancelled : item)),
      );
      toast.success('Online consultation cancelled.');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Could not cancel the online consultation.',
      );
    } finally {
      setBusyCancelId(null);
    }
  }

  const steps: { index: 0 | 1 | 2; label: string }[] = [
    { index: 0, label: 'Problem area' },
    { index: 1, label: 'Choose doctor' },
    { index: 2, label: 'Your problem' },
  ];

  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
          Online consultation
        </p>
        <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
          Talk to a doctor from home
        </h1>
        <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
          Choose your problem area, pick an available doctor and discuss the
          problem in a private message thread.
        </p>
      </header>

      {/* New request --------------------------------------------------- */}
      <section className="panel overflow-hidden" aria-labelledby="new-consultation-heading">
        <div className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <div>
            <h2
              id="new-consultation-heading"
              className="text-foreground text-[13px] font-semibold"
            >
              Start a new consultation
            </h2>
            <p className="text-ink-muted mt-0.5 text-[11.5px]">
              Three steps: choose the problem area, choose a doctor, describe the problem.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (composerOpen) {
                setComposerOpen(false);
                resetComposer();
              } else {
                resetComposer();
                setComposerOpen(true);
              }
            }}
            className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-3.5 py-2 text-[12px] font-semibold text-white"
          >
            {composerOpen ? 'Close' : 'New request'}
          </button>
        </div>

        {!composerOpen ? (
          <ol className="grid gap-2 px-4 py-4 sm:grid-cols-3 sm:px-5">
            {[
              '1. Choose the problem area, for example Orthopaedics.',
              '2. See only the available doctors in that area.',
              '3. Describe the problem and continue in the discussion.',
            ].map((line) => (
              <li key={line} className="text-ink-secondary text-[12px] leading-relaxed">
                {line}
              </li>
            ))}
          </ol>
        ) : (
          <div className="px-4 py-4 sm:px-5">
            <ol className="mb-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              {steps.map((item) => (
                <li
                  key={item.index}
                  aria-current={step === item.index ? 'step' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                    step === item.index
                      ? 'border-primary/30 bg-primary-soft text-primary'
                      : 'border-border text-ink-muted'
                  }`}
                >
                  <span className="tabular-nums">{item.index + 1}</span>
                  {item.label}
                </li>
              ))}
            </ol>

            {loading ? (
              <div className="bg-surface-muted h-24 animate-pulse rounded" />
            ) : step === 0 ? (
              categories.length === 0 ? (
                <p className="text-foreground-muted text-[12.5px]">
                  No doctor is accepting online consultations right now. Please
                  try again later.
                </p>
              ) : (
                <div>
                  <p className="text-ink-secondary mb-2 text-[12px] font-semibold">
                    What do you need help with?
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((item) => {
                      const count = doctorsByCategory.get(item)?.length ?? 0;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setCategory(item);
                            setDoctorId('');
                            setPrefillDoctor(null);
                            setStep(1);
                          }}
                          className="border-border hover:border-cobalt/35 hover:bg-cobalt-soft/20 group flex items-center gap-3 rounded-[var(--radius-md)] border px-3.5 py-3 text-left transition-colors"
                        >
                          <span className="bg-primary-soft text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]">
                            <FirstAidKit size={18} aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="text-foreground block truncate text-[12.5px] font-semibold">
                              {item}
                            </span>
                            <span className="text-ink-muted block text-[11px]">
                              {count} {count === 1 ? 'doctor' : 'doctors'} available
                            </span>
                          </span>
                          <ArrowRight
                            size={13}
                            className="text-ink-subtle group-hover:text-primary shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            ) : step === 1 ? (
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-ink-secondary text-[12px] font-semibold">
                    {category} · {doctorsInCategory.length}{' '}
                    {doctorsInCategory.length === 1 ? 'doctor' : 'doctors'}{' '}
                    available
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(0);
                      setDoctorId('');
                    }}
                    className="text-primary inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline"
                  >
                    <ArrowLeft size={12} aria-hidden="true" />
                    Change problem area
                  </button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {doctorsInCategory.map((doctor) => (
                    <button
                      key={doctor.userId}
                      type="button"
                      onClick={() => {
                        setDoctorId(doctor.userId);
                        setStep(2);
                      }}
                      className="border-border hover:border-cobalt/35 hover:bg-cobalt-soft/20 flex items-center gap-3 rounded-[var(--radius-md)] border px-3.5 py-3 text-left transition-colors"
                    >
                      <span className="bg-surface-muted text-ink-secondary flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                        <Stethoscope size={17} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-foreground block truncate text-[12.5px] font-semibold">
                          {doctor.name}
                        </span>
                        <span className="text-ink-muted block truncate text-[11px]">
                          {[doctor.specialization, doctor.department]
                            .filter(Boolean)
                            .join(' · ') || 'General medicine'}
                        </span>
                      </span>
                      <ArrowRight
                        size={13}
                        className="text-ink-subtle shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendRequest();
                }}
              >
                <div className="border-border bg-surface-subtle flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border px-3.5 py-2.5">
                  <p className="text-foreground text-[12px] font-semibold">
                    Doctor: {selectedDoctor?.name ?? 'Selected doctor'}
                    {selectedDoctor?.specialization
                      ? ` · ${selectedDoctor.specialization}`
                      : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setDoctorId('');
                      setPrefillDoctor(null);
                    }}
                    className="text-primary inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline"
                  >
                    <ArrowLeft size={12} aria-hidden="true" />
                    Change doctor
                  </button>
                </div>

                <div>
                  <p className="text-ink-secondary mb-1.5 text-[11.5px] font-semibold">
                    How do you want to meet the doctor?
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={!isVisit}
                      disabled={saving}
                      onClick={() => setMode('ONLINE')}
                      className={`flex items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors ${
                        !isVisit
                          ? 'border-primary/35 bg-primary-soft'
                          : 'border-border hover:bg-surface-subtle'
                      }`}
                    >
                      <VideoCamera
                        size={16}
                        className="text-primary mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="text-foreground block text-[12px] font-semibold">
                          Online consultation
                        </span>
                        <span className="text-ink-muted block text-[11px]">
                          Talk by video from home.
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isVisit}
                      disabled={saving}
                      onClick={() => setMode('OFFLINE')}
                      className={`flex items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors ${
                        isVisit
                          ? 'border-primary/35 bg-primary-soft'
                          : 'border-border hover:bg-surface-subtle'
                      }`}
                    >
                      <MapPin
                        size={16}
                        className="text-primary mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="text-foreground block text-[12px] font-semibold">
                          Hospital visit
                        </span>
                        <span className="text-ink-muted block text-[11px]">
                          Meet the doctor in person.
                        </span>
                      </span>
                    </button>
                  </div>
                </div>

                <label className="block">
                  <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                    {isVisit
                      ? 'Why do you need a hospital visit?'
                      : 'Describe your main problem'}
                  </span>
                  <textarea
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    rows={2}
                    maxLength={1000}
                    disabled={saving}
                    placeholder="For example: knee pain for two weeks"
                    className="control text-ink placeholder:text-ink-subtle h-auto min-h-16 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
                    Symptoms (optional)
                  </span>
                  <textarea
                    value={symptoms}
                    onChange={(event) => setSymptoms(event.target.value)}
                    rows={2}
                    maxLength={2000}
                    disabled={saving}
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
                    value={preferredAt}
                    onChange={(event) => setPreferredAt(event.target.value)}
                    disabled={saving}
                    className="control text-ink h-10 w-full px-3 text-[12px] outline-none sm:max-w-xs"
                  />
                </label>

                {formError ? (
                  <p role="alert" className="text-danger text-[11.5px]">
                    {formError}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setComposerOpen(false);
                      resetComposer();
                    }}
                    className="border-rule text-ink-secondary hover:text-foreground rounded-[var(--radius-control)] border px-3.5 py-2 text-[12px] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-60"
                  >
                    {saving
                      ? 'Sending…'
                      : isVisit
                        ? 'Request visit'
                        : 'Send request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {error ? (
        <div className="panel p-5">
          <p className="text-danger text-[12.5px] font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="border-ice-border bg-sheet text-ink-secondary mt-3 rounded-full border px-4 py-2 text-[12px] font-semibold"
          >
            Try again
          </button>
        </div>
      ) : null}

      {/* Consultations and discussion ---------------------------------- */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section aria-labelledby="your-consultations-heading">
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="your-consultations-heading"
              className="text-foreground text-[13px] font-semibold"
            >
              Your consultations
            </h2>
            <span className="text-ink-subtle text-[11px] tabular-nums">
              {consultancies.length}
            </span>
          </div>

          <div className="panel mt-2.5 overflow-hidden">
            {loading ? (
              <div className="space-y-2 p-3">
                <div className="bg-surface-muted h-14 animate-pulse rounded" />
                <div className="bg-surface-muted h-14 animate-pulse rounded" />
              </div>
            ) : consultancies.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={<VideoCamera size={24} weight="duotone" aria-hidden="true" />}
                  title="No online consultations yet"
                  description="Start a request when you need advice and a hospital visit is not needed."
                />
              </div>
            ) : (
              <ul className="divide-border divide-y">
                {consultancies.map((item) => {
                  const selected = item.id === activeId;
                  const label =
                    item.doctor.doctorProfile?.specialization ??
                    item.doctor.doctorProfile?.department?.name ??
                    null;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        aria-pressed={selected}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                          selected ? 'bg-primary-soft/40' : 'hover:bg-surface-subtle'
                        }`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="text-foreground block truncate text-[12.5px] font-semibold">
                            {item.doctor.name}
                            {label ? ` · ${label}` : ''}
                          </span>
                          <span className="text-foreground-muted mt-0.5 block truncate text-[11.5px]">
                            {item.reason}
                          </span>
                          <span className="text-ink-subtle mt-1 flex items-center gap-1 text-[10.5px]">
                            {item.mode === 'OFFLINE' ? (
                              <>
                                <MapPin size={11} aria-hidden="true" />
                                Hospital visit
                              </>
                            ) : (
                              <>
                                <VideoCamera size={11} aria-hidden="true" />
                                Online consultation
                              </>
                            )}
                            {' · '}Requested {formatWhen(item.createdAt)}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_TONE[item.status]}`}
                        >
                          {STATUS_LABEL[item.status]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="consultation-detail-heading">
          <h2
            id="consultation-detail-heading"
            className="text-foreground text-[13px] font-semibold"
          >
            Consultation and discussion
          </h2>

          <div className="panel mt-2.5 overflow-hidden">
            {!active ? (
              <p className="text-foreground-muted px-4 py-6 text-center text-[12.5px]">
                Select a consultation to read the details and the discussion, or
                start a new request.
              </p>
            ) : (
              <div className="space-y-4 px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-foreground text-[13px] font-semibold">
                      {active.doctor.name}
                    </p>
                    <p className="text-ink-muted mt-0.5 text-[11.5px]">
                      {[
                        active.doctor.doctorProfile?.specialization,
                        active.doctor.doctorProfile?.department?.name,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Online consultation'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_TONE[active.status]}`}
                  >
                    {STATUS_LABEL[active.status]}
                  </span>
                </div>

                <dl className="space-y-2 text-[12px]">
                  <div>
                    <dt className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                      Problem
                    </dt>
                    <dd className="text-ink-secondary mt-0.5 whitespace-pre-wrap">
                      {active.reason}
                    </dd>
                  </div>
                  {active.symptoms ? (
                    <div>
                      <dt className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                        Symptoms
                      </dt>
                      <dd className="text-ink-secondary mt-0.5 whitespace-pre-wrap">
                        {active.symptoms}
                      </dd>
                    </div>
                  ) : null}
                  {active.preferredAt ? (
                    <div>
                      <dt className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                        Preferred time
                      </dt>
                      <dd className="text-ink-secondary mt-0.5">
                        {formatWhen(active.preferredAt)}
                      </dd>
                    </div>
                  ) : null}
                  {active.status === 'SCHEDULED' && active.scheduledAt ? (
                    <div>
                      <dt className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                        {active.mode === 'OFFLINE'
                          ? 'Visit time'
                          : 'Consultation time'}
                      </dt>
                      <dd className="text-primary mt-0.5 font-semibold">
                        {formatWhen(active.scheduledAt)}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {active.mode === 'OFFLINE' &&
                active.status === 'SCHEDULED' ? (
                  <p className="border-border bg-surface-subtle text-ink-secondary rounded-[var(--radius-md)] border px-3 py-2 text-[11.5px]">
                    Go to the hospital at the visit time. Show this page at the
                    reception desk.
                  </p>
                ) : null}

                {active.mode !== 'OFFLINE' &&
                active.meetingUrl &&
                (active.status === 'REQUESTED' ||
                  active.status === 'SCHEDULED') ? (
                  <a
                    href={active.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-primary hover:bg-primary-hover inline-flex items-center gap-1.5 rounded-[var(--radius-control)] px-3.5 py-2 text-[12px] font-semibold text-white"
                  >
                    <VideoCamera size={14} aria-hidden="true" />
                    Join video consultation
                  </a>
                ) : null}

                {active.doctorResponse ? (
                  <p className="border-border bg-surface-subtle text-ink-secondary rounded-[var(--radius-md)] border px-3 py-2 text-[12px]">
                    Doctor: {active.doctorResponse}
                  </p>
                ) : null}

                {active.advice ? (
                  <p className="border-border bg-surface-subtle text-ink-secondary inline-flex gap-2 rounded-[var(--radius-md)] border px-3 py-2 text-[12px]">
                    <CheckCircle
                      size={15}
                      className="text-success mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Advice: {active.advice}</span>
                  </p>
                ) : null}

                <ConsultancyThread
                  key={active.id}
                  consultancyId={active.id}
                  viewerRole="PATIENT"
                  closed={
                    active.status === 'COMPLETED' ||
                    active.status === 'CANCELLED' ||
                    active.status === 'DECLINED'
                  }
                />

                {active.mode === 'ONLINE' ? (
                  <button
                    type="button"
                    onClick={() => requestVisitWith(active)}
                    className="border-rule text-ink-secondary hover:border-primary/35 hover:text-primary inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-1.5 text-[11.5px] font-semibold transition-colors"
                  >
                    <MapPin size={13} aria-hidden="true" />
                    Request a hospital visit with {active.doctor.name}
                  </button>
                ) : null}

                {active.status === 'REQUESTED' ||
                active.status === 'SCHEDULED' ? (
                  <button
                    type="button"
                    disabled={busyCancelId === active.id}
                    onClick={() => void cancelConsultancy(active.id)}
                    className="text-danger text-[11.5px] font-semibold disabled:opacity-60"
                  >
                    {busyCancelId === active.id
                      ? 'Cancelling…'
                      : 'Cancel request'}
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
