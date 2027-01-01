'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react';

import { apiClient, ApiClientError } from '@/lib/api/client';
import { useToast } from '@/components/ui/ToastProvider';
import { Button } from '@/components/ui/Button';

type ScheduleHeader = {
  id: string;
  procedure: string;
  scheduledDate: string;
  startTime: string;
  patient: { name: string; patientCode: string };
};

type PatientInstruction = {
  id: string;
  scheduleId: string;
  phase: 'BEFORE' | 'AFTER';
  doItems: string[];
  dontItems: string[];
  note: string | null;
  updatedAt: string;
  author: { id: string; name: string };
};

const EMPTY_FORM = { doItems: '', dontItems: '', note: '' };

function splitLines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function ScheduleInstructions({ scheduleId }: { scheduleId: string }) {
  const toast = useToast();
  const [schedule, setSchedule] = useState<ScheduleHeader | null>(null);
  const [instructions, setInstructions] = useState<PatientInstruction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [beforeForm, setBeforeForm] = useState(EMPTY_FORM);
  const [afterForm, setAfterForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState<'BEFORE' | 'AFTER' | null>(null);
  const filled = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [scheduleData, instructionData] = await Promise.all([
          apiClient.get<ScheduleHeader>(`/api/schedules/${scheduleId}`),
          apiClient.get<PatientInstruction[]>(
            `/api/schedules/${scheduleId}/instructions`,
          ),
        ]);
        if (cancelled) return;
        setSchedule(scheduleData);
        const list = Array.isArray(instructionData) ? instructionData : [];
        setInstructions(list);

        if (!filled.current) {
          filled.current = true;
          const before = list.find((item) => item.phase === 'BEFORE');
          const after = list.find((item) => item.phase === 'AFTER');

          if (before) {
            setBeforeForm({
              doItems: before.doItems.join('\n'),
              dontItems: before.dontItems.join('\n'),
              note: before.note ?? '',
            });
          }
          if (after) {
            setAfterForm({
              doItems: after.doItems.join('\n'),
              dontItems: after.dontItems.join('\n'),
              note: after.note ?? '',
            });
          }
        }
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load instructions.',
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
  }, [scheduleId]);

  async function save(phase: 'BEFORE' | 'AFTER') {
    const form = phase === 'BEFORE' ? beforeForm : afterForm;
    const doItems = splitLines(form.doItems);
    const dontItems = splitLines(form.dontItems);
    const note = form.note.trim();

    if (doItems.length === 0 && dontItems.length === 0 && !note) {
      toast.error('Add at least one point or a note for the patient.');
      return;
    }

    setSaving(phase);

    try {
      const saved = await apiClient.put<PatientInstruction>(
        `/api/schedules/${scheduleId}/instructions`,
        { phase, doItems, dontItems, note: note || null },
      );
      setInstructions((current) => [
        ...current.filter((item) => item.phase !== phase),
        saved,
      ]);
      toast.success(
        `${phase === 'BEFORE' ? 'Before-visit' : 'After-visit'} instructions saved.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save the patient instructions.',
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <Link
          href={`/schedules/${scheduleId}`}
          className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-white/65 hover:text-white"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Back to case
        </Link>
        <h1 className="font-display mt-3 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
          Patient instructions
        </h1>
        <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
          {schedule
            ? `${schedule.procedure} · ${schedule.patient.name} (${schedule.patient.patientCode})`
            : 'What the patient should do and not do before and after this visit.'}
        </p>
      </header>

      {loading ? (
        <div className="panel animate-pulse p-6">
          <div className="bg-surface-muted h-4 w-48 rounded" />
        </div>
      ) : error ? (
        <div className="panel p-5">
          <p className="text-danger text-[12.5px] font-semibold">{error}</p>
        </div>
      ) : (
        <section className="panel overflow-hidden">
          <div className="grid gap-0 divide-rule-soft md:grid-cols-2 md:divide-x">
            {(
              [
                { phase: 'BEFORE', title: 'Before the visit', form: beforeForm },
                { phase: 'AFTER', title: 'After the visit', form: afterForm },
              ] as const
            ).map(({ phase, title, form }) => {
              const setForm =
                phase === 'BEFORE' ? setBeforeForm : setAfterForm;
              const existing = instructions.find(
                (item) => item.phase === phase,
              );

              return (
                <div key={phase} className="space-y-3 px-4 py-4 sm:px-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-ink text-[13px] font-semibold">
                      {title}
                    </h2>
                    {existing ? (
                      <span className="text-ink-subtle text-[10.5px]">
                        Updated {formatDateTime(existing.updatedAt)}
                      </span>
                    ) : null}
                  </div>
                  <label className="block">
                    <span className="text-success mb-1 block text-[11px] font-semibold tracking-[0.04em] uppercase">
                      Do
                    </span>
                    <textarea
                      value={form.doItems}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          doItems: event.target.value,
                        }))
                      }
                      rows={3}
                      disabled={saving !== null}
                      placeholder={'Take your medicines as directed\nDo not eat after midnight'}
                      className="control text-ink placeholder:text-ink-subtle h-auto min-h-20 w-full resize-y px-3 py-2 text-[12.5px] outline-none disabled:opacity-60"
                    />
                  </label>
                  <label className="block">
                    <span className="text-danger mb-1 block text-[11px] font-semibold tracking-[0.04em] uppercase">
                      Do not
                    </span>
                    <textarea
                      value={form.dontItems}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          dontItems: event.target.value,
                        }))
                      }
                      rows={3}
                      disabled={saving !== null}
                      placeholder={'Do not drink alcohol\nDo not lift heavy objects'}
                      className="control text-ink placeholder:text-ink-subtle h-auto min-h-20 w-full resize-y px-3 py-2 text-[12.5px] outline-none disabled:opacity-60"
                    />
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1 block text-[11.5px] font-semibold">
                      Extra note (optional)
                    </span>
                    <textarea
                      value={form.note}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          note: event.target.value,
                        }))
                      }
                      rows={2}
                      maxLength={2000}
                      disabled={saving !== null}
                      className="control text-ink h-auto min-h-14 w-full resize-y px-3 py-2 text-[12.5px] outline-none disabled:opacity-60"
                    />
                  </label>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      disabled={saving !== null}
                      isLoading={saving === phase}
                      loadingLabel="Saving"
                      onClick={() => void save(phase)}
                    >
                      Save {phase === 'BEFORE' ? 'before' : 'after'} notes
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
