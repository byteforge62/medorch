'use client';
import { useSession } from 'next-auth/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { apiClient, ApiClientError } from '@/lib/api/client';

import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';

type DoctorStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';

const STATUS_OPTIONS: DoctorStatus[] = [
  'PENDING',
  'ACTIVE',
  'SUSPENDED',
  'REJECTED',
];
interface DoctorCandidate {
  id: string;
  name: string | null;
  email: string;
  role: string;
  doctorProfile: { id: string } | null;
}

interface DepartmentOption {
  id: string;
  name: string;
}

interface CreateDoctorForm {
  userId: string;
  departmentId: string;
  specialization: string;
  licenseNumber: string;
}

interface Doctor {
  id: string;
  userId: string;
  departmentId: string | null;
  specialization: string | null;
  licenseNumber: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    status: DoctorStatus;
  };
  department: {
    id: string;
    name: string;
  } | null;
}

const EMPTY_DOCTOR_FORM: CreateDoctorForm = {
  userId: '',
  departmentId: '',
  specialization: '',
  licenseNumber: '',
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(date);
}

export function DoctorDirectory() {
  const { data: session } = useSession();
  const toast = useToast();

  const [updatingDoctorId, setUpdatingDoctorId] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<DoctorStatus | 'ALL'>('ALL');
  const [specialty, setSpecialty] = useState<string>('ALL');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [savingDoctor, setSavingDoctor] = useState(false);

  const [doctorCandidates, setDoctorCandidates] = useState<DoctorCandidate[]>(
    [],
  );

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);

  const [createForm, setCreateForm] =
    useState<CreateDoctorForm>(EMPTY_DOCTOR_FORM);

  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);

  const [editForm, setEditForm] = useState({
    departmentId: '',
    specialization: '',
    licenseNumber: '',
  });

  const [savingEdit, setSavingEdit] = useState(false);

  // Other staff can change doctor status or department while this page is open
  useAutoRefresh(() => {
    void apiClient
      .get<Doctor[]>('/api/doctors')
      .then((response) => setDoctors(response ?? []))
      .catch(() => {
        // Keep the last good directory on screen
      });
  });

  useEffect(() => {
    if (!selectedDoctorId) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedDoctorId(null);
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDoctorId]);

  useEffect(() => {
    let cancelled = false;

    async function fetchDoctors() {
      try {
        const response = await apiClient.get<Doctor[]>('/api/doctors');

        if (!cancelled) {
          setDoctors(response ?? []);
        }
      } catch (fetchError) {
        if (!cancelled) {
          setError(
            fetchError instanceof ApiClientError
              ? fetchError.message
              : 'Failed to load doctors.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchDoctors();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (session?.user?.role !== 'ADMIN') {
      return;
    }

    let cancelled = false;

    async function loadCreateOptions() {
      try {
        const [usersResponse, departmentsResponse] = await Promise.all([
          apiClient.get<DoctorCandidate[]>('/api/users'),
          apiClient.get<DepartmentOption[]>('/api/departments'),
        ]);

        if (!cancelled) {
          setDoctorCandidates(usersResponse ?? []);
          setDepartments(departmentsResponse ?? []);
        }
      } catch (optionsError) {
        if (!cancelled) {
          toast.error(
            optionsError instanceof ApiClientError
              ? optionsError.message
              : 'Failed to load users and departments.',
          );
        }
      }
    }

    void loadCreateOptions();

    return () => {
      cancelled = true;
    };
  }, [session?.user?.role, toast]);

  function startEditingDoctor(doctor: Doctor) {
    setEditingDoctor(doctor);

    setEditForm({
      departmentId: doctor.departmentId ?? '',
      specialization: doctor.specialization ?? '',
      licenseNumber: doctor.licenseNumber ?? '',
    });
  }

  const currentUserId = session?.user?.id ?? null;
  const ownDepartmentId = currentUserId
    ? (doctors.find((doctor) => doctor.user.id === currentUserId)?.departmentId ?? null)
    : null;

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();

    return doctors.filter((doctor) => {
      const matchesSearch =
        !query ||
        [
          doctor.user.name,
          doctor.user.email,
          doctor.user.phone,
          doctor.specialization,
          doctor.licenseNumber,
          doctor.department?.name,
        ].some((value) => value?.toLowerCase().includes(query));

      const matchesStatus = status === 'ALL' || doctor.user.status === status;

      const matchesSpecialty =
        specialty === 'ALL' ||
        (doctor.specialization?.trim() || 'Unspecified') === specialty;

      return matchesSearch && matchesStatus && matchesSpecialty;
    }).sort((left, right) => {
      // The signed-in doctor comes first, then their department colleagues
      const leftSelf = left.user.id === currentUserId ? 0 : 1;
      const rightSelf = right.user.id === currentUserId ? 0 : 1;
      if (leftSelf !== rightSelf) return leftSelf - rightSelf;
      const leftOwn =
        ownDepartmentId !== null && left.departmentId === ownDepartmentId ? 0 : 1;
      const rightOwn =
        ownDepartmentId !== null && right.departmentId === ownDepartmentId ? 0 : 1;
      if (leftOwn !== rightOwn) return leftOwn - rightOwn;
      return (left.user.name ?? '').localeCompare(right.user.name ?? '');
    });
  }, [currentUserId, doctors, ownDepartmentId, search, status, specialty]);

  const eligibleDoctorUsers = useMemo(
    () =>
      doctorCandidates.filter(
        (candidate) =>
          candidate.role === 'DOCTOR' && candidate.doctorProfile === null,
      ),
    [doctorCandidates],
  );

  const counts = useMemo(
    () => ({
      total: doctors.length,
      active: doctors.filter((doctor) => doctor.user.status === 'ACTIVE')
        .length,
      pending: doctors.filter((doctor) => doctor.user.status === 'PENDING')
        .length,
      other: doctors.filter(
        (doctor) =>
          doctor.user.status === 'SUSPENDED' ||
          doctor.user.status === 'REJECTED',
      ).length,
    }),
    [doctors],
  );

  async function handleStatusChange(
    doctorId: string,
    nextStatus: DoctorStatus,
  ) {
    setUpdatingDoctorId(doctorId);

    try {
      const updatedUser = await apiClient.patch<{
        status: DoctorStatus;
      }>(`/api/doctors/${doctorId}/status`, {
        status: nextStatus,
      });

      setDoctors((current) =>
        current.map((doctor) =>
          doctor.id === doctorId
            ? {
                ...doctor,
                user: {
                  ...doctor.user,
                  status: updatedUser.status,
                },
              }
            : doctor,
        ),
      );
      toast.success('Doctor status updated.');
    } catch (updateError) {
      toast.error(
        updateError instanceof ApiClientError
          ? updateError.message
          : 'Failed to update doctor status.',
      );
    } finally {
      setUpdatingDoctorId(null);
    }
  }

  async function handleCreateDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (session?.user?.role !== 'ADMIN') {
      return;
    }

    const selectedUser = eligibleDoctorUsers.find(
      (candidate) => candidate.id === createForm.userId,
    );

    if (!selectedUser) {
      toast.error(
        'Select a valid doctor user who does not already have a profile.',
      );
      return;
    }

    setSavingDoctor(true);

    try {
      const payload: {
        userId: string;
        departmentId?: string;
        specialization?: string;
        licenseNumber?: string;
      } = {
        userId: createForm.userId,
      };

      if (createForm.departmentId) {
        payload.departmentId = createForm.departmentId;
      }

      if (createForm.specialization.trim()) {
        payload.specialization = createForm.specialization.trim();
      }

      if (createForm.licenseNumber.trim()) {
        payload.licenseNumber = createForm.licenseNumber.trim();
      }

      const createdDoctor = await apiClient.post<Doctor>(
        '/api/doctors',
        payload,
      );

      setDoctors((current) => [
        createdDoctor,
        ...current.filter((doctor) => doctor.id !== createdDoctor.id),
      ]);

      setDoctorCandidates((current) =>
        current.map((candidate) =>
          candidate.id === createForm.userId
            ? { ...candidate, doctorProfile: { id: createdDoctor.id } }
            : candidate,
        ),
      );

      setCreateForm(EMPTY_DOCTOR_FORM);
      setCreateOpen(false);
      setSearch('');
      setStatus('ALL');
      toast.success('Doctor profile created.');
    } catch (submissionError) {
      toast.error(
        submissionError instanceof ApiClientError
          ? submissionError.message
          : 'Failed to create the doctor profile.',
      );
    } finally {
      setSavingDoctor(false);
    }
  }

  async function handleUpdateDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (session?.user?.role !== 'ADMIN' || !editingDoctor) {
      return;
    }

    setSavingEdit(true);

    const departmentId = editForm.departmentId || null;
    const specialization = editForm.specialization.trim() || null;
    const licenseNumber = editForm.licenseNumber.trim() || null;

    try {
      await apiClient.patch<unknown>(`/api/doctors/${editingDoctor.id}`, {
        departmentId,
        specialization,
        licenseNumber,
      });

      const selectedDepartment =
        departments.find((department) => department.id === departmentId) ??
        null;

      setDoctors((current) =>
        current.map((doctor) =>
          doctor.id === editingDoctor.id
            ? {
                ...doctor,
                departmentId,
                specialization,
                licenseNumber,
                department: selectedDepartment,
              }
            : doctor,
        ),
      );

      setEditingDoctor(null);
      toast.success('Doctor profile updated.');
    } catch (updateError) {
      toast.error(
        updateError instanceof ApiClientError
          ? updateError.message
          : 'Failed to update the doctor profile.',
      );
    } finally {
      setSavingEdit(false);
    }
  }

  const specialtyGroups = useMemo(() => {
    const groups = new Map<string, number>();

    doctors.forEach((doctor) => {
      const key = doctor.specialization?.trim() || 'Unspecified';
      groups.set(key, (groups.get(key) ?? 0) + 1);
    });

    return [...groups.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [doctors]);

  const departmentCount = useMemo(() => {
    const set = new Set<string>();

    doctors.forEach((doctor) => {
      if (doctor.department?.name) set.add(doctor.department.name);
    });

    return set.size;
  }, [doctors]);

  const filteredSpecialtyCount = useMemo(() => {
    const set = new Set<string>();

    filteredDoctors.forEach((doctor) => {
      set.add(doctor.specialization?.trim() || 'Unspecified');
    });

    return set.size;
  }, [filteredDoctors]);

  const activeDoctor =
    filteredDoctors.find((doctor) => doctor.id === selectedDoctorId) ??
    filteredDoctors[0] ??
    null;

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  const isAdmin = session?.user?.role === 'ADMIN';

  const BAND_TONES = [
    'bg-cobalt',
    'bg-cobalt/80',
    'bg-teal',
    'bg-teal/70',
    'bg-cobalt/45',
    'bg-teal/40',
  ];

  const statusMeta: Record<
    DoctorStatus,
    { label: string; short: string; dot: string; chip: string; action: string }
  > = {
    ACTIVE: {
      label: 'Active',
      short: 'Active',
      dot: 'bg-success',
      chip: 'bg-success-soft text-success',
      action: 'Approve',
    },
    PENDING: {
      label: 'Pending approval',
      short: 'Pending',
      dot: 'bg-warning',
      chip: 'bg-warning-soft text-warning',
      action: 'Return to pending',
    },
    SUSPENDED: {
      label: 'Suspended',
      short: 'Suspended',
      dot: 'bg-info',
      chip: 'bg-primary-soft text-primary',
      action: 'Suspend',
    },
    REJECTED: {
      label: 'Rejected',
      short: 'Rejected',
      dot: 'bg-danger',
      chip: 'bg-danger-soft text-danger',
      action: 'Reject',
    },
  };

  const bandTotal = Math.max(1, doctors.length);
  const restricted = counts.other;

  const resetFilters = () => {
    setSearch('');
    setStatus('ALL');
    setSpecialty('ALL');
  };

  const renderProfile = (doctor: Doctor) => {
    const name = doctor.user.name?.trim() || 'Unnamed doctor';
    const initials =
      name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || '—';

    const meta = statusMeta[doctor.user.status];

    const checks = [
      { label: 'Department assigned', ok: Boolean(doctor.department) },
      { label: 'Specialty recorded', ok: Boolean(doctor.specialization?.trim()) },
      { label: 'Licence number on file', ok: Boolean(doctor.licenseNumber?.trim()) },
      { label: 'Contact email on record', ok: Boolean(doctor.user.email) },
    ];

    return (
      <div className="flex h-full flex-col">
        <div className="border-rule-soft border-b px-5 py-4">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="bg-cobalt flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] font-mono text-[13px] font-semibold text-white shadow-[0_10px_22px_-14px_rgba(29,78,216,0.85)]"
            >
              {initials}
            </span>

            <div className="min-w-0">
              <p className="text-ink-subtle text-[9.5px] font-semibold tracking-[0.14em] uppercase">
                Clinician profile
              </p>
              <h2 className="font-display text-midnight mt-0.5 text-[18px] leading-tight font-bold tracking-[-0.02em]">
                {name}
              </h2>
              <p className="text-ink-muted mt-0.5 text-[12px]">
                {doctor.specialization?.trim() || 'Specialty not recorded'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${meta.chip}`}
            >
              <span className={`${meta.dot} h-1.5 w-1.5 rounded-full`} aria-hidden="true" />
              {meta.label}
            </span>
            {doctor.department ? (
              <span className="text-ink-muted text-[11px]">{doctor.department.name}</span>
            ) : (
              <span className="text-ink-subtle text-[11px]">No department</span>
            )}
          </div>
        </div>

        <dl className="divide-rule-soft divide-y">
          {[
            { term: 'Department', detail: doctor.department?.name ?? 'Unassigned' },
            {
              term: 'Licence',
              detail: doctor.licenseNumber?.trim() || 'Not recorded',
              mono: true,
            },
            { term: 'Email', detail: doctor.user.email },
            { term: 'Profile since', detail: formatDate(doctor.createdAt) },
          ].map((row) => (
            <div key={row.term} className="flex items-baseline justify-between gap-4 px-5 py-2.5">
              <dt className="text-ink-muted shrink-0 text-[11.5px]">{row.term}</dt>
              <dd
                className={`text-ink min-w-0 truncate text-right text-[12px] font-medium ${
                  row.mono ? 'font-mono' : ''
                }`}
                title={row.detail}
              >
                {row.detail}
              </dd>
            </div>
          ))}
        </dl>

        <div className="border-rule-soft border-b px-5 py-4">
          <p className="text-ink-subtle text-[9.5px] font-semibold tracking-[0.14em] uppercase">
            Profile completeness
          </p>

          <ul className="mt-2 space-y-1.5">
            {checks.map((check) => (
              <li key={check.label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-[1px] ${
                    check.ok ? 'bg-success' : 'bg-rule-strong'
                  }`}
                />
                <span
                  className={`text-[11.5px] ${check.ok ? 'text-ink-secondary' : 'text-ink-subtle'}`}
                >
                  {check.label}
                </span>
                {!check.ok ? (
                  <span className="text-ink-subtle ml-auto text-[10px]">Missing</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>

        {isAdmin ? (
          <div className="mt-auto px-5 py-4">
            <p className="text-ink-subtle text-[9.5px] font-semibold tracking-[0.14em] uppercase">
              Account governance
            </p>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map((option) => {
                const optionMeta = statusMeta[option];
                const current = doctor.user.status === option;

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={current || updatingDoctorId === doctor.id}
                    aria-pressed={current}
                    onClick={() => void handleStatusChange(doctor.id, option)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors duration-150 ${
                      current
                        ? 'border-ice-border bg-porcelain text-ink-subtle'
                        : 'border-ice-border bg-sheet text-ink-secondary hover:border-cobalt/35 hover:text-cobalt cursor-pointer'
                    } disabled:cursor-not-allowed`}
                  >
                    {optionMeta.action}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => startEditingDoctor(doctor)}
                className="text-cobalt hover:text-cobalt-hover cursor-pointer text-[11.5px] font-semibold"
              >
                Edit clinical profile
              </button>

              <a
                href={`mailto:${doctor.user.email}`}
                className="text-ink-subtle hover:text-ink text-[11.5px]"
              >
                Contact
              </a>
            </div>

          </div>
        ) : (
          <p className="text-ink-subtle mt-auto px-5 py-4 text-[11.5px]">
            Read-only view. Account governance requires administrator access.
          </p>
        )}
      </div>
    );
  };

  return (
    <main className="space-y-6">
      {/* Masthead — editorial title paired with an approval ledger */}
      <header className="border-rule-soft grid gap-6 border-b pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="ui-kicker">Medical staff office</p>

          <h1 className="display text-midnight mt-3 text-[clamp(1.9rem,1.3rem+2.2vw,3rem)]">
            Clinical workforce
          </h1>

          <p className="text-ink-muted mt-3 max-w-[62ch] text-[13px] leading-relaxed">
            The hospital&apos;s medical staff, arranged by specialty. Select a clinician to
            review their credentials, department and account standing.
          </p>
        </div>

        <dl className="border-ice-border bg-rule-soft shadow-xs grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-panel)] border sm:grid-cols-4">
          {[
            { term: 'Profiles', value: counts.total },
            { term: 'Approved', value: counts.active },
            { term: 'Awaiting review', value: counts.pending },
            { term: 'Restricted', value: restricted },
          ].map((item) => (
            <div key={item.term} className="bg-sheet px-3.5 py-3">
              <dt className="text-ink-subtle text-[10px] font-medium">
                {item.term}
              </dt>
              <dd className="font-display text-midnight mt-1.5 text-[24px] leading-none font-extrabold tracking-[-0.02em] tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Specialty composition — proportional, interactive legend */}
      <section aria-label="Specialty composition">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="ui-kicker">Specialty composition</h2>
          <p className="text-ink-subtle text-[11.5px]">
            {specialtyGroups.length}{' '}
            {specialtyGroups.length === 1 ? 'specialty' : 'specialties'} across{' '}
            {departmentCount} {departmentCount === 1 ? 'department' : 'departments'}
          </p>
        </div>

        <div
          className="bg-surface-muted mt-3 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full"
          role="img"
          aria-label="Proportional distribution of clinicians by specialty"
        >
          {specialtyGroups.map((group, index) => (
            <span
              key={group.name}
              className={`h-full transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none ${BAND_TONES[index % BAND_TONES.length]}`}
              style={{
                width: `${(group.count / bandTotal) * 100}%`,
                opacity: specialty === 'ALL' || specialty === group.name ? 1 : 0.3,
              }}
              title={`${group.name}: ${group.count}`}
            />
          ))}
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <button
              type="button"
              onClick={() => setSpecialty('ALL')}
              aria-pressed={specialty === 'ALL'}
              className={`cursor-pointer text-[11.5px] transition-colors duration-150 ${
                specialty === 'ALL'
                  ? 'text-ink font-semibold underline decoration-1 underline-offset-4'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              All specialties
              <span className="text-ink-subtle ml-1.5 font-mono text-[10.5px]">
                {doctors.length}
              </span>
            </button>
          </li>

          {specialtyGroups.map((group) => (
            <li key={group.name}>
              <button
                type="button"
                onClick={() =>
                  setSpecialty((current) => (current === group.name ? 'ALL' : group.name))
                }
                aria-pressed={specialty === group.name}
                className={`cursor-pointer text-[11.5px] transition-colors duration-150 ${
                  specialty === group.name
                    ? 'text-ink font-semibold underline decoration-1 underline-offset-4'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {group.name}
                <span className="text-ink-subtle ml-1.5 font-mono text-[10.5px]">
                  {group.count}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {isAdmin ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setCreateOpen((current) => !current);
            }}
            className="border-ice-border bg-sheet text-ink-secondary shadow-xs hover:border-cobalt/35 hover:text-cobalt cursor-pointer rounded-full border px-4 py-2 text-[12px] font-semibold transition-colors"
          >
            {createOpen ? 'Close new profile form' : 'Create doctor profile'}
          </button>
        </div>
      ) : null}

      {isAdmin && createOpen ? (
        <section className="panel px-5 py-5">
          <form onSubmit={handleCreateDoctor} className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-ink text-[15px] font-semibold">Create doctor profile</h2>
              <p className="text-ink-subtle text-[11.5px]">
                Associates an existing doctor account with a clinical profile.
              </p>
            </div>


            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Doctor account <span aria-hidden="true">*</span>
                </span>
                <select
                  required
                  value={createForm.userId}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      userId: event.target.value,
                    }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                >
                  <option value="">Select a doctor account</option>
                  {eligibleDoctorUsers.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name || 'Unnamed doctor'} — {candidate.email}
                    </option>
                  ))}
                </select>
                {eligibleDoctorUsers.length === 0 && (
                  <span className="text-ink-subtle mt-1.5 block text-[11px]">
                    No eligible doctor accounts are available.
                  </span>
                )}
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Department
                </span>
                <select
                  value={createForm.departmentId}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      departmentId: event.target.value,
                    }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                >
                  <option value="">No department assigned</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Specialization
                </span>
                <input
                  type="text"
                  maxLength={150}
                  value={createForm.specialization}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      specialization: event.target.value,
                    }))
                  }
                  placeholder="e.g. General Surgery"
                  className="control text-ink placeholder:text-ink-subtle w-full px-3 py-2 text-[13px] outline-none"
                />
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  License number
                </span>
                <input
                  type="text"
                  maxLength={100}
                  value={createForm.licenseNumber}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      licenseNumber: event.target.value,
                    }))
                  }
                  placeholder="Enter license number"
                  className="control text-ink placeholder:text-ink-subtle w-full px-3 py-2 text-[13px] outline-none"
                />
              </label>
            </div>

            <div className="border-rule-soft flex justify-end border-t pt-4">
              <Button type="submit" disabled={savingDoctor || eligibleDoctorUsers.length === 0}>
                {savingDoctor ? 'Creating profile…' : 'Create profile'}
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {isAdmin && editingDoctor ? (
        <section className="panel px-5 py-5">
          <form onSubmit={handleUpdateDoctor} className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-ink text-[15px] font-semibold">Edit profile</h2>
              <p className="text-ink-muted text-[12px]">
                {editingDoctor.user.name || editingDoctor.user.email}
              </p>
            </div>


            <div className="grid gap-4 md:grid-cols-3">
              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Department
                </span>
                <select
                  value={editForm.departmentId}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, departmentId: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                >
                  <option value="">No department assigned</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Specialization
                </span>
                <input
                  type="text"
                  maxLength={150}
                  value={editForm.specialization}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, specialization: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                />
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  License number
                </span>
                <input
                  type="text"
                  maxLength={100}
                  value={editForm.licenseNumber}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, licenseNumber: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                />
              </label>
            </div>

            <div className="border-rule-soft flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={() => {
                  setEditingDoctor(null);
                }}
                className="control text-ink-secondary hover:bg-surface-subtle cursor-pointer px-3.5 py-2 text-[13px] font-semibold"
              >
                Cancel
              </button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? 'Saving changes…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Discovery workspace: filter bar · clinician cards · profile */}
      <section
        aria-label="Clinician directory"
        className="border-ice-border bg-sheet shadow-xs overflow-hidden rounded-[var(--radius-panel)] border"
      >
        <div className="border-rule-soft bg-porcelain/60 space-y-3 border-b px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="control flex min-w-[14rem] flex-1 items-center rounded-full px-3.5 py-1.5">
              <label htmlFor="doctor-search" className="sr-only">
                Search clinicians
              </label>
              <input
                id="doctor-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email, licence or department"
                className="text-ink placeholder:text-ink-subtle w-full min-w-0 border-0 bg-transparent text-[12.5px] outline-none"
              />
            </div>

            <label htmlFor="doctor-status" className="sr-only">
              Account status
            </label>
            <select
              id="doctor-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as DoctorStatus | 'ALL')}
              className="control text-ink rounded-full px-3 py-1.5 text-[12px] outline-none"
            >
              <option value="ALL">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {statusMeta[option].label}
                </option>
              ))}
            </select>

            <span className="text-ink-subtle font-mono text-[10.5px] sm:pl-1">
              {filteredDoctors.length}/{doctors.length} shown
            </span>
          </div>

          <nav aria-label="Filter by specialty">
            <ul className="flex min-w-0 items-stretch gap-1.5 overflow-x-auto pb-0.5">
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={() => setSpecialty('ALL')}
                  aria-pressed={specialty === 'ALL'}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-[11.5px] whitespace-nowrap transition-colors duration-150 ${
                    specialty === 'ALL'
                      ? 'bg-cobalt-soft/50 text-cobalt font-semibold shadow-xs'
                      : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                  }`}
                >
                  All clinicians
                </button>
              </li>

              {specialtyGroups.map((group) => (
                <li key={group.name} className="shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setSpecialty((current) => (current === group.name ? 'ALL' : group.name))
                    }
                    aria-pressed={specialty === group.name}
                    className={`flex cursor-pointer items-baseline gap-2 rounded-full px-3 py-1.5 text-[11.5px] whitespace-nowrap transition-colors duration-150 ${
                      specialty === group.name
                        ? 'bg-cobalt-soft/50 text-cobalt font-semibold shadow-xs'
                        : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                    }`}
                  >
                    <span className="truncate">{group.name}</span>
                    <span className="text-ink-subtle font-mono text-[10px]">{group.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 p-4 sm:p-5">
            {filteredDoctors.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-ink text-[13.5px] font-semibold">
                  {doctors.length === 0 ? 'No clinician profiles' : 'No clinicians match'}
                </p>
                <p className="text-ink-muted mx-auto mt-1 max-w-[38ch] text-[12px]">
                  {doctors.length === 0
                    ? 'Profiles appear here once a doctor account is issued a clinical profile.'
                    : `No profile matches the current search, status and specialty filters (${filteredSpecialtyCount} specialties in scope).`}
                </p>
                {doctors.length > 0 ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-cobalt mt-3 cursor-pointer text-[12px] font-semibold"
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            ) : (
              <ul
                aria-label="Clinician index"
                className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3"
              >
                {filteredDoctors.map((doctor, index) => {
                  const name = doctor.user.name?.trim() || 'Unnamed doctor';
                  const meta = statusMeta[doctor.user.status];
                  const active = selectedDoctorId === doctor.id;
                  const isSelf = doctor.user.id === currentUserId;
                  const sameDepartment =
                    ownDepartmentId !== null && doctor.departmentId === ownDepartmentId;
                  const initialsOfDoctor =
                    name
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() ?? '')
                      .join('') || '—';
                  const band = BAND_TONES[index % 4];

                  return (
                    <li key={doctor.id} className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedDoctorId(doctor.id)}
                        aria-pressed={active}
                        className={`group relative flex h-full min-h-[11.5rem] w-full cursor-pointer flex-col overflow-hidden rounded-[16px] border text-left shadow-[0_12px_30px_-24px_rgba(15,23,42,0.7)] transition-all duration-200 ${
                          active
                            ? 'border-cobalt ring-cobalt/35 ring-2'
                            : 'border-rule hover:border-cobalt/40 hover:shadow-[0_18px_36px_-24px_rgba(15,23,42,0.75)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`relative block h-16 shrink-0 ${band}`}
                        >
                          <span className="absolute -right-6 -bottom-8 h-24 w-24 rounded-full bg-white/10" />
                          <span className="absolute -right-2 -bottom-14 h-28 w-28 rounded-full bg-white/10" />
                          <span
                            className="absolute -bottom-5 left-4 grid h-12 w-12 place-items-center rounded-[14px] border-2 border-white/70 font-mono text-[13px] font-semibold text-white shadow-[0_10px_22px_-14px_rgba(15,23,42,0.85)]"
                            style={{ backgroundColor: 'rgba(4,19,31,0.28)' }}
                          >
                            {initialsOfDoctor}
                          </span>
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                            <span
                              className={`${meta.dot} h-1.5 w-1.5 rounded-full`}
                              aria-hidden="true"
                            />
                            {meta.short}
                          </span>
                        </span>

                        <span className="bg-sheet flex flex-1 flex-col px-4 pt-8 pb-4">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="text-ink truncate text-[14px] leading-snug font-semibold">
                              {name}
                            </span>
                            {isSelf ? (
                              <span className="bg-cobalt-soft text-cobalt rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold">
                                You
                              </span>
                            ) : null}
                          </span>

                          <span className="text-midnight mt-1 block truncate text-[12px] font-medium">
                            {doctor.specialization?.trim() || 'Specialty not recorded'}
                          </span>

                          <span className="text-ink-muted mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="truncate">
                              {doctor.department?.name ?? 'Unassigned'}
                            </span>
                            {sameDepartment && !isSelf ? (
                              <span className="bg-teal-soft text-teal-ink rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold">
                                Your department
                              </span>
                            ) : null}
                          </span>

                          <span className="text-ink-subtle mt-2 block truncate font-mono text-[10px]">
                            {doctor.licenseNumber?.trim() || 'Licence not recorded'}
                          </span>

                          <span className="border-rule-soft mt-3 flex items-center justify-between gap-2 border-t pt-2.5 text-[10.5px] font-semibold">
                            <span className="text-cobalt">
                              {active ? 'Selected' : 'Open profile'}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5"
                            >
                              →
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Desktop contextual profile */}
          <aside
            aria-label="Clinician profile"
            className="border-rule-soft hidden border-l bg-[var(--sheet)] lg:sticky lg:top-16 lg:block lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
          >
            {activeDoctor ? (
              <div key={activeDoctor.id} className="workforce-panel-enter">
                {renderProfile(activeDoctor)}
              </div>
            ) : (
              <div className="flex h-full min-h-[15rem] flex-col justify-center px-5 py-8">
                <p className="text-ink-subtle text-[9.5px] font-semibold tracking-[0.14em] uppercase">
                  Clinician profile
                </p>
                <p className="text-ink mt-2 text-[13px] font-semibold">No clinician selected</p>
                <p className="text-ink-muted mt-1 text-[12px] leading-relaxed">
                  Choose a clinician from the cards to review credentials, department and account
                  standing.
                </p>
                <p className="text-ink-subtle mt-4 border-t border-rule-soft pt-3 font-mono text-[10.5px]">
                  {filteredSpecialtyCount} specialties · {filteredDoctors.length} profiles in view
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* Mobile profile sheet */}
      {selectedDoctorId && activeDoctor ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close clinician profile"
            onClick={() => setSelectedDoctorId(null)}
            className="absolute inset-0 cursor-default bg-[rgb(12_28_40/0.38)]"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Profile for ${activeDoctor.user.name?.trim() || activeDoctor.user.email}`}
                                        className="workforce-sheet-enter absolute inset-x-0 bottom-0 max-h-[86vh] overflow-y-auto rounded-t-[24px] bg-[var(--sheet)] shadow-[var(--shadow-lg)]"
          >
            <div className="border-rule-soft flex items-center justify-between border-b px-4 py-2">
              <span className="text-ink-subtle font-mono text-[10px] tracking-[0.12em] uppercase">
                Clinician record
              </span>
              <button
                type="button"
                autoFocus
                onClick={() => setSelectedDoctorId(null)}
                className="text-ink-secondary hover:text-ink cursor-pointer px-2 py-1 text-[12px] font-semibold"
              >
                Close
              </button>
            </div>

            {renderProfile(activeDoctor)}
          </div>
        </div>
      ) : null}
    </main>
  );
}
