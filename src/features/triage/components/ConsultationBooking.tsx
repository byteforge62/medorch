'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ClipboardText,
  FirstAidKit,
  Question,
  X,
} from '@phosphor-icons/react';

import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import {
  BODY_REGIONS,
  BodySymptomSelector,
} from './BodySymptomSelector';

type ConsultationStatus =
  | 'PENDING_TRIAGE'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

type ConsultationEvent = {
  id: string;
  type: string;
  fromDepartmentId: string | null;
  toDepartmentId: string | null;
  note: string | null;
  createdAt: string;
  actor: { id: string; name: string } | null;
};

export type ConsultationRecord = {
  id: string;
  chiefComplaint: string;
  selectedTags: string[];
  departmentId: string | null;
  doctorId: string | null;
  status: ConsultationStatus;
  createdAt: string;
  patient?: {
    id: string;
    patientCode: string;
    name: string;
    userId: string | null;
  };
  department: { id: string; name: string } | null;
  doctor: {
    id: string;
    name: string;
    email?: string;
    doctorProfile?: { specialization: string | null } | null;
  } | null;
  history: ConsultationEvent[];
};

type SymptomTagOption = {
  id: string;
  regionSlug: string;
  keyword: string;
  bodyArea: string;
  departmentId: string;
  departmentName: string;
};

export const CONSULTATION_STATUS_LABEL: Record<
  ConsultationStatus,
  string
> = {
  PENDING_TRIAGE: 'Waiting for triage',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const CONSULTATION_STATUS_TONE: Record<ConsultationStatus, string> = {
  PENDING_TRIAGE: 'bg-amber-50 text-amber-800',
  ASSIGNED: 'bg-primary-soft text-primary',
  IN_PROGRESS: 'bg-primary-soft text-primary',
  COMPLETED: 'bg-emerald-50 text-emerald-800',
  CANCELLED: 'bg-surface-muted text-ink-secondary',
};

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function ConsultationBooking() {
  const toast = useToast();
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [tags, setTags] = useState<SymptomTagOption[]>([]);
  const [tagsLoading, setTagsLoading] = useState(true);
  const [tagsFailed, setTagsFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [region, setRegion] = useState<string | null>(null);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [notSure, setNotSure] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  useEffect(() => {
    let cancelled = false;

    async function loadConsultations() {
      try {
        const data = await apiClient.get<ConsultationRecord[]>(
          '/api/consultations',
        );
        if (!cancelled) {
          setConsultations(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your consultations.',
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

  useEffect(() => {
    let cancelled = false;

    async function loadTags() {
      try {
        const data = await apiClient.get<SymptomTagOption[]>(
          '/api/triage/symptoms',
        );
        if (!cancelled) {
          setTags(Array.isArray(data) ? data : []);
          setTagsFailed(false);
        }
      } catch {
        if (!cancelled) setTagsFailed(true);
      } finally {
        if (!cancelled) setTagsLoading(false);
      }
    }

    void loadTags();

    return () => {
      cancelled = true;
    };
  }, []);

  const regionTags = useMemo(
    () =>
      region ? tags.filter((tag) => tag.regionSlug === region) : [],
    [tags, region],
  );

  const selectedTags = useMemo(
    () => tags.filter((tag) => tagIds.includes(tag.id)),
    [tags, tagIds],
  );

  function toggleTag(id: string) {
    setTagIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
    setNotSure(false);
  }

  function chooseNotSure() {
    setTagIds([]);
    setRegion(null);
    setNotSure((current) => !current);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const complaint = chiefComplaint.trim();

    if (complaint.length < 3) {
      setFormError('Describe your main problem in a few words.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const created = await apiClient.post<ConsultationRecord>(
        '/api/consultations',
        {
          chiefComplaint: complaint,
          selectedTagIds: tagIds,
          notSure,
        },
      );
      setConsultations((current) => [created, ...current]);
      setChiefComplaint('');
      setTagIds([]);
      setRegion(null);
      setNotSure(false);
      toast.success(
        created.status === 'PENDING_TRIAGE'
          ? 'Request sent. The triage team will assign it.'
          : 'Request sent to the right department.',
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not send your request.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
          Consultation booking
        </p>
        <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
          Tell us what is wrong
        </h1>
        <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
          Tap the body part or organ that hurts. We show common symptoms and
          find the right department for you.
        </p>
      </header>

      <section
        className="panel overflow-hidden"
        aria-labelledby="new-consultation-heading"
      >
        <div className="border-border border-b px-4 py-3 sm:px-5">
          <h2
            id="new-consultation-heading"
            className="text-foreground text-[13px] font-semibold"
          >
            Book a consultation
          </h2>
          <p className="text-ink-muted mt-0.5 text-[11.5px]">
            Pick a body part or an organ, then choose your symptoms. The
            department is chosen for you.
          </p>
        </div>

        <form className="space-y-4 px-4 py-4 sm:px-5" onSubmit={submit}>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="space-y-2">
              <BodySymptomSelector
                selectedRegion={region}
                onSelectRegion={(slug) => {
                  setRegion(slug);
                  if (slug) setNotSure(false);
                }}
              />
              <button
                type="button"
                aria-pressed={notSure}
                onClick={chooseNotSure}
                className={`inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  notSure
                    ? 'border-primary/35 bg-primary-soft text-primary'
                    : 'border-border text-ink-secondary hover:bg-surface-subtle'
                }`}
              >
                <Question size={13} aria-hidden="true" />
                I&apos;m not sure / Whole body
              </button>
            </div>

            <div className="border-border bg-surface-subtle min-h-56 space-y-3 rounded-[var(--radius-panel)] border p-3.5">
              {notSure ? (
                <div className="space-y-1.5">
                  <p className="text-foreground text-[12px] font-semibold">
                    No problem.
                  </p>
                  <p className="text-ink-secondary text-[11.5px]">
                    Your request goes to the General Medicine department. You
                    can also describe your problem below.
                  </p>
                </div>
              ) : region ? (
                <>
                  <div>
                    <p className="text-foreground text-[12px] font-semibold">
                      {BODY_REGIONS[region]?.label ?? 'Selected area'}
                    </p>
                    <p className="text-ink-muted text-[11px]">
                      Choose the symptoms that match you.
                    </p>
                  </div>
                  {tagsLoading ? (
                    <div className="space-y-1.5">
                      <div className="bg-surface-muted h-7 w-24 animate-pulse rounded-full" />
                      <div className="bg-surface-muted h-7 w-32 animate-pulse rounded-full" />
                    </div>
                  ) : tagsFailed ? (
                    <p className="text-danger text-[11.5px]">
                      The symptom list did not load. You can still describe
                      your problem below.
                    </p>
                  ) : regionTags.length === 0 ? (
                    <p className="text-ink-muted text-[11.5px]">
                      No common symptom is listed for this area. Describe your
                      problem below and the triage team will route it.
                    </p>
                  ) : (
                    <ul className="flex flex-wrap gap-1.5">
                      {regionTags.map((tag) => {
                        const selected = tagIds.includes(tag.id);
                        return (
                          <li key={tag.id}>
                            <button
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleTag(tag.id)}
                              className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                                selected
                                  ? 'border-primary/35 bg-primary text-white font-semibold'
                                  : 'border-border bg-sheet text-ink-secondary hover:bg-surface-subtle'
                              }`}
                            >
                              {tag.keyword}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-foreground text-[12px] font-semibold">
                    Pick a body part or organ
                  </p>
                  <p className="text-ink-secondary text-[11.5px]">
                    Tap the front or back body map. Common symptoms for that
                    area appear here.
                  </p>
                </div>
              )}

              {selectedTags.length > 0 ? (
                <div className="border-border space-y-1.5 border-t pt-2.5">
                  <p className="text-ink-subtle text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                    Selected symptoms
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {selectedTags.map((tag) => (
                      <li key={tag.id}>
                        <button
                          type="button"
                          onClick={() => toggleTag(tag.id)}
                          className="bg-primary-soft text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                        >
                          {tag.keyword}
                          <X size={11} aria-hidden="true" />
                          <span className="sr-only">
                            Remove {tag.keyword}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>

          <label className="block">
            <span className="text-ink-secondary mb-1.5 block text-[11.5px] font-semibold">
              What is your main problem?
            </span>
            <textarea
              value={chiefComplaint}
              onChange={(event) => setChiefComplaint(event.target.value)}
              rows={3}
              maxLength={2000}
              disabled={saving}
              placeholder="For example: My knee hurts when I walk."
              className="control text-ink placeholder:text-ink-subtle h-auto min-h-20 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
              required
            />
            <span className="text-ink-muted mt-1 block text-[11px]">
              You can write your problem without picking a body part. The
              triage team will assign the department.
            </span>
          </label>

          {formError ? (
            <p role="alert" className="text-danger text-[11.5px]">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </form>
      </section>

      {error ? (
        <div className="panel p-5">
          <p className="text-danger text-[12.5px] font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="border-ice-border bg-sheet text-ink-secondary mt-3 rounded-full border px-4 py-2 text-[12px] font-semibold"
          >
            Try again
          </button>
        </div>
      ) : null}

      <section aria-labelledby="your-consultations-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="your-consultations-heading"
            className="text-foreground text-[13px] font-semibold"
          >
            Your consultations
          </h2>
          <span className="text-ink-subtle text-[11px] tabular-nums">
            {consultations.length}
          </span>
        </div>

        <div className="panel mt-2.5 overflow-hidden">
          {loading ? (
            <div className="space-y-2 p-3">
              <div className="bg-surface-muted h-14 animate-pulse rounded" />
              <div className="bg-surface-muted h-14 animate-pulse rounded" />
            </div>
          ) : consultations.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={
                  <ClipboardText
                    size={24}
                    weight="duotone"
                    aria-hidden="true"
                  />
                }
                title="No consultations yet"
                description="Send a request with your main problem. It appears here with its status."
              />
            </div>
          ) : (
            <ul className="divide-border divide-y">
              {consultations.map((item) => (
                <li key={item.id} className="px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-foreground text-[12.5px] font-semibold">
                        {item.chiefComplaint}
                      </p>
                      <p className="text-ink-muted mt-0.5 text-[11.5px]">
                        {item.department
                          ? item.department.name
                          : 'Waiting for the triage team'}
                        {item.doctor ? ` · ${item.doctor.name}` : ''}
                      </p>
                      {item.selectedTags.length > 0 ? (
                        <p className="text-ink-subtle mt-1 flex items-center gap-1 text-[10.5px]">
                          <FirstAidKit size={11} aria-hidden="true" />
                          {item.selectedTags.join(', ')}
                        </p>
                      ) : null}
                      <p className="text-ink-subtle mt-1 text-[10.5px]">
                        Sent {formatWhen(item.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${CONSULTATION_STATUS_TONE[item.status]}`}
                    >
                      {CONSULTATION_STATUS_LABEL[item.status]}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
