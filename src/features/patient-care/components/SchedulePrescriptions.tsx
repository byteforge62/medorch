'use client';

import { useEffect, useState } from 'react';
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

type Prescription = {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  advice: string | null;
  issuedAt: string;
  doctor: { id: string; name: string };
  items: {
    id: string;
    medicineName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string | null;
  }[];
};

type PrescriptionRow = {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
};

const EMPTY_ROW: PrescriptionRow = {
  medicineName: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function SchedulePrescriptions({ scheduleId }: { scheduleId: string }) {
  const toast = useToast();
  const [schedule, setSchedule] = useState<ScheduleHeader | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [rows, setRows] = useState<PrescriptionRow[]>([{ ...EMPTY_ROW }]);
  const [advice, setAdvice] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [scheduleData, prescriptionData] = await Promise.all([
          apiClient.get<ScheduleHeader>(`/api/schedules/${scheduleId}`),
          apiClient.get<Prescription[]>(
            `/api/schedules/${scheduleId}/prescriptions`,
          ),
        ]);
        if (cancelled) return;
        setSchedule(scheduleData);
        setPrescriptions(
          Array.isArray(prescriptionData) ? prescriptionData : [],
        );
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load prescriptions.',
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

  function updateRow(index: number, key: keyof PrescriptionRow, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    );
  }

  async function createPrescription() {
    const items = rows
      .map((row) => ({
        medicineName: row.medicineName.trim(),
        dosage: row.dosage.trim(),
        frequency: row.frequency.trim(),
        duration: row.duration.trim(),
        instructions: row.instructions.trim() || null,
      }))
      .filter(
        (row) =>
          row.medicineName || row.dosage || row.frequency || row.duration,
      );

    if (items.length === 0) {
      setFormError('Add at least one medicine with dosage, frequency and duration.');
      return;
    }

    const complete = items.every(
      (row) => row.medicineName && row.dosage && row.frequency && row.duration,
    );

    if (!complete) {
      setFormError('Fill the medicine name, dosage, frequency and duration.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const saved = await apiClient.post<Prescription>(
        `/api/schedules/${scheduleId}/prescriptions`,
        { advice: advice.trim() || null, items },
      );
      setPrescriptions((current) => [saved, ...current]);
      setRows([{ ...EMPTY_ROW }]);
      setAdvice('');
      toast.success('Prescription saved.');
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save the prescription.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(
    prescriptionId: string,
    status: 'COMPLETED' | 'CANCELLED',
  ) {
    try {
      const updated = await apiClient.patch<Prescription>(
        `/api/prescriptions/${prescriptionId}`,
        { status },
      );
      setPrescriptions((current) =>
        current.map((item) =>
          item.id === prescriptionId ? { ...item, ...updated } : item,
        ),
      );
      toast.success(`Prescription marked ${status.toLowerCase()}.`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update the prescription.',
      );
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
          Prescriptions
        </h1>
        <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
          {schedule
            ? `${schedule.procedure} · ${schedule.patient.name} (${schedule.patient.patientCode})`
            : 'Medicines the patient can see on their portal.'}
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
        <>
          <section className="panel overflow-hidden" aria-labelledby="issued-title">
            <div className="border-rule-soft flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
              <h2 id="issued-title" className="text-ink text-[13px] font-semibold">
                Issued prescriptions
              </h2>
              <span className="text-ink-subtle text-[11px]">
                {prescriptions.length} issued
              </span>
            </div>
            {prescriptions.length === 0 ? (
              <p className="text-foreground-muted px-4 py-5 text-[12px] sm:px-5">
                No prescriptions for this case yet.
              </p>
            ) : (
              <ol className="divide-rule-soft divide-y">
                {prescriptions.map((prescription) => (
                  <li key={prescription.id} className="px-4 py-3.5 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-ink text-[12px] font-semibold">
                        {prescription.doctor.name}
                        <span className="text-ink-subtle font-normal">
                          {' '}
                          · {formatDateTime(prescription.issuedAt)}
                        </span>
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="bg-surface-muted text-ink-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase">
                          {prescription.status}
                        </span>
                        {prescription.status === 'ACTIVE' ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(prescription.id, 'COMPLETED')
                              }
                              className="text-primary text-[11px] font-semibold hover:underline"
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(prescription.id, 'CANCELLED')
                              }
                              className="text-danger text-[11px] font-semibold hover:underline"
                            >
                              Cancel
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {prescription.items.map((item) => (
                        <li
                          key={item.id}
                          className="text-ink-secondary text-[12px] leading-snug"
                        >
                          <span className="text-ink font-semibold">
                            {item.medicineName}
                          </span>{' '}
                          · {item.dosage} · {item.frequency} · {item.duration}
                          {item.instructions ? ` · ${item.instructions}` : ''}
                        </li>
                      ))}
                    </ul>
                    {prescription.advice ? (
                      <p className="text-ink-muted mt-1.5 text-[11.5px]">
                        {prescription.advice}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="panel overflow-hidden" aria-labelledby="new-rx-title">
            <div className="border-rule-soft border-b px-4 py-3 sm:px-5">
              <h2 id="new-rx-title" className="text-ink text-[13px] font-semibold">
                Add a prescription
              </h2>
            </div>
            <div className="space-y-3 px-4 py-4 sm:px-5">
              {rows.map((row, index) => (
                <div
                  key={index}
                  className="border-rule-soft bg-surface-subtle space-y-2 rounded-[10px] border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-subtle text-[10.5px] font-semibold uppercase">
                      Medicine {index + 1}
                    </span>
                    {rows.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRows((current) =>
                            current.filter((_, i) => i !== index),
                          )
                        }
                        className="text-danger text-[11px] font-semibold"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      value={row.medicineName}
                      onChange={(event) =>
                        updateRow(index, 'medicineName', event.target.value)
                      }
                      placeholder="Medicine name"
                      aria-label={`Medicine ${index + 1} name`}
                      className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                    />
                    <input
                      value={row.dosage}
                      onChange={(event) =>
                        updateRow(index, 'dosage', event.target.value)
                      }
                      placeholder="Dosage (e.g. 500 mg)"
                      aria-label={`Medicine ${index + 1} dosage`}
                      className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                    />
                    <input
                      value={row.frequency}
                      onChange={(event) =>
                        updateRow(index, 'frequency', event.target.value)
                      }
                      placeholder="Frequency (e.g. twice a day)"
                      aria-label={`Medicine ${index + 1} frequency`}
                      className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                    />
                    <input
                      value={row.duration}
                      onChange={(event) =>
                        updateRow(index, 'duration', event.target.value)
                      }
                      placeholder="Duration (e.g. 5 days)"
                      aria-label={`Medicine ${index + 1} duration`}
                      className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                    />
                  </div>
                  <input
                    value={row.instructions}
                    onChange={(event) =>
                      updateRow(index, 'instructions', event.target.value)
                    }
                    placeholder="Timing or note (e.g. after food)"
                    aria-label={`Medicine ${index + 1} instructions`}
                    className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => setRows((current) => [...current, { ...EMPTY_ROW }])}
                className="text-primary text-[11.5px] font-semibold hover:underline"
              >
                + Add another medicine
              </button>

              <label className="block">
                <span className="text-ink-secondary mb-1 block text-[11.5px] font-semibold">
                  Advice (optional)
                </span>
                <textarea
                  value={advice}
                  onChange={(event) => setAdvice(event.target.value)}
                  rows={2}
                  maxLength={2000}
                  className="control text-ink h-auto min-h-14 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
                />
              </label>
              {formError ? (
                <p role="alert" className="text-danger text-[11.5px]">
                  {formError}
                </p>
              ) : null}
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  isLoading={saving}
                  loadingLabel="Saving prescription"
                  onClick={() => void createPrescription()}
                >
                  Save prescription
                </Button>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
