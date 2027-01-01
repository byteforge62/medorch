'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarBlank, CheckCircle, XCircle } from '@phosphor-icons/react';

import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';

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
    status: string;
  };
};

function formatVisit(schedule: PatientInstruction['schedule']) {
  const date = new Date(schedule.startTime || schedule.scheduledDate);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function PatientVisitNotes() {
  const [items, setItems] = useState<PatientInstruction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiClient.get<PatientInstruction[]>(
          '/api/me/instructions',
        );
        if (!cancelled) {
          setItems(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your visit notes.',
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
  }, [reloadKey]);

  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
          Your health record
        </p>
        <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
          Visit notes
        </h1>
        <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
          Notes from your doctor for before and after each visit.
        </p>
      </header>

      {loading ? (
        <div className="panel animate-pulse p-6">
          <div className="bg-surface-muted h-4 w-48 rounded" />
          <div className="bg-surface-muted mt-3 h-3 w-full rounded" />
        </div>
      ) : error ? (
        <div className="panel p-5">
          <p className="text-danger text-[12.5px] font-semibold">{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="panel p-5">
          <EmptyState
            icon={<CalendarBlank size={24} weight="duotone" aria-hidden="true" />}
            title="No visit notes yet"
            description="When your doctor saves before-visit or after-visit notes, they appear here."
          />
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((instruction) => (
            <li key={instruction.id} className="panel overflow-hidden">
              <div className="border-border bg-surface-subtle flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
                <div>
                  <h2 className="text-foreground text-[13px] font-semibold">
                    {instruction.phase === 'BEFORE'
                      ? 'Before your visit'
                      : 'After your visit'}{' '}
                    · {instruction.schedule.procedure}
                  </h2>
                  <p className="text-ink-muted mt-0.5 text-[11.5px]">
                    {formatVisit(instruction.schedule)} · Notes from{' '}
                    {instruction.author.name}
                  </p>
                </div>
                <Link
                  href={`/patients/appointments/${instruction.schedule.id}`}
                  className="text-primary text-[11.5px] font-semibold hover:underline"
                >
                  View visit
                </Link>
              </div>
              <div className="space-y-3 px-4 py-3.5 sm:px-5">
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
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
