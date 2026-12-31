'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { PencilSimple } from '@phosphor-icons/react';
import { apiClient, ApiClientError } from '@/lib/api/client';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import {
  ScheduleStatusBadge,
  SchedulePriorityBadge,
} from '@/features/schedules/components/ScheduleStatusBadge';
import { EquipmentVisual } from '@/features/equipment/components/EquipmentVisual';
import { ScheduleStatusActions } from '@/features/schedules/components/ScheduleStatusActions';
import {
  ConfirmationStatusPill,
  ScheduleConfirmationActions,
  type ConfirmationStatus,
} from '@/features/schedules/components/ScheduleConfirmationActions';
import {
  ScheduleForm,
  type DepartmentOption as ScheduleDepartmentOption,
  type DoctorOption as ScheduleDoctorOption,
  type OTRoomOption as ScheduleRoomOption,
  type PatientOption as SchedulePatientOption,
} from '@/features/schedules/components/ScheduleForm';

type ScheduleStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'DELAYED'
  | 'COMPLETED'
  | 'CANCELLED';

type SchedulePriority = 'ELECTIVE' | 'URGENT' | 'EMERGENCY';

type StaffRole = 'SURGEON' | 'NURSE' | 'ANESTHETIST' | 'TECHNICIAN' | 'OTHER';

interface ScheduleStaff {
  id: string;
  role: StaffRole;
  assignedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface ScheduleConfirmation {
  id: string;
  userId: string;
  status: ConfirmationStatus;
  note?: string | null;
  respondedAt?: string | null;
  remindedAt?: string | null;
  lastActionAt?: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

interface ScheduleEquipment {
  id: string;
  equipmentId: string;
  assignedAt: string;
  releasedAt?: string | null;
  equipment: {
    id: string;
    name: string;
    category: string;
    serialNumber?: string | null;
    status: string;
  };
}

interface ScheduleNote {
  id: string;
  authorId?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
}

interface PatientInstruction {
  id: string;
  scheduleId: string;
  phase: 'BEFORE' | 'AFTER';
  doItems: string[];
  dontItems: string[];
  note: string | null;
  updatedAt: string;
  author: { id: string; name: string };
}

interface PrescriptionItem {
  id: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
}

interface Prescription {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  advice: string | null;
  issuedAt: string;
  doctor: { id: string; name: string };
  items: PrescriptionItem[];
}

interface PrescriptionRow {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

const EMPTY_INSTRUCTION_FORM = { doItems: '', dontItems: '', note: '' };
const EMPTY_PRESCRIPTION_ROW: PrescriptionRow = {
  medicineName: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
};

function splitLines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

interface Schedule {
  id: string;
  patientId: string;
  departmentId: string;
  otRoomId: string;
  surgeonId: string;
  procedure: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  status: ScheduleStatus;
  priority: SchedulePriority;
  clinicalNotes?: string | null;
  patient?: {
    id: string;
    patientCode: string;
    name?: string | null;
  } | null;
  department?: {
    id: string;
    name: string;
  } | null;
  otRoom?: {
    id: string;
    name: string;
    code: string;
  } | null;
  surgeon?: {
    id: string;
    name: string;
    email: string;
  } | null;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
  staff: ScheduleStaff[];
  confirmations: ScheduleConfirmation[];
  equipment: ScheduleEquipment[];
  notes: ScheduleNote[];
}

interface UserOption {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

interface EquipmentOption {
  id: string;
  name: string;
  category: string;
  serialNumber?: string | null;
  status: string;
}

const STAFF_ROLES: StaffRole[] = [
  'SURGEON',
  'NURSE',
  'ANESTHETIST',
  'TECHNICIAN',
  'OTHER',
];

function formatLabel(value: string) {
  return value.replaceAll('_', ' ');
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function ScheduleDetail({ scheduleId }: { scheduleId: string }) {
  const { data: session } = useSession();
  const toast = useToast();
  const isAdmin = session?.user?.role === 'ADMIN';
  const canManageSchedules = isAdmin || session?.user?.role === 'DOCTOR';
  const canManageNotes = isAdmin || session?.user?.role === 'DOCTOR';

  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [equipmentOptions, setEquipmentOptions] = useState<EquipmentOption[]>(
    [],
  );

  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedStaffRole, setSelectedStaffRole] =
    useState<StaffRole>('NURSE');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState('');

  const [noteContent, setNoteContent] = useState('');
  const [editingNote, setEditingNote] = useState<ScheduleNote | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState('');

  const [instructions, setInstructions] = useState<PatientInstruction[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const careFormsFilled = useRef(false);
  const [beforeForm, setBeforeForm] = useState(EMPTY_INSTRUCTION_FORM);
  const [afterForm, setAfterForm] = useState(EMPTY_INSTRUCTION_FORM);
  const [instructionSaving, setInstructionSaving] = useState<
    'BEFORE' | 'AFTER' | null
  >(null);
  const [rxRows, setRxRows] = useState<PrescriptionRow[]>([
    { ...EMPTY_PRESCRIPTION_ROW },
  ]);
  const [rxAdvice, setRxAdvice] = useState('');
  const [rxSaving, setRxSaving] = useState(false);
  const [rxError, setRxError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editOptionsLoaded, setEditOptionsLoaded] = useState(false);
  const [editOptionsLoading, setEditOptionsLoading] = useState(false);
  const [editOptionsError, setEditOptionsError] = useState('');
  const [patients, setPatients] = useState<SchedulePatientOption[]>([]);
  const [departments, setDepartments] = useState<ScheduleDepartmentOption[]>(
    [],
  );
  const [otRooms, setOtRooms] = useState<ScheduleRoomOption[]>([]);
  const [doctors, setDoctors] = useState<ScheduleDoctorOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  const loadSchedule = useCallback(async () => {
    const response = await apiClient.get<Schedule>(
      `/api/schedules/${scheduleId}`,
    );

    setSchedule(response);
  }, [scheduleId]);

  const loadCare = useCallback(async () => {
    try {
      const [instructionData, prescriptionData] = await Promise.all([
        apiClient.get<PatientInstruction[]>(
          `/api/schedules/${scheduleId}/instructions`,
        ),
        apiClient.get<Prescription[]>(
          `/api/schedules/${scheduleId}/prescriptions`,
        ),
      ]);

      const list = Array.isArray(instructionData) ? instructionData : [];
      setInstructions(list);
      setPrescriptions(
        Array.isArray(prescriptionData) ? prescriptionData : [],
      );

      // Fill the editors once from the saved notes; later refreshes keep
      // whatever the doctor is typing.
      if (!careFormsFilled.current) {
        careFormsFilled.current = true;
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
    } catch {
      // Keep the last good patient care details on screen
    }
  }, [scheduleId]);

  const refreshAfterMutation = async () => {
    try {
      await loadSchedule();

      if (canManageNotes) {
        await loadCare();
      }
    } catch (refreshError) {
      const msg = `The change was saved, but the schedule could not be refreshed: ${
        refreshError instanceof ApiClientError
          ? refreshError.message
          : 'Please reload this page.'
      }`;
      setError(msg);
      toast.error(msg);
    }
  };

  // Other staff can confirm or reject while this page is open
  useAutoRefresh(() => {
    if (actionLoading) return;
    void loadSchedule().catch(() => {
      // A failed background refresh keeps the last good view on screen
    });
  });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const requests: Promise<unknown>[] = [loadSchedule()];

        if (isAdmin) {
          requests.push(
            apiClient.get<UserOption[]>('/api/users'),
            apiClient.get<EquipmentOption[]>('/api/equipment'),
          );
        }

        if (canManageNotes) {
          requests.push(loadCare());
        }

        const results = await Promise.all(requests);

        if (cancelled || !isAdmin) {
          return;
        }

        setUsers((results[1] as UserOption[]) ?? []);
        setEquipmentOptions((results[2] as EquipmentOption[]) ?? []);
      } catch (loadError) {
        if (!cancelled) {
          const msg =
            loadError instanceof ApiClientError
              ? loadError.message
              : 'Failed to load schedule details.';
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [canManageNotes, isAdmin, loadCare, loadSchedule]);

  const availableStaff = useMemo(
    () =>
      users.filter(
        (user) =>
          user.status === 'ACTIVE' &&
          !schedule?.staff.some((staff) => staff.user.id === user.id),
      ),
    [schedule?.staff, users],
  );

  const availableEquipment = useMemo(
    () =>
      equipmentOptions.filter(
        (item) =>
          item.status === 'AVAILABLE' &&
          !schedule?.equipment.some(
            (assignment) =>
              assignment.equipmentId === item.id && !assignment.releasedAt,
          ),
      ),
    [equipmentOptions, schedule?.equipment],
  );

  const teamMembers = useMemo(() => {
    if (!schedule) return [];

    const byUserId = new Map<
      string,
      { userId: string; name: string; email: string; role: string }
    >();

    if (schedule.surgeon) {
      byUserId.set(schedule.surgeon.id, {
        userId: schedule.surgeon.id,
        name: schedule.surgeon.name,
        email: schedule.surgeon.email,
        role: 'SURGEON',
      });
    }

    for (const staff of schedule.staff) {
      if (!byUserId.has(staff.user.id)) {
        byUserId.set(staff.user.id, {
          userId: staff.user.id,
          name: staff.user.name,
          email: staff.user.email,
          role: staff.role,
        });
      }
    }

    return [...byUserId.values()].map((member) => ({
      ...member,
      confirmation:
        schedule.confirmations?.find(
          (confirmation) => confirmation.userId === member.userId,
        ) ?? null,
    }));
  }, [schedule]);

  const openEditSchedule = async () => {
    if (editOptionsLoaded) {
      setEditOpen(true);
      return;
    }

    setEditOptionsLoading(true);
    setEditOptionsError('');

    try {
      const [patientData, departmentData, roomData, doctorData] =
        await Promise.all([
          apiClient.get<SchedulePatientOption[]>('/api/patients'),
          apiClient.get<ScheduleDepartmentOption[]>('/api/departments'),
          apiClient.get<ScheduleRoomOption[]>('/api/ot-rooms'),
          apiClient.get<ScheduleDoctorOption[]>('/api/doctors'),
        ]);

      setPatients(patientData ?? []);
      setDepartments(departmentData ?? []);
      setOtRooms(roomData ?? []);
      setDoctors(doctorData ?? []);
      setEditOptionsLoaded(true);
      setEditOpen(true);
    } catch (optionsError) {
      setEditOptionsError(
        optionsError instanceof ApiClientError
          ? optionsError.message
          : 'Could not load the schedule options.',
      );
    } finally {
      setEditOptionsLoading(false);
    }
  };

  const handleAssignStaff = async () => {
    if (!selectedUserId) {
      return;
    }

    setActionLoading(true);
    setError('');

    try {
      await apiClient.post(`/api/schedules/${scheduleId}/staff`, {
        userId: selectedUserId,
        role: selectedStaffRole,
      });

      setSelectedUserId('');
      await refreshAfterMutation();
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to assign staff.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveStaff = async (staffId: string) => {
    setActionLoading(true);
    setError('');

    try {
      await apiClient.delete(`/api/schedules/${scheduleId}/staff/${staffId}`);

      await refreshAfterMutation();
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to remove staff.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignEquipment = async () => {
    if (!selectedEquipmentId) {
      return;
    }

    setActionLoading(true);
    setError('');

    try {
      await apiClient.post(`/api/schedules/${scheduleId}/equipment`, {
        equipmentId: selectedEquipmentId,
      });

      setSelectedEquipmentId('');
      await refreshAfterMutation();
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to assign equipment.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReleaseEquipment = async (assignmentId: string) => {
    setActionLoading(true);
    setError('');

    try {
      // Release is keyed by the assignment id, not the equipment id
      await apiClient.patch(
        `/api/schedules/${scheduleId}/equipment/${assignmentId}`,
        {},
      );

      await refreshAfterMutation();
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to release equipment.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddNote = async () => {
    const content = noteContent.trim();

    if (!content) {
      return;
    }

    setActionLoading(true);
    setError('');

    try {
      await apiClient.post(`/api/schedules/${scheduleId}/notes`, {
        content,
      });

      setNoteContent('');
      await refreshAfterMutation();
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to add note.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateNote = async () => {
    const content = editingNoteContent.trim();
    if (!editingNote || !content) return;

    setActionLoading(true);
    setError('');
    try {
      const updatedNote = await apiClient.patch<
        Pick<ScheduleNote, 'id' | 'content' | 'updatedAt'>
      >(`/api/schedules/${scheduleId}/notes/${editingNote.id}`, { content });

      setSchedule((current) =>
        current
          ? {
              ...current,
              notes: current.notes.map((note) =>
                note.id === updatedNote.id
                  ? {
                      ...note,
                      content: updatedNote.content,
                      updatedAt: updatedNote.updatedAt,
                    }
                  : note,
              ),
            }
          : current,
      );
      setEditingNote(null);
      setEditingNoteContent('');
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to update note.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveInstruction = async (phase: 'BEFORE' | 'AFTER') => {
    const form = phase === 'BEFORE' ? beforeForm : afterForm;
    const doItems = splitLines(form.doItems);
    const dontItems = splitLines(form.dontItems);
    const note = form.note.trim();

    if (doItems.length === 0 && dontItems.length === 0 && !note) {
      toast.error('Add at least one point or a note for the patient.');
      return;
    }

    setInstructionSaving(phase);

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
    } catch (actionError) {
      toast.error(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to save the patient instructions.',
      );
    } finally {
      setInstructionSaving(null);
    }
  };

  const updateRxRow = (
    index: number,
    key: keyof PrescriptionRow,
    value: string,
  ) => {
    setRxRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    );
  };

  const handleCreatePrescription = async () => {
    const items = rxRows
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
      setRxError('Add at least one medicine with dosage, frequency and duration.');
      return;
    }

    const complete = items.every(
      (row) =>
        row.medicineName && row.dosage && row.frequency && row.duration,
    );

    if (!complete) {
      setRxError('Fill the medicine name, dosage, frequency and duration.');
      return;
    }

    setRxSaving(true);
    setRxError('');

    try {
      const saved = await apiClient.post<Prescription>(
        `/api/schedules/${scheduleId}/prescriptions`,
        { advice: rxAdvice.trim() || null, items },
      );

      setPrescriptions((current) => [saved, ...current]);
      setRxRows([{ ...EMPTY_PRESCRIPTION_ROW }]);
      setRxAdvice('');
      toast.success('Prescription saved.');
    } catch (actionError) {
      setRxError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to save the prescription.',
      );
    } finally {
      setRxSaving(false);
    }
  };

  const handlePrescriptionStatus = async (
    prescriptionId: string,
    status: 'COMPLETED' | 'CANCELLED',
  ) => {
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
    } catch (actionError) {
      toast.error(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to update the prescription.',
      );
    }
  };

  const handleDeleteNote = async (note: ScheduleNote) => {
    if (
      !window.confirm(
        'Delete this schedule note? This action cannot be undone.',
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError('');
    try {
      await apiClient.delete(`/api/schedules/${scheduleId}/notes/${note.id}`);
      setSchedule((current) =>
        current
          ? {
              ...current,
              notes: current.notes.filter((item) => item.id !== note.id),
            }
          : current,
      );
      if (editingNote?.id === note.id) {
        setEditingNote(null);
        setEditingNoteContent('');
      }
    } catch (actionError) {
      setError(
        actionError instanceof ApiClientError
          ? actionError.message
          : 'Failed to delete note.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error && !schedule) {
    return (
      <div className="space-y-3">
        <ErrorState message={error} />
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="text-primary text-sm font-medium underline underline-offset-4"
        >
          Reload schedule
        </button>
      </div>
    );
  }

  if (!schedule) {
    return (
      <EmptyState
        title="Schedule not found"
        description="The requested schedule could not be loaded."
      />
    );
  }

  const confirmationsByUser = new Map(
    (schedule.confirmations ?? []).map((confirmation) => [
      confirmation.userId,
      confirmation,
    ]),
  );
  const confirmationFor = (userId: string) =>
    confirmationsByUser.get(userId) ?? null;
  const currentUserId = session?.user?.id;
  const currentTeamMember = teamMembers.find(
    (member) => member.userId === currentUserId,
  );
  const myConfirmationStatus: ConfirmationStatus =
    currentTeamMember?.confirmation?.status ?? 'PENDING';
  const selectedEquipment =
    availableEquipment.find((item) => item.id === selectedEquipmentId) ?? null;
  const isTerminalCase =
    schedule.status === 'COMPLETED' || schedule.status === 'CANCELLED';
  const confirmationSummary = {
    confirmed: teamMembers.filter(
      (member) => member.confirmation?.status === 'CONFIRMED',
    ).length,
    rejected: teamMembers.filter(
      (member) => member.confirmation?.status === 'REJECTED',
    ).length,
    pending: teamMembers.filter(
      (member) =>
        !member.confirmation ||
        member.confirmation.status === 'PENDING',
    ).length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/schedules"
          className="text-ink-muted hover:text-ink inline-flex items-center gap-1.5 text-[12.5px] font-medium"
        >
          <span aria-hidden="true">←</span>
          Theatre schedule
        </Link>
        <span className="text-ink-subtle text-[11px] tabular-nums">
          Case {schedule.id.slice(0, 8).toUpperCase()}
        </span>
      </div>

      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[18px] px-5 pt-5 pb-5 text-white sm:px-6">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_100%]"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-white/50">
            <p>Theatre case</p>
            <span className="h-px w-5 bg-white/25" aria-hidden="true" />
            <span>
              {schedule.otRoom?.code ?? 'OT'} ·{' '}
              {formatDate(schedule.scheduledDate)}
            </span>
          </div>

          <h1 className="mt-3 max-w-[24ch] text-[clamp(1.8rem,3vw,2.45rem)] leading-[1.03] font-semibold tracking-[-0.03em] text-white">
            {schedule.procedure}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <ScheduleStatusBadge status={schedule.status} />
            <SchedulePriorityBadge priority={schedule.priority} />
            <span className="text-[12px] text-white/55">
              {schedule.patient?.name ??
                schedule.patient?.patientCode ??
                'Patient'}
            </span>
          </div>

          <div className="mt-5 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                term: 'Date',
                value: formatDate(schedule.scheduledDate),
              },
              {
                term: 'Theatre time',
                value: `${formatDateTime(schedule.startTime)} — ${formatDateTime(schedule.endTime)}`,
              },
              {
                term: 'Location',
                value: schedule.otRoom
                  ? `${schedule.otRoom.name} · ${schedule.otRoom.code}`
                  : 'Theatre not assigned',
              },
            ].map((item) => (
              <div key={item.term}>
                <p className="text-[11px] text-white/50">
                  {item.term}
                </p>
                <p className="mt-1.5 text-[13px] leading-snug font-medium text-white/90">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </header>

      {error ? (
        <p
          role="alert"
          className="border-danger-border bg-danger-soft text-danger rounded-[var(--radius-control)] border px-4 py-2.5 text-[12.5px]"
        >
          {error}
        </p>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          {currentTeamMember && !isTerminalCase ? (
            <section
              className="panel overflow-hidden"
              aria-labelledby="your-availability-title"
            >
              <div className="border-rule-soft flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
                <div>
                  <h2
                    id="your-availability-title"
                    className="text-ink text-[13px] font-semibold"
                  >
                    Your availability
                  </h2>
                  <p className="text-ink-muted mt-0.5 text-[12px]">
                    Confirm you can attend this case, or tell the admin team you
                    cannot.
                  </p>
                </div>
                <ConfirmationStatusPill status={myConfirmationStatus} />
              </div>
              <div className="space-y-3 px-4 py-4 sm:px-5">
                <p className="text-ink-secondary text-[12.5px] leading-relaxed">
                  You are assigned as {formatLabel(currentTeamMember.role)}.
                  Your answer is visible to the administrator.{' '}
                  {currentTeamMember.confirmation?.respondedAt
                    ? `Last response: ${formatDateTime(currentTeamMember.confirmation.respondedAt)}.`
                    : 'No response recorded yet.'}
                </p>
                {currentTeamMember.confirmation?.status === 'REJECTED' &&
                currentTeamMember.confirmation.note ? (
                  <p className="text-danger text-[12px]">
                    Reason: {currentTeamMember.confirmation.note}
                  </p>
                ) : null}
                <ScheduleConfirmationActions
                  scheduleId={schedule.id}
                  scheduleLabel={schedule.procedure}
                  status={myConfirmationStatus}
                  onUpdated={() => void refreshAfterMutation()}
                />
              </div>
            </section>
          ) : null}

          <section
            className="panel overflow-hidden"
            aria-labelledby="case-facts-title"
          >
            <div className="border-rule-soft flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3 sm:px-5">
              <div>
                <h2
                  id="case-facts-title"
                  className="text-ink text-[13px] font-semibold"
                >
                  Case facts
                </h2>
                                  <p className="text-ink-muted mt-0.5 text-[12px]">
                    The recorded identity, assignment and timing of this case.
                  </p>
              </div>
                              <span className="text-ink-subtle text-[11px] tabular-nums">
                  {schedule.otRoom?.code ?? 'OT'}
                </span>
            </div>

            <dl className="divide-rule-soft grid divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {[
                {
                  term: 'Patient',
                  value:
                    schedule.patient?.name ??
                    schedule.patient?.patientCode ??
                    'Unassigned',
                  meta: schedule.patient?.patientCode,
                },
                {
                  term: 'Surgeon',
                  value:
                    schedule.surgeon?.name ?? schedule.surgeon?.email ?? '—',
                  meta: schedule.surgeon?.email,
                },
                {
                  term: 'Department',
                  value: schedule.department?.name ?? '—',
                },
                {
                  term: 'Theatre',
                  value: schedule.otRoom
                    ? `${schedule.otRoom.name} (${schedule.otRoom.code})`
                    : '—',
                  href: schedule.otRoom ? '/ot-rooms' : undefined,
                },
                {
                  term: 'Scheduled start',
                  value: formatDateTime(schedule.startTime),
                },
                {
                  term: 'Scheduled end',
                  value: formatDateTime(schedule.endTime),
                },
              ].map((row) => (
                <div key={row.term} className="min-w-0 px-4 py-3 sm:px-5">
                  <dt className="text-ink-secondary text-[11.5px] font-medium">
                    {row.term}
                  </dt>
                  <dd className="text-ink mt-1 text-[13.5px] font-medium break-words">
                    {row.href ? (
                      <Link
                        href={row.href}
                        className="text-primary hover:underline"
                      >
                        {row.value}
                      </Link>
                    ) : (
                      row.value
                    )}
                  </dd>
                  {row.meta && row.meta !== row.value ? (
                    <dd className="text-ink-subtle mt-0.5 truncate text-[11px]">
                      {row.meta}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </section>

          {isAdmin || session?.user?.role === 'DOCTOR' ? (
            <section
              className="panel overflow-hidden"
              aria-labelledby="clinical-notes-title"
            >
              <div className="border-rule-soft flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
                <div>
                  <h2
                    id="clinical-notes-title"
                    className="text-ink text-[13px] font-semibold"
                  >
                    Clinical notes
                  </h2>
                  <p className="text-ink-muted mt-0.5 text-[12px]">
                    The recorded clinical context for this procedure.
                  </p>
                </div>
                <span className="bg-danger-soft text-danger rounded-full px-2 py-0.5 text-[10.5px] font-semibold">
                  Restricted
                </span>
              </div>
              <p className="text-ink-secondary px-4 py-4 text-[13px] leading-[1.8] whitespace-pre-wrap sm:px-5">
                {schedule.clinicalNotes || 'No clinical notes recorded.'}
              </p>
            </section>
          ) : null}

          <section
            className="panel overflow-hidden"
            aria-labelledby="schedule-notes-title"
          >
            <div className="border-rule-soft flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3 sm:px-5">
              <div>
                <h2
                  id="schedule-notes-title"
                  className="text-ink text-[13px] font-semibold"
                >
                  Case notes
                </h2>
                                  <p className="text-ink-muted mt-0.5 text-[12px]">
                    Operational notes attached to this schedule.
                  </p>
              </div>
              <span className="text-ink-subtle text-[11px]">
                {schedule.notes.length} on file
              </span>
            </div>

            {schedule.notes.length === 0 ? (
              <p className="text-ink-muted px-4 py-5 text-[12px] sm:px-5">
                No notes added yet.
              </p>
            ) : (
              <ol className="divide-rule-soft divide-y">
                {schedule.notes.map((note) => (
                  <li key={note.id} className="px-4 py-4 sm:px-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-ink text-[12px] font-semibold">
                        {note.author.name}
                      </p>
                      <p className="text-ink-subtle text-[11px] tabular-nums">
                        {formatDateTime(note.createdAt)}
                      </p>
                    </div>

                    {editingNote?.id === note.id ? (
                      <div className="mt-3 space-y-2">
                        <textarea
                          value={editingNoteContent}
                          onChange={(event) =>
                            setEditingNoteContent(event.target.value)
                          }
                          rows={3}
                          maxLength={5000}
                          disabled={actionLoading}
                          aria-label="Edit case note"
                          className="control text-ink h-auto min-h-24 w-full resize-y px-3 py-2 text-[12.5px] outline-none disabled:opacity-50"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => {
                              setEditingNote(null);
                              setEditingNoteContent('');
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={
                              !editingNoteContent.trim() || actionLoading
                            }
                            onClick={() => void handleUpdateNote()}
                          >
                            Save note
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-ink-secondary mt-2 text-[12.5px] leading-relaxed whitespace-pre-wrap">
                        {note.content}
                      </p>
                    )}

                    {canManageNotes &&
                    note.author.id === session?.user?.id &&
                    editingNote?.id !== note.id ? (
                      <div className="mt-2 flex gap-3">
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => {
                            setEditingNote(note);
                            setEditingNoteContent(note.content);
                          }}
                          className="text-primary text-[11.5px] font-semibold disabled:opacity-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => void handleDeleteNote(note)}
                          className="text-danger text-[11.5px] font-semibold disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}

            {canManageNotes ? (
              <div className="border-rule-soft space-y-2 border-t px-4 py-4 sm:px-5">
                <label
                  htmlFor="case-note"
                  className="text-ink-secondary block text-[12px] font-semibold"
                >
                  Add a note
                </label>
                <textarea
                  id="case-note"
                  value={noteContent}
                  onChange={(event) => setNoteContent(event.target.value)}
                  rows={3}
                  maxLength={5000}
                  placeholder="Clinical or operational context for this case."
                  className="control text-ink placeholder:text-ink-subtle h-auto min-h-20 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    disabled={!noteContent.trim() || actionLoading}
                    onClick={() => void handleAddNote()}
                  >
                    Add note
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          {canManageNotes ? (
            <>
              <section
                className="panel overflow-hidden"
                aria-labelledby="patient-instructions-title"
              >
                <div className="border-rule-soft border-b px-4 py-3 sm:px-5">
                  <h2
                    id="patient-instructions-title"
                    className="text-ink text-[13px] font-semibold"
                  >
                    Patient instructions
                  </h2>
                  <p className="text-ink-muted mt-0.5 text-[12px]">
                    What the patient should do and not do before and after
                    this visit. One point per line.
                  </p>
                </div>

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
                          <h3 className="text-ink text-[12.5px] font-semibold">
                            {title}
                          </h3>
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
                            disabled={instructionSaving !== null}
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
                            disabled={instructionSaving !== null}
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
                            disabled={instructionSaving !== null}
                            className="control text-ink h-auto min-h-14 w-full resize-y px-3 py-2 text-[12.5px] outline-none disabled:opacity-60"
                          />
                        </label>
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            disabled={instructionSaving !== null}
                            isLoading={instructionSaving === phase}
                            loadingLabel="Saving"
                            onClick={() => void handleSaveInstruction(phase)}
                          >
                            Save {phase === 'BEFORE' ? 'before' : 'after'} notes
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section
                className="panel overflow-hidden"
                aria-labelledby="prescriptions-title"
              >
                <div className="border-rule-soft flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
                  <div>
                    <h2
                      id="prescriptions-title"
                      className="text-ink text-[13px] font-semibold"
                    >
                      Prescription
                    </h2>
                    <p className="text-ink-muted mt-0.5 text-[12px]">
                      Medicines the patient can see on their portal.
                    </p>
                  </div>
                  <span className="text-ink-subtle text-[11px]">
                    {prescriptions.length} issued
                  </span>
                </div>

                {prescriptions.length > 0 ? (
                  <ol className="divide-rule-soft divide-y border-b">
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
                                    void handlePrescriptionStatus(
                                      prescription.id,
                                      'COMPLETED',
                                    )
                                  }
                                  className="text-primary text-[11px] font-semibold hover:underline"
                                >
                                  Complete
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handlePrescriptionStatus(
                                      prescription.id,
                                      'CANCELLED',
                                    )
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
                              · {item.dosage} · {item.frequency} ·{' '}
                              {item.duration}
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
                ) : null}

                <div className="space-y-3 px-4 py-4 sm:px-5">
                  <p className="text-ink-secondary text-[12px] font-semibold">
                    Add a prescription
                  </p>
                  {rxRows.map((row, index) => (
                    <div
                      key={index}
                      className="border-rule-soft bg-surface-subtle space-y-2 rounded-[10px] border p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ink-subtle text-[10.5px] font-semibold uppercase">
                          Medicine {index + 1}
                        </span>
                        {rxRows.length > 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setRxRows((current) =>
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
                            updateRxRow(index, 'medicineName', event.target.value)
                          }
                          placeholder="Medicine name"
                          aria-label={`Medicine ${index + 1} name`}
                          className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                        />
                        <input
                          value={row.dosage}
                          onChange={(event) =>
                            updateRxRow(index, 'dosage', event.target.value)
                          }
                          placeholder="Dosage (e.g. 500 mg)"
                          aria-label={`Medicine ${index + 1} dosage`}
                          className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                        />
                        <input
                          value={row.frequency}
                          onChange={(event) =>
                            updateRxRow(index, 'frequency', event.target.value)
                          }
                          placeholder="Frequency (e.g. twice a day)"
                          aria-label={`Medicine ${index + 1} frequency`}
                          className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                        />
                        <input
                          value={row.duration}
                          onChange={(event) =>
                            updateRxRow(index, 'duration', event.target.value)
                          }
                          placeholder="Duration (e.g. 5 days)"
                          aria-label={`Medicine ${index + 1} duration`}
                          className="control text-ink placeholder:text-ink-subtle h-9 px-2.5 text-[12px] outline-none"
                        />
                      </div>
                      <input
                        value={row.instructions}
                        onChange={(event) =>
                          updateRxRow(index, 'instructions', event.target.value)
                        }
                        placeholder="Timing or note (e.g. after food)"
                        aria-label={`Medicine ${index + 1} instructions`}
                        className="control text-ink placeholder:text-ink-subtle h-9 w-full px-2.5 text-[12px] outline-none"
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setRxRows((current) => [
                        ...current,
                        { ...EMPTY_PRESCRIPTION_ROW },
                      ])
                    }
                    className="text-primary text-[11.5px] font-semibold hover:underline"
                  >
                    + Add another medicine
                  </button>

                  <label className="block">
                    <span className="text-ink-secondary mb-1 block text-[11.5px] font-semibold">
                      Advice (optional)
                    </span>
                    <textarea
                      value={rxAdvice}
                      onChange={(event) => setRxAdvice(event.target.value)}
                      rows={2}
                      maxLength={2000}
                      className="control text-ink h-auto min-h-14 w-full resize-y px-3 py-2 text-[12.5px] outline-none"
                    />
                  </label>
                  {rxError ? (
                    <p role="alert" className="text-danger text-[11.5px]">
                      {rxError}
                    </p>
                  ) : null}
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      disabled={rxSaving}
                      isLoading={rxSaving}
                      loadingLabel="Saving prescription"
                      onClick={() => void handleCreatePrescription()}
                    >
                      Save prescription
                    </Button>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>

        <aside className="min-w-0 space-y-4">
          {canManageSchedules ? (
            <section
              className="panel overflow-hidden"
              aria-labelledby="case-controls-title"
            >
              <div className="border-rule-soft border-b px-4 py-3">
                <h2
                  id="case-controls-title"
                  className="text-ink text-[13px] font-semibold"
                >
                  Case controls
                </h2>
                <p className="text-ink-muted mt-0.5 text-[12px]">
                  Change the record or move the case through its lifecycle.
                </p>
              </div>
              <div className="space-y-3 px-4 py-4">
                {schedule.status !== 'COMPLETED' &&
                schedule.status !== 'CANCELLED' ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isLoading={editOptionsLoading}
                    loadingLabel="Loading schedule options"
                    onClick={() => void openEditSchedule()}
                    className="w-full"
                  >
                    <PencilSimple size={13} aria-hidden="true" />
                    Edit schedule
                  </Button>
                ) : null}

                {editOptionsError ? (
                  <p role="alert" className="text-danger text-[11.5px]">
                    {editOptionsError}
                  </p>
                ) : null}

                <ScheduleStatusActions
                  bare
                  scheduleId={schedule.id}
                  scheduleLabel={schedule.procedure}
                  currentStatus={schedule.status}
                  onStatusUpdated={(_scheduleId, status) => {
                    setSchedule((current) =>
                      current ? { ...current, status } : current,
                    );
                    void refreshAfterMutation();
                  }}
                />
              </div>
            </section>
          ) : null}

          <section
            className="panel overflow-hidden"
            aria-labelledby="theatre-team-title"
          >
            <div className="border-rule-soft flex items-baseline justify-between gap-2 border-b px-4 py-3">
              <div>
                <h2
                  id="theatre-team-title"
                  className="text-ink text-[13px] font-semibold"
                >
                  Theatre team
                </h2>
                <p className="text-ink-muted mt-0.5 text-[11.5px]">
                  {teamMembers.length} assigned · {confirmationSummary.confirmed}{' '}
                  confirmed · {confirmationSummary.rejected} unavailable ·{' '}
                  {confirmationSummary.pending} pending
                </p>
              </div>
            </div>

            {teamMembers.length === 0 ? (
              <p className="text-ink-muted px-4 py-4 text-[12px]">
                No staff assigned.
              </p>
            ) : (
              <ul className="divide-rule-soft divide-y">
                {schedule.surgeon ? (
                  <li className="flex items-start justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-ink truncate text-[12.5px] font-medium">
                        {schedule.surgeon.name}
                      </p>
                      <p className="text-ink-subtle mt-0.5 truncate text-[11px]">
                        Surgeon · {schedule.surgeon.email}
                      </p>
                      {confirmationFor(schedule.surgeon.id)?.status ===
                        'REJECTED' &&
                      confirmationFor(schedule.surgeon.id)?.note ? (
                        <p className="text-danger mt-0.5 text-[11px]">
                          Reason: {confirmationFor(schedule.surgeon.id)?.note}
                        </p>
                      ) : null}
                      <p className="text-ink-subtle mt-0.5 text-[10.5px]">
                        {confirmationFor(schedule.surgeon.id)?.respondedAt
                          ? `Responded ${formatDateTime(
                              confirmationFor(schedule.surgeon.id)
                                ?.respondedAt as string,
                            )}`
                          : 'Awaiting confirmation'}
                      </p>
                    </div>
                    <ConfirmationStatusPill
                      status={
                        confirmationFor(schedule.surgeon.id)?.status ??
                        'PENDING'
                      }
                    />
                  </li>
                ) : null}

                {schedule.staff.map((staff) => {
                  const confirmation = confirmationFor(staff.user.id);

                  return (
                    <li
                      key={staff.id}
                      className="flex items-start justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-ink truncate text-[12.5px] font-medium">
                          {staff.user.name}
                        </p>
                        <p className="text-ink-subtle mt-0.5 truncate text-[11px]">
                          {formatLabel(staff.role)} · {staff.user.email}
                        </p>
                        {confirmation?.status === 'REJECTED' &&
                        confirmation.note ? (
                          <p className="text-danger mt-0.5 text-[11px]">
                            Reason: {confirmation.note}
                          </p>
                        ) : null}
                        <p className="text-ink-subtle mt-0.5 text-[10.5px]">
                          {confirmation?.respondedAt
                            ? `Responded ${formatDateTime(
                                confirmation.respondedAt,
                              )}`
                            : 'Awaiting confirmation'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <ConfirmationStatusPill
                          status={confirmation?.status ?? 'PENDING'}
                        />
                        {isAdmin ? (
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => void handleRemoveStaff(staff.id)}
                            className="text-danger text-[11.5px] font-semibold disabled:opacity-50"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {isAdmin ? (
              <div className="border-rule-soft space-y-2 border-t px-4 py-3">
                <label className="block">
                  <span className="sr-only">Staff member</span>
                  <select
                    value={selectedUserId}
                    onChange={(event) => setSelectedUserId(event.target.value)}
                    className="control text-ink h-9 w-full px-2.5 text-[11.5px] outline-none"
                  >
                    <option value="">Select staff</option>
                    {availableStaff.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Staff role</span>
                    <select
                      value={selectedStaffRole}
                      onChange={(event) =>
                        setSelectedStaffRole(event.target.value as StaffRole)
                      }
                      className="control text-ink h-9 w-full px-2.5 text-[11.5px] outline-none"
                    >
                      {STAFF_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {formatLabel(role)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!selectedUserId || actionLoading}
                    onClick={() => void handleAssignStaff()}
                  >
                    Assign
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          <section
            className="panel overflow-hidden"
            aria-labelledby="case-equipment-title"
          >
            <div className="border-rule-soft flex items-start justify-between gap-3 border-b px-4 py-3">
              <div>
                <h2
                  id="case-equipment-title"
                  className="text-ink text-[13px] font-semibold"
                >
                  Equipment
                </h2>
                <p className="text-ink-muted mt-0.5 text-[11.5px]">
                  {schedule.equipment.filter((item) => !item.releasedAt).length}{' '}
                  active assignments
                </p>
              </div>
              <Link
                href="/equipment"
                className="text-primary shrink-0 text-[11.5px] font-semibold hover:underline"
              >
                Register →
              </Link>
            </div>

            {schedule.equipment.length === 0 ? (
              <p className="text-ink-muted px-4 py-4 text-[12px]">
                No equipment assigned.
              </p>
            ) : (
              <ul className="divide-rule-soft divide-y">
                {schedule.equipment.map((assignment) => (
                  <li
                    key={assignment.id}
                    className="flex items-start justify-between gap-3 px-4 py-2.5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <EquipmentVisual
                        name={assignment.equipment.name}
                        category={assignment.equipment.category}
                        variant="thumb"
                        className="border-rule h-12 w-16 shrink-0 rounded-[10px] border"
                      />
                      <div className="min-w-0">
                        <p className="text-ink truncate text-[12.5px] font-medium">
                          {assignment.equipment.name}
                        </p>
                        <p className="text-ink-subtle mt-0.5 text-[11px]">
                          {assignment.equipment.category}
                          {assignment.equipment.serialNumber
                            ? ` · ${assignment.equipment.serialNumber}`
                            : ''}
                        </p>
                        <p className="text-ink-subtle mt-0.5 text-[11px]">
                          {assignment.releasedAt
                            ? `Released ${formatDateTime(assignment.releasedAt)}`
                            : `Assigned ${formatDateTime(assignment.assignedAt)}`}
                        </p>
                      </div>
                    </div>

                    {isAdmin && !assignment.releasedAt ? (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() =>
                          void handleReleaseEquipment(assignment.id)
                        }
                        className="text-danger shrink-0 text-[11.5px] font-semibold disabled:opacity-50"
                      >
                        Release
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}

            {isAdmin ? (
              <>
                {selectedEquipment ? (
                  <div className="border-rule-soft flex items-center gap-2.5 border-t px-4 py-2.5">
                    <EquipmentVisual
                      name={selectedEquipment.name}
                      category={selectedEquipment.category}
                      variant="thumb"
                      className="border-rule h-10 w-14 shrink-0 rounded-[8px] border"
                    />
                    <div className="min-w-0">
                      <p className="text-ink truncate text-[12px] font-medium">
                        {selectedEquipment.name}
                      </p>
                      <p className="text-ink-subtle truncate text-[11px]">
                        {selectedEquipment.category}
                      </p>
                    </div>
                  </div>
                ) : null}
                <div className="border-rule-soft flex gap-2 border-t px-4 py-3">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Available equipment</span>
                    <select
                      value={selectedEquipmentId}
                      onChange={(event) =>
                        setSelectedEquipmentId(event.target.value)
                      }
                      className="control text-ink h-9 w-full px-2.5 text-[11.5px] outline-none"
                    >
                      <option value="">Select equipment</option>
                      {availableEquipment.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} · {item.category}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!selectedEquipmentId || actionLoading}
                    onClick={() => void handleAssignEquipment()}
                  >
                    Assign
                  </Button>
                </div>
              </>
            ) : null}
          </section>
        </aside>
      </div>

      <ScheduleForm
        initialSchedule={schedule}
        defaultDate={schedule.scheduledDate.slice(0, 10)}
        patients={patients}
        departments={departments}
        otRooms={otRooms}
        doctors={doctors}
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSuccess={() => {
          setEditOpen(false);
          void refreshAfterMutation();
        }}
      />
    </div>
  );
}
