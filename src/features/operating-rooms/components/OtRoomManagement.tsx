'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ArrowClockwise, Plus } from '@phosphor-icons/react';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { ROOM_STATUS } from '@/lib/operational-status';

import { apiClient, ApiClientError } from '@/lib/api/client';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { useToast } from '@/components/ui/ToastProvider';

type OTRoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'DISABLED';

interface OTRoom {
  id: string;
  name: string;
  code: string;
  capacity?: number | null;
  status: OTRoomStatus;
  isActive: boolean;
  department?: {
    id: string;
    name: string;
  } | null;
  updatedAt?: string | null;
}

interface RoomSchedule {
  id: string;
  roomId?: string | null;
  otRoom?: { name?: string | null; code?: string | null } | null;
  procedure?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status?: string | null;
  priority?: string | null;
  updatedAt?: string | null;
  surgeon?: { id?: string | null; name?: string | null } | null;
}

// One distinct colour per doctor so each timeline block names its owner.
const DOCTOR_COLORS = [
  '#2563EB',
  '#0D9488',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#16A34A',
  '#DC2626',
  '#4F46E5',
  '#0EA5E9',
  '#9333EA',
];

interface DepartmentOption {
  id: string;
  name: string;
}

interface OTRoomForm {
  name: string;
  code: string;
  departmentId: string;
  capacity: string;
}

const EMPTY_FORM: OTRoomForm = {
  name: '',
  code: '',
  departmentId: '',
  capacity: '',
};

const STATUS_OPTIONS: OTRoomStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'MAINTENANCE',
  'DISABLED',
];

function statusLabel(status: OTRoomStatus) {
  return ROOM_STATUS[status].label;
}


export function OTRoomManagement() {
  const { data: session } = useSession();
  const toast = useToast();
  const isAdmin = session?.user?.role === 'ADMIN';
  const [rooms, setRooms] = useState<OTRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingRoomId, setUpdatingRoomId] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [departmentError, setDepartmentError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState<OTRoom | null>(null);
  const [form, setForm] = useState<OTRoomForm>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [schedules, setSchedules] = useState<RoomSchedule[]>([]);
  const [nowTs, setNowTs] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const tick = () => setNowTs(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 60_000);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  const loadRooms = useCallback(async (silent = false) => {
    try {
      const response = await apiClient.get<OTRoom[]>('/api/ot-rooms');
      setRooms(response ?? []);
      setError('');
      setLastUpdated(Date.now());
    } catch (error) {
      if (!silent) {
        setError(
          error instanceof ApiClientError
            ? error.message
            : 'Failed to load operating theatre rooms.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Occupancy comes from the schedule record; a failed request keeps the last view
  const loadSchedules = useCallback(async () => {
    try {
      const response = await apiClient.get<RoomSchedule[]>('/api/schedules');
      setSchedules(response ?? []);
      setLastUpdated(Date.now());
    } catch {
      // Keep the last good view on screen
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      try {
        const roomsResponse = await apiClient.get<OTRoom[]>('/api/ot-rooms');
        if (cancelled) return;
        setRooms(roomsResponse ?? []);
      } catch (error) {
        if (cancelled) return;
        setError(
          error instanceof ApiClientError
            ? error.message
            : 'Failed to load operating theatre rooms.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }

      try {
        const schedulesResponse = await apiClient.get<RoomSchedule[]>('/api/schedules');
        if (cancelled) return;
        setSchedules(schedulesResponse ?? []);
      } catch {
        // Occupancy shows as unknown when the schedule request fails
      }

      if (!cancelled) setLastUpdated(Date.now());
    }

    void initialLoad();

    return () => {
      cancelled = true;
    };
  }, []);

  // Room status and case timing change during the day, so re-read them quietly
  useAutoRefresh(() => {
    void loadRooms(true);
    void loadSchedules();
  });

  const handleManualRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadRooms(true), loadSchedules()]);
    } finally {
      setRefreshing(false);
    }
  }, [loadRooms, loadSchedules]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;

    apiClient
      .get<DepartmentOption[]>('/api/departments')
      .then((response) => {
        if (!cancelled) setDepartments(response);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const msg =
            error instanceof ApiClientError
              ? error.message
              : 'Failed to load departments.';
          setDepartmentError(msg);
          toast.error(msg);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  function openCreateForm() {
    setEditingRoom(null);
    setForm({ ...EMPTY_FORM });
    setFormError('');
    setShowForm(true);
  }

  function openEditForm(room: OTRoom) {
    setEditingRoom(room);
    setForm({
      name: room.name,
      code: room.code,
      departmentId: room.department?.id ?? '',
      capacity: room.capacity?.toString() ?? '',
    });
    setFormError('');
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError('');

    const capacity = form.capacity ? Number(form.capacity) : undefined;
    const payload = editingRoom
      ? {
          name: form.name.trim(),
          departmentId: form.departmentId,
          capacity: capacity ?? null,
        }
      : {
          name: form.name.trim(),
          code: form.code.trim(),
          departmentId: form.departmentId,
          ...(capacity !== undefined ? { capacity } : {}),
        };

    try {
      const room = editingRoom
        ? await apiClient.patch<OTRoom>(
            `/api/ot-rooms/${editingRoom.id}`,
            payload,
          )
        : await apiClient.post<OTRoom>('/api/ot-rooms', payload);
      setRooms((current) =>
        editingRoom
          ? current.map((item) =>
              item.id === room.id ? { ...item, ...room } : item,
            )
          : [room, ...current],
      );
      setShowForm(false);
      setEditingRoom(null);
      setForm({ ...EMPTY_FORM });
      toast.success(editingRoom ? 'Operating theatre updated.' : 'Operating theatre created.');
    } catch (submitError) {
      const msg =
        submitError instanceof ApiClientError
          ? submitError.message
          : `Failed to ${editingRoom ? 'update' : 'create'} operating theatre.`;
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(roomId: string, status: OTRoomStatus) {
    try {
      setUpdatingRoomId(roomId);
      setError('');

      const response = await apiClient.patch<OTRoom>(
        `/api/ot-rooms/${roomId}/status`,
        { status },
      );

      setRooms((currentRooms) =>
        currentRooms.map((room) =>
          room.id === roomId ? { ...room, ...response } : room,
        ),
      );
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : 'Failed to update operating theatre status.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUpdatingRoomId(null);
    }
  }

  async function handleActiveChange(room: OTRoom) {
    const isActive = !room.isActive;
    const action = isActive ? 'reactivate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${action} "${room.name}"?`)) {
      return;
    }

    setUpdatingRoomId(room.id);
    setError('');
    try {
      const response = await apiClient.patch<OTRoom>(
        `/api/ot-rooms/${room.id}/active`,
        { isActive },
      );
      setRooms((currentRooms) =>
        currentRooms.map((current) =>
          current.id === room.id ? { ...current, ...response } : current,
        ),
      );
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : `Failed to ${action} operating theatre.`;
      setError(msg);
      toast.error(msg);
    } finally {
      setUpdatingRoomId(null);
    }
  }

  if (loading) {
    return <LoadingState />;
  }

  if (error && rooms.length === 0) {
    return <ErrorState message={error} />;
  }

  const statusToneClass: Record<OTRoomStatus, string> = {
    AVAILABLE: ROOM_STATUS.AVAILABLE.dot,
    OCCUPIED: ROOM_STATUS.OCCUPIED.dot,
    MAINTENANCE: ROOM_STATUS.MAINTENANCE.dot,
    DISABLED: ROOM_STATUS.DISABLED.dot,
  };

  const statusSoft: Record<OTRoomStatus, string> = {
    AVAILABLE: `${ROOM_STATUS.AVAILABLE.soft} ${ROOM_STATUS.AVAILABLE.text}`,
    OCCUPIED: `${ROOM_STATUS.OCCUPIED.soft} ${ROOM_STATUS.OCCUPIED.text}`,
    MAINTENANCE: `${ROOM_STATUS.MAINTENANCE.soft} ${ROOM_STATUS.MAINTENANCE.text}`,
    DISABLED: `${ROOM_STATUS.DISABLED.soft} ${ROOM_STATUS.DISABLED.text}`,
  };

  const readiness = (['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'DISABLED'] as OTRoomStatus[]).map(
    (key) => ({
      key,
      count: rooms.filter((room) => room.status === key).length,
      tone: statusToneClass[key],
    }),
  );

  const selected = rooms.find((room) => room.id === selectedRoomId) ?? rooms[0] ?? null;

  // Theatre is matched by code, not by an id the payload does not carry
  const casesFor = (room: OTRoom) =>
    schedules.filter(
      (item) =>
        item.status !== 'CANCELLED' &&
        (item.otRoom?.code === room.code || item.roomId === room.id),
    );

  const currentFor = (room: OTRoom) => {
    const now = nowTs;
    if (!now) return null;

    return (
      casesFor(room).find((item) => {
        if (!item.startTime || !item.endTime) return false;
        const start = new Date(item.startTime).getTime();
        const end = new Date(item.endTime).getTime();
        return start <= now && now <= end;
      }) ?? null
    );
  };

  const minutesOf = (value?: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.getHours() * 60 + date.getMinutes();
  };

  // The timeline runs across the booked day, at least 07:00–19:00.
  const DAY_START = 7 * 60;
  const DAY_END = 19 * 60;

  const timelineCases = schedules.filter(
    (item) =>
      item.status !== 'CANCELLED' &&
      minutesOf(item.startTime) !== null &&
      minutesOf(item.endTime) !== null,
  );

  const axisStart = Math.max(
    0,
    Math.min(
      DAY_START,
      ...timelineCases.map((item) => Math.floor((minutesOf(item.startTime) ?? DAY_START) / 60) * 60),
    ),
  );
  const axisEnd = Math.min(
    24 * 60,
    Math.max(
      DAY_END,
      ...timelineCases.map((item) => Math.ceil((minutesOf(item.endTime) ?? DAY_END) / 60) * 60),
    ),
  );
  const axisSpan = Math.max(60, axisEnd - axisStart);
  const axisPct = (minutes: number) => ((minutes - axisStart) / axisSpan) * 100;
  const axisHours = Math.ceil((axisEnd - axisStart) / 60);
  const labelEvery = axisHours > 14 ? 2 : 1;
  const hourMarks: number[] = [];
  for (let minutes = axisStart; minutes <= axisEnd; minutes += 60) {
    hourMarks.push(minutes);
  }

  const doctorColor = (item: RoomSchedule) => {
    const id = item.surgeon?.id || item.surgeon?.name || '';
    if (!id) return '#64748B';
    const index = Array.from(
      new Set(
        timelineCases.map(
          (entry) => entry.surgeon?.id || entry.surgeon?.name || '',
        ),
      ),
    ).indexOf(id);
    return DOCTOR_COLORS[Math.max(0, index) % DOCTOR_COLORS.length];
  };

  const doctorLegend = Array.from(
    new Set(
      timelineCases.map((item) =>
        JSON.stringify({
          color: doctorColor(item),
          name: item.surgeon?.name || 'Unassigned doctor',
        }),
      ),
    ),
  ).map((value) => JSON.parse(value) as { color: string; name: string });

  const clockOf = (value?: string | null) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  };

  const stampOf = (value?: string | number | null) => {
    if (value === null || value === undefined || value === '') return 'Not recorded';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not recorded';
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  };

  return (
    <main className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="ui-kicker">Infrastructure</p>

          <h1 className="display text-midnight mt-3 text-[clamp(1.9rem,1.3rem+2.2vw,3rem)]">
            Theatre floor
          </h1>

          <p className="text-ink-muted mt-2.5 max-w-[58ch] text-[13px] leading-[1.7]">
            Select a theatre to inspect its state, capacity and the cases booked into it
            today.
          </p>
          <p className="text-ink-subtle mt-2 font-mono text-[11px] tabular-nums">
            Last updated {stampOf(lastUpdated)} · refreshes automatically
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleManualRefresh()}
            isLoading={refreshing}
            loadingLabel="Refreshing theatres"
          >
            <ArrowClockwise size={13} weight="bold" aria-hidden="true" />
            Refresh
          </Button>
          {isAdmin ? (
            <Button type="button" onClick={openCreateForm}>
              <Plus size={15} weight="bold" aria-hidden="true" />
              Add operating theatre
            </Button>
          ) : null}
        </div>
      </header>

      <Drawer
        open={showForm && isAdmin}
        onClose={() => {
          setShowForm(false);
          setEditingRoom(null);
        }}
        title={editingRoom ? 'Edit operating theatre' : 'Add operating theatre'}
        description="Room identity, ownership and capacity belong to the theatre."
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowForm(false);
                setEditingRoom(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="ot-room-form"
              isLoading={saving}
              disabled={departments.length === 0}
            >
              {editingRoom ? 'Save changes' : 'Create theatre'}
            </Button>
          </div>
        }
      >
          <form id="ot-room-form" onSubmit={handleSubmit} className="space-y-4">

            {departmentError ? (
              <p role="alert" className="text-danger text-[13px]">
                {departmentError}
              </p>
            ) : departments.length === 0 ? (
              <p className="text-ink-muted text-[13px]">
                Create a department before adding an operating theatre.
              </p>
            ) : null}

            {formError ? (
              <p role="alert" className="text-danger text-[13px]">
                {formError}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">Name</span>
                <input
                  required
                  minLength={1}
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                />
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">Code</span>
                <input
                  required
                  minLength={1}
                  maxLength={50}
                  disabled={Boolean(editingRoom)}
                  value={form.code}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, code: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 font-mono text-[13px] outline-none disabled:opacity-60"
                />
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Department
                </span>
                <select
                  required
                  value={form.departmentId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, departmentId: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                >
                  <option value="">Choose a department</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-ink-secondary mb-1.5 block text-[12px] font-medium">
                  Capacity
                </span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={form.capacity}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, capacity: event.target.value }))
                  }
                  className="control text-ink w-full px-3 py-2 text-[13px] outline-none"
                />
              </label>
            </div>

          </form>
      </Drawer>

      {error ? (
        <div
          role="alert"
          className="border-danger-soft bg-danger-soft text-danger rounded-[var(--radius-control)] border px-4 py-2.5 text-[13px]"
        >
          {error}
        </div>
      ) : null}

      {rooms.length === 0 ? (
        <EmptyState
          title="No operating theatres found"
          description="There are currently no operating theatre rooms registered."
        />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          {/* Spatial theatre plan — an illustrative arrangement, labelled as such */}
          <section aria-label="Theatre plan" className="panel overflow-hidden">
            <div className="border-rule-soft bg-porcelain/60 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
              <div>
                <h2 className="ui-kicker">Theatre timeline</h2>
                <p className="text-ink-subtle mt-0.5 font-mono text-[10.5px] tabular-nums">
                  Last updated {stampOf(lastUpdated)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {readiness.map((entry) => (
                  <span key={entry.key} className="flex items-center gap-1.5">
                    <span
                      className={`${entry.tone} h-2 w-2 rounded-full`}
                      aria-hidden="true"
                    />
                    <span className="text-ink-subtle text-[10.5px]">
                      {statusLabel(entry.key)}
                      <span className="text-ink-secondary ml-1 font-mono tabular-nums">
                        {entry.count}
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-surface-subtle p-4 sm:p-5">
              {doctorLegend.length > 0 ? (
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span className="text-ink-subtle text-[10px] font-semibold tracking-[0.09em] uppercase">
                    Doctors
                  </span>
                  {doctorLegend.map((entry) => (
                    <span
                      key={`${entry.name}-${entry.color}`}
                      className="text-ink-secondary inline-flex items-center gap-1.5 text-[11px]"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-[3px]"
                        style={{ backgroundColor: entry.color }}
                      />
                      {entry.name}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="overflow-x-auto">
                <div className="min-w-[720px]">
                  {/* Time axis */}
                  <div className="grid grid-cols-[10.5rem_minmax(0,1fr)]">
                    <div className="text-ink-subtle flex items-end px-3 pb-2 text-[10px] font-semibold tracking-[0.04em] uppercase">
                      Theatre / time
                    </div>
                    <div className="relative h-8">
                      {hourMarks.map((minutes) => {
                        const pct = axisPct(minutes);
                        const showLabel =
                          (Math.round(minutes / 60) % labelEvery === 0 &&
                            pct >= 0 &&
                            pct <= 100) ||
                          minutes === axisStart ||
                          minutes === axisEnd;

                        return (
                          <span key={minutes}>
                            <span
                              aria-hidden="true"
                              className="bg-rule absolute top-0 bottom-0 w-px"
                              style={{ left: `${pct}%` }}
                            />
                            {showLabel ? (
                              <span
                                className="text-ink-subtle absolute bottom-1.5 -translate-x-1/2 font-mono text-[10px] tabular-nums"
                                style={{ left: `${Math.min(97, Math.max(3, pct))}%` }}
                              >
                                {clockOf(new Date(0, 0, 0, 0, minutes).toISOString())}
                              </span>
                            ) : null}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* One lane per theatre */}
                  {rooms.map((room) => {
                    const active = selected?.id === room.id;
                    const dayCases = casesFor(room).filter(
                      (item) =>
                        minutesOf(item.startTime) !== null &&
                        minutesOf(item.endTime) !== null,
                    );

                    return (
                      <div
                        key={room.id}
                        className={`grid grid-cols-[10.5rem_minmax(0,1fr)] border-t border-rule-soft ${
                          active ? 'bg-cobalt-soft/25' : ''
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedRoomId(room.id)}
                          className={`group min-w-0 border-r border-rule-soft px-3 py-3 text-left ${
                            room.isActive ? '' : 'opacity-65'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`${statusToneClass[room.status]} h-1.5 w-1.5 shrink-0 rounded-full`}
                              aria-hidden="true"
                            />
                            <span className="text-cobalt font-mono text-[10.5px] font-semibold tracking-[0.08em]">
                              {room.code}
                            </span>
                          </span>
                          <span className="font-display text-midnight mt-0.5 block truncate text-[13px] leading-snug font-bold tracking-[-0.02em]">
                            {room.name}
                          </span>
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${statusSoft[room.status]}`}
                          >
                            {statusLabel(room.status)}
                          </span>
                          <span className="text-ink-subtle mt-1 block text-[10px]">
                            {room.department?.name ?? 'Unassigned'} · {dayCases.length} booked
                          </span>
                        </button>

                        <div className="relative min-h-[5.5rem]">
                          {hourMarks.map((minutes) => (
                            <span
                              key={minutes}
                              aria-hidden="true"
                              className="bg-rule-soft absolute top-0 bottom-0 w-px"
                              style={{ left: `${axisPct(minutes)}%` }}
                            />
                          ))}

                          {dayCases.length === 0 ? (
                            <p className="text-ink-subtle absolute top-1/2 left-3 -translate-y-1/2 text-[11px]">
                              {room.status === 'MAINTENANCE'
                                ? 'Withdrawn from the schedule'
                                : 'No procedures booked'}
                            </p>
                          ) : null}

                          {dayCases.map((item) => {
                            const start = minutesOf(item.startTime);
                            const end = minutesOf(item.endTime);
                            if (start === null || end === null) return null;
                            const left = axisPct(start);
                            const width = Math.max(1.5, axisPct(end) - left);
                            const color = doctorColor(item);
                            const live = currentFor(room)?.id === item.id;

                            return (
                              <Link
                                key={item.id}
                                href={`/schedules/${item.id}`}
                                title={`${item.procedure ?? 'Procedure'} · ${clockOf(
                                  item.startTime,
                                )}–${clockOf(item.endTime)} · ${
                                  item.surgeon?.name ?? 'Unassigned doctor'
                                }`}
                                className="absolute top-2 bottom-2 z-10 flex min-w-0 flex-col justify-center overflow-hidden rounded-[9px] px-2 py-1 text-left text-white shadow-xs transition-[filter,box-shadow] hover:brightness-110 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
                                style={{
                                  left: `${left}%`,
                                  width: `${width}%`,
                                  backgroundColor: color,
                                  border: live ? '2px solid var(--sheet)' : undefined,
                                }}
                              >
                                <span className="block truncate text-[11px] leading-tight font-semibold">
                                  {item.procedure ?? 'Procedure'}
                                </span>
                                <span className="mt-0.5 block truncate text-[9.5px] leading-tight font-medium opacity-90">
                                  {item.surgeon?.name ?? 'Unassigned doctor'}
                                </span>
                                <span className="mt-0.5 block truncate font-mono text-[9.5px] leading-tight tabular-nums opacity-85">
                                  {clockOf(item.startTime)}–{clockOf(item.endTime)}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="text-ink-subtle mt-3 text-center text-[10px]">
                Blocks sit at their booked start and end time. Each colour marks one doctor.
              </p>
            </div>
          </section>

          {/* Contextual detail for the selected theatre */}
          {selected ? (
            <aside aria-label={`Details for ${selected.name}`} className="panel xl:sticky xl:top-20">
              <div className="border-rule-soft border-b px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-ink-subtle font-mono text-[10.5px] tracking-[0.12em]">
                      {selected.code}
                    </p>
                    <h2 className="text-ink mt-0.5 truncate text-[15px] font-semibold">
                      {selected.name}
                    </h2>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusSoft[selected.status]}`}
                  >
                    {statusLabel(selected.status)}
                  </span>
                </div>
              </div>

              <dl className="divide-rule-soft divide-y">
                {[
                  { term: 'Department', detail: selected.department?.name ?? 'Unassigned' },
                  {
                    term: 'Capacity',
                    detail: selected.capacity ? `${selected.capacity} spaces` : 'Not set',
                    mono: Boolean(selected.capacity),
                  },
                  { term: 'Availability', detail: selected.isActive ? 'Online' : 'Offline' },
                  { term: 'Last updated', detail: stampOf(selected.updatedAt), mono: true },
                ].map((row) => (
                  <div key={row.term} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                    <dt className="text-ink-muted text-[11.5px]">{row.term}</dt>
                    <dd
                      className={`text-ink text-right text-[12px] font-medium ${
                        row.mono ? 'font-mono' : ''
                      }`}
                    >
                      {row.detail}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="border-rule-soft border-t px-4 py-3">
                <p className="text-ink-subtle text-[10px] font-semibold tracking-[0.09em] uppercase">
                  Today in this theatre
                </p>

                {casesFor(selected).length === 0 ? (
                  <p className="text-ink-muted mt-1.5 text-[12px]">Nothing booked today.</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {casesFor(selected).map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/schedules/${item.id}`}
                          className="hover:bg-cobalt-soft/30 -mx-1 flex items-baseline gap-2 rounded-[9px] px-2 py-1.5 transition-colors"
                        >
                          <span className="text-ink-subtle shrink-0 font-mono text-[10.5px] tabular-nums">
                            {clockOf(item.startTime)}
                          </span>
                          <span className="text-ink-secondary min-w-0 flex-1 truncate text-[11.5px]">
                            {item.procedure}
                          </span>
                          {item.priority === 'EMERGENCY' ? (
                            <span className="bg-danger-soft text-danger shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold">
                              EMERG
                            </span>
                          ) : null}
                          {item.updatedAt ? (
                            <span className="text-ink-subtle hidden shrink-0 font-mono text-[9.5px] tabular-nums sm:inline">
                              upd {clockOf(item.updatedAt)}
                            </span>
                          ) : null}
                        </Link>
                        {item.updatedAt ? (
                          <p className="text-ink-subtle -mt-1 mb-1 pl-[4.2rem] font-mono text-[9.5px] tabular-nums">
                            Last changed {stampOf(item.updatedAt)}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}

                <Link
                  href="/schedules"
                  className="text-cobalt hover:text-cobalt-hover mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold"
                >
                  Open schedule register →
                </Link>
              </div>

              {isAdmin ? (
                <div className="border-rule-soft space-y-2 border-t px-4 py-3">
                  <label className="block">
                    <span className="text-ink-subtle text-[10px] font-semibold tracking-[0.09em] uppercase">
                      Set operational state
                    </span>
                    <select
                      aria-label={`Operational status for ${selected.name}`}
                      value={selected.status}
                      disabled={updatingRoomId === selected.id}
                      onChange={(event) =>
                        void handleStatusChange(
                          selected.id,
                          event.target.value as OTRoomStatus,
                        )
                      }
                      className="control text-ink mt-1.5 w-full rounded-full px-3 py-2 text-[12px] outline-none disabled:opacity-50"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-center gap-3 pt-0.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(selected)}
                      className="border-ice-border bg-sheet text-ink-secondary shadow-xs hover:border-cobalt/35 hover:text-cobalt cursor-pointer rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors"
                    >
                      Edit theatre
                    </button>
                    <button
                      type="button"
                      disabled={updatingRoomId === selected.id}
                      onClick={() => void handleActiveChange(selected)}
                      className="text-ink-subtle hover:text-ink cursor-pointer rounded-full px-2 py-1.5 text-[11.5px] disabled:opacity-50"
                    >
                      {selected.isActive ? 'Take offline' : 'Bring online'}
                    </button>
                  </div>
                </div>
              ) : null}
            </aside>
          ) : null}
        </div>
      )}
    </main>
  );
}
