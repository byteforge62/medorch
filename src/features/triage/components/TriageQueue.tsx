'use client';

import { useEffect, useState } from 'react';
import { FirstAidKit } from '@phosphor-icons/react';

import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import type { ConsultationRecord } from './ConsultationBooking';

type DepartmentOption = { id: string; name: string; isActive?: boolean };

type DoctorOption = {
  userId: string;
  departmentId: string | null;
  specialization: string | null;
  user: { name: string; status: string };
};

function formatSent(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/// Admin and staff view: lists consultations without a department and lets
/// them assign a department and a doctor.
export function TriageQueue() {
  const toast = useToast();
  const [queue, setQueue] = useState<ConsultationRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [draft, setDraft] = useState<
    Record<string, { departmentId: string; doctorId: string; note: string }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [queueData, departmentData, doctorData] =
          await Promise.allSettled([
            apiClient.get<ConsultationRecord[]>('/api/triage/queue'),
            apiClient.get<DepartmentOption[]>('/api/departments'),
            apiClient.get<DoctorOption[]>('/api/doctors'),
          ]);

        if (cancelled) return;

        if (queueData.status === 'fulfilled') {
          setQueue(Array.isArray(queueData.value) ? queueData.value : []);
          setError('');
        } else {
          setError(
            queueData.reason instanceof Error
              ? queueData.reason.message
              : 'Could not load the triage queue.',
          );
        }

        if (departmentData.status === 'fulfilled') {
          setDepartments(
            (Array.isArray(departmentData.value) ? departmentData.value : []).filter(
              (item) => item.isActive !== false,
            ),
          );
        }

        if (doctorData.status === 'fulfilled') {
          setDoctors(
            (Array.isArray(doctorData.value) ? doctorData.value : []).filter(
              (item) => item.user?.status === 'ACTIVE',
            ),
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load the triage queue.',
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

  async function assign(item: ConsultationRecord) {
    const itemDraft = draft[item.id] ?? {
      departmentId: '',
      doctorId: '',
      note: '',
    };

    if (!itemDraft.departmentId) {
      toast.error('Choose a department first.');
      return;
    }

    setBusyId(item.id);

    try {
      await apiClient.patch(`/api/consultations/${item.id}/triage`, {
        departmentId: itemDraft.departmentId,
        doctorId: itemDraft.doctorId || null,
        note: itemDraft.note.trim() || null,
      });
      setQueue((current) => current.filter((entry) => entry.id !== item.id));
      toast.success('Consultation assigned.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not assign the consultation.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      className="panel overflow-hidden"
      aria-labelledby="triage-queue-heading"
    >
      <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
        <div>
          <h2
            id="triage-queue-heading"
            className="text-foreground inline-flex items-center gap-1.5 text-[13px] font-semibold"
          >
            <FirstAidKit size={15} aria-hidden="true" />
            Triage queue
          </h2>
          <p className="text-ink-muted mt-0.5 text-[11.5px]">
            Requests without a department. Assign a department and a doctor.
          </p>
        </div>
        <span className="text-ink-subtle font-mono text-[10px] tracking-[0.12em] uppercase">
          {queue.length} waiting
        </span>
      </div>

      {loading ? (
        <div className="space-y-2 p-4">
          <div className="bg-surface-muted h-16 animate-pulse rounded" />
        </div>
      ) : error ? (
        <div className="p-4">
          <p className="text-danger text-[12px] font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="border-ice-border bg-sheet text-ink-secondary mt-3 rounded-full border px-4 py-2 text-[12px] font-semibold"
          >
            Try again
          </button>
        </div>
      ) : queue.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<FirstAidKit size={24} weight="duotone" aria-hidden="true" />}
            title="The queue is empty"
            description="New requests without a clear department appear here."
          />
        </div>
      ) : (
        <ul className="divide-border divide-y">
          {queue.map((item) => {
            const itemDraft = draft[item.id] ?? {
              departmentId: '',
              doctorId: '',
              note: '',
            };
            const busy = busyId === item.id;
            const departmentDoctors = itemDraft.departmentId
              ? doctors.filter(
                  (doctor) => doctor.departmentId === itemDraft.departmentId,
                )
              : doctors;

            return (
              <li key={item.id} className="space-y-2.5 px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-foreground text-[12.5px] font-semibold">
                      {item.patient?.name ?? 'Patient'}{' '}
                      {item.patient?.patientCode ? (
                        <span className="text-ink-subtle font-mono text-[10.5px] font-normal">
                          {item.patient.patientCode}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-foreground-muted mt-0.5 text-[12px]">
                      {item.chiefComplaint}
                    </p>
                    {item.selectedTags.length > 0 ? (
                      <p className="text-ink-muted mt-1 text-[11px]">
                        Symptoms: {item.selectedTags.join(', ')}
                      </p>
                    ) : null}
                    <p className="text-ink-subtle mt-1 text-[10.5px]">
                      Sent {formatSent(item.createdAt)}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Waiting for triage
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                      Department
                    </span>
                    <select
                      value={itemDraft.departmentId}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          [item.id]: {
                            ...itemDraft,
                            departmentId: event.target.value,
                            doctorId: '',
                          },
                        }))
                      }
                      disabled={busy}
                      className="control text-ink h-9 w-full px-2.5 text-[12px] outline-none"
                    >
                      <option value="">Choose department</option>
                      {departments.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                      Doctor (optional)
                    </span>
                    <select
                      value={itemDraft.doctorId}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          [item.id]: {
                            ...itemDraft,
                            doctorId: event.target.value,
                          },
                        }))
                      }
                      disabled={busy}
                      className="control text-ink h-9 w-full px-2.5 text-[12px] outline-none"
                    >
                      <option value="">Any doctor in the department</option>
                      {departmentDoctors.map((doctor) => (
                        <option key={doctor.userId} value={doctor.userId}>
                          {doctor.user.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                      Note (optional)
                    </span>
                    <input
                      type="text"
                      value={itemDraft.note}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          [item.id]: {
                            ...itemDraft,
                            note: event.target.value,
                          },
                        }))
                      }
                      disabled={busy}
                      maxLength={1000}
                      placeholder="Triage note"
                      className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                    />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={busy || !itemDraft.departmentId}
                    onClick={() => void assign(item)}
                    className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-3.5 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? 'Assigning…' : 'Assign'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
