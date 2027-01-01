'use client';

import { useEffect, useState } from 'react';
import { ArrowsLeftRight } from '@phosphor-icons/react';

import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/lib/api/client';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { useToast } from '@/components/ui/ToastProvider';
import {
  CONSULTATION_STATUS_LABEL,
  CONSULTATION_STATUS_TONE,
  type ConsultationRecord,
} from './ConsultationBooking';

type DepartmentOption = { id: string; name: string; isActive?: boolean };

type DoctorOption = {
  userId: string;
  departmentId: string | null;
  specialization: string | null;
  user: { name: string; status: string };
};

/// Assigned consultations for doctors and admins. A doctor can refer a
/// misassigned patient to another department. The complaint and tags stay.
export function ConsultationReferrals({ canRefer }: { canRefer: boolean }) {
  const toast = useToast();
  const [items, setItems] = useState<ConsultationRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<
    Record<string, { departmentId: string; doctorId: string; reason: string }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useAutoRefresh(() => setReloadKey((key) => key + 1));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [consultationData, departmentData, doctorData] =
          await Promise.allSettled([
            apiClient.get<ConsultationRecord[]>('/api/consultations'),
            apiClient.get<DepartmentOption[]>('/api/departments'),
            apiClient.get<DoctorOption[]>('/api/doctors'),
          ]);

        if (cancelled) return;

        if (consultationData.status === 'fulfilled') {
          setItems(
            Array.isArray(consultationData.value)
              ? consultationData.value
              : [],
          );
          setError('');
        } else {
          setError(
            consultationData.reason instanceof Error
              ? consultationData.reason.message
              : 'Could not load consultations.',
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
              : 'Could not load consultations.',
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

  function toggleForm(item: ConsultationRecord) {
    if (openId === item.id) {
      setOpenId(null);
      return;
    }
    setDraft((current) => ({
      ...current,
      [item.id]: current[item.id] ?? {
        departmentId: item.departmentId ?? '',
        doctorId: '',
        reason: '',
      },
    }));
    setOpenId(item.id);
  }

  async function refer(item: ConsultationRecord) {
    const itemDraft = draft[item.id];

    if (!itemDraft?.departmentId) {
      toast.error('Choose the new department.');
      return;
    }

    setBusyId(item.id);

    try {
      const updated = await apiClient.post<ConsultationRecord>(
        `/api/consultations/${item.id}/refer`,
        {
          departmentId: itemDraft.departmentId,
          doctorId: itemDraft.doctorId || null,
          reason: itemDraft.reason.trim() || null,
        },
      );
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? updated : entry)),
      );
      setOpenId(null);
      toast.success('Patient referred to the new department.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not refer the patient.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      className="panel overflow-hidden"
      aria-labelledby="triage-consultations-heading"
    >
      <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
        <div>
          <h2
            id="triage-consultations-heading"
            className="text-foreground inline-flex items-center gap-1.5 text-[13px] font-semibold"
          >
            <ArrowsLeftRight size={15} aria-hidden="true" />
            Triaged consultations
          </h2>
          <p className="text-ink-muted mt-0.5 text-[11.5px]">
            {canRefer
              ? 'Refer a patient to another department. The complaint history stays with the patient.'
              : 'Consultations with an assigned department.'}
          </p>
        </div>
        <span className="text-ink-subtle font-mono text-[10px] tracking-[0.12em] uppercase">
          {items.length} total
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
      ) : items.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={
              <ArrowsLeftRight size={24} weight="duotone" aria-hidden="true" />
            }
            title="No assigned consultations"
            description="Triaged consultations for your department appear here."
          />
        </div>
      ) : (
        <ul className="divide-border divide-y">
          {items.map((item) => {
            const itemDraft = draft[item.id] ?? {
              departmentId: item.departmentId ?? '',
              doctorId: '',
              reason: '',
            };
            const busy = busyId === item.id;
            const open = openId === item.id;
            const departmentDoctors = itemDraft.departmentId
              ? doctors.filter(
                  (doctor) => doctor.departmentId === itemDraft.departmentId,
                )
              : doctors;

            return (
              <li key={item.id} className="space-y-2 px-4 py-3 sm:px-5">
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
                    <p className="text-ink-subtle mt-1 text-[11px]">
                      {item.department?.name ?? 'No department'}
                      {item.doctor ? ` · ${item.doctor.name}` : ''}
                    </p>
                    {item.history.length > 0 ? (
                      <ul className="text-ink-subtle mt-1 space-y-0.5 text-[10.5px]">
                        {item.history.map((event) => (
                          <li key={event.id}>
                            {event.type === 'REFERRED'
                              ? 'Referred'
                              : 'Assigned'}
                            {event.note ? `: ${event.note}` : ''}
                            {event.actor ? ` (${event.actor.name})` : ''}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${CONSULTATION_STATUS_TONE[item.status]}`}
                    >
                      {CONSULTATION_STATUS_LABEL[item.status]}
                    </span>
                    {canRefer &&
                    item.status !== 'COMPLETED' &&
                    item.status !== 'CANCELLED' ? (
                      <button
                        type="button"
                        onClick={() => toggleForm(item)}
                        aria-expanded={open}
                        className="text-primary inline-flex items-center gap-1 text-[11.5px] font-semibold hover:underline"
                      >
                        <ArrowsLeftRight size={12} aria-hidden="true" />
                        {open ? 'Close' : 'Refer / transfer department'}
                      </button>
                    ) : null}
                  </div>
                </div>

                {open ? (
                  <div className="border-border bg-surface-subtle space-y-2 rounded-[var(--radius-md)] border px-3 py-2.5">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                          New department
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
                    </div>
                    <label className="block">
                      <span className="text-ink-secondary mb-1 block text-[11px] font-semibold">
                        Reason (optional)
                      </span>
                      <input
                        type="text"
                        value={itemDraft.reason}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            [item.id]: {
                              ...itemDraft,
                              reason: event.target.value,
                            },
                          }))
                        }
                        disabled={busy}
                        maxLength={1000}
                        placeholder="Why do you refer this patient?"
                        className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                      />
                    </label>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenId(null)}
                        disabled={busy}
                        className="border-rule text-ink-secondary hover:text-foreground rounded-[var(--radius-control)] border px-3 py-1.5 text-[11.5px] font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy || !itemDraft.departmentId}
                        onClick={() => void refer(item)}
                        className="bg-primary hover:bg-primary-hover rounded-[var(--radius-control)] px-3.5 py-1.5 text-[11.5px] font-semibold text-white disabled:opacity-50"
                      >
                        {busy ? 'Referring…' : 'Refer patient'}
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
  );
}
