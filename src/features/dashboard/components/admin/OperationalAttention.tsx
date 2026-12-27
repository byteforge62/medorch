'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ClockCountdown,
  DoorOpen,
  FirstAidKit,
  UserCheck,
  Warning,
} from '@phosphor-icons/react';

import {
  CountTag,
  Panel,
  PanelEmpty,
  PanelError,
} from '@/features/dashboard/components/admin/DashboardPrimitives';
import {
  formatClock,
  formatDay,
  formatTimeRange,
  isOpenSchedule,
} from '@/features/dashboard/components/admin/format';
import { summarizeTeamConfirmations } from '@/features/dashboard/components/admin/confirmations';
import { AlertCard } from '@/features/dashboard/components/cards';
import { EquipmentVisual } from '@/features/equipment/components/EquipmentVisual';
import type {
  AlertRecord,
  DashboardErrors,
  Equipment,
  Room,
  Schedule,
  ScheduleDetail,
  User,
} from '@/features/dashboard/components/admin/types';

type AttentionItem = {
  id: string;
  source: string;
  title: string;
  detail: string;
  href: string;
  tone: 'critical' | 'warning' | 'info';
  equipment?: { name: string; category: string };
};

const toneStyles = {
  critical: {
    rail: 'bg-danger',
    label: 'text-danger',
    plate: 'bg-danger-soft/55',
  },
  warning: {
    rail: 'bg-warning',
    label: 'text-warning',
    plate: 'bg-warning-soft/55',
  },
  info: {
    rail: 'bg-primary',
    label: 'text-primary',
    plate: 'bg-primary-soft/45',
  },
} as const;

export function OperationalAttention({
  rooms,
  schedules,
  details,
  equipment,
  alerts,
  users,
  errors,
  now,
  onRetry,
}: {
  rooms: Room[];
  schedules: Schedule[];
  details: Record<string, ScheduleDetail>;
  equipment: Equipment[];
  alerts: AlertRecord[];
  users: User[];
  errors: DashboardErrors;
  now: Date;
  onRetry: () => void;
}) {
  const items = useMemo(() => {
    const result: AttentionItem[] = [];

    for (const alert of alerts) {
      if (!alert.isRead && alert.severity === 'CRITICAL') {
        result.push({
          id: `alert-${alert.id}`,
          source: 'Critical alert',
          title: alert.title,
          detail: alert.message,
          href: '/alerts',
          tone: 'critical',
        });
      }
    }

    for (const schedule of schedules) {
      if (schedule.status === 'DELAYED') {
        result.push({
          id: `delay-${schedule.id}`,
          source: 'Delayed case',
          title: schedule.procedure,
          detail: `${schedule.otRoom?.code ?? 'Theatre unassigned'} · ${formatDay(
            schedule.startTime,
          )} ${formatTimeRange(schedule.startTime, schedule.endTime)}`,
          href: `/schedules/${schedule.id}`,
          tone: 'critical',
        });
      }
    }

    for (const room of rooms) {
      if (room.isActive && (room.status === 'MAINTENANCE' || room.status === 'DISABLED')) {
        result.push({
          id: `room-${room.id}`,
          source: 'Theatre availability',
          title: `${room.code} is ${room.status.toLowerCase()}`,
          detail: `${room.name} · ${room.department?.name ?? 'Unassigned department'}`,
          href: '/ot-rooms',
          tone: 'warning',
        });
      }
    }

    const nowMs = now.getTime();
    const dueSoon = nowMs + 7 * 24 * 60 * 60 * 1000;
    const confirmationWindowEnd = nowMs + 24 * 60 * 60 * 1000;

    for (const schedule of schedules) {
      if (!isOpenSchedule(schedule.status)) continue;
      const detail = details[schedule.id];
      if (!detail) continue;

      const summary = summarizeTeamConfirmations(detail);
      const slot = `${schedule.otRoom?.code ?? 'Theatre unassigned'} · ${formatDay(
        schedule.startTime,
      )} ${formatTimeRange(schedule.startTime, schedule.endTime)}`;

      if (summary.rejected > 0) {
        result.push({
          id: `confirmation-rejected-${schedule.id}`,
          source: 'Staff unavailable',
          title: `${schedule.procedure}: ${summary.rejected} of ${summary.total} unavailable`,
          detail: `${summary.rejectedDetails.join('; ')} · ${slot}`,
          href: `/schedules/${schedule.id}`,
          tone: 'critical',
        });
      }

      const startMs = new Date(schedule.startTime).getTime();
      if (
        summary.pending > 0 &&
        startMs > nowMs &&
        startMs <= confirmationWindowEnd
      ) {
        result.push({
          id: `confirmation-pending-${schedule.id}`,
          source: 'Awaiting confirmation',
          title: `${schedule.procedure}: ${summary.pending} staff yet to confirm`,
          detail: `${summary.pendingNames.join(', ')} · ${slot}`,
          href: `/schedules/${schedule.id}`,
          tone: 'warning',
        });
      }
    }

    for (const item of equipment) {
      const due = item.maintenanceDueAt ? new Date(item.maintenanceDueAt).getTime() : null;
      const isOverdue = due !== null && due < nowMs;

      if (item.status === 'MAINTENANCE' || isOverdue) {
        result.push({
          id: `equipment-${item.id}`,
          source: 'Equipment readiness',
          title: `${item.name} ${isOverdue ? 'is overdue for maintenance' : 'is in maintenance'}`,
          detail: `${item.department?.name ?? 'No department'}${
            item.maintenanceDueAt
              ? ` · due ${formatDay(item.maintenanceDueAt)}`
              : ''
          }`,
          href: '/equipment',
          tone: isOverdue ? 'critical' : 'warning',
          equipment: { name: item.name, category: item.category },
        });
      } else if (due !== null && due <= dueSoon) {
        result.push({
          id: `equipment-${item.id}`,
          source: 'Equipment readiness',
          title: `${item.name} maintenance is due`,
          detail: `${item.department?.name ?? 'No department'} · ${formatDay(
            item.maintenanceDueAt!,
          )}`,
          href: '/equipment',
          tone: 'warning',
          equipment: { name: item.name, category: item.category },
        });
      }
    }

    if (!errors.users) {
      const pending = users.filter(
        (user) =>
          user.status === 'PENDING' &&
          (user.role === 'DOCTOR' || user.role === 'OT_STAFF' || user.role === 'ADMIN'),
      );

      if (pending.length > 0) {
        const doctors = pending.filter((user) => user.role === 'DOCTOR').length;
        const theatreStaff = pending.filter((user) => user.role === 'OT_STAFF').length;
        const parts = [
          doctors ? `${doctors} doctor${doctors === 1 ? '' : 's'}` : '',
          theatreStaff ? `${theatreStaff} theatre staff` : '',
        ].filter(Boolean);

        result.push({
          id: 'pending-accounts',
          source: 'Pending decision',
          title: `${pending.length} account${pending.length === 1 ? '' : 's'} awaiting approval`,
          detail: parts.join(' · '),
          href: '/users',
          tone: 'info',
        });
      }
    }

    return result;
  }, [alerts, details, equipment, errors.users, now, rooms, schedules, users]);

  const unavailable = [
    errors.rooms ? 'theatres' : '',
    errors.schedules ? 'schedules' : '',
    errors.equipment ? 'equipment' : '',
    errors.alerts ? 'alerts' : '',
    errors.users ? 'accounts' : '',
    errors.details ? 'case detail' : '',
  ].filter(Boolean);

  const hasCritical = items.some((item) => item.tone === 'critical');

  return (
    <Panel labelledBy="operational-attention" tone="warning">
      <div className="dashboard-panel-header flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 id="operational-attention" className="text-ink text-[13px] leading-tight font-semibold">
            Operational attention
          </h2>
          <CountTag tone={hasCritical ? 'critical' : items.length ? 'warning' : 'positive'}>
            {items.length ? `${items.length} open` : 'Clear'}
          </CountTag>
          <span className="text-ink-muted hidden text-[10.5px] xl:inline">
            Unresolved conditions that can affect the theatre day.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-ink-subtle hidden font-mono text-[9px] sm:inline">
            REVIEW {formatClock(now)}
          </span>
          <Link
            href="/alerts"
            className="text-ink-muted hover:text-primary text-[10.5px] font-semibold"
          >
            Alert register →
          </Link>
        </div>
      </div>

      {unavailable.length ? (
        <div
          role="status"
          className="border-warning/25 bg-warning-soft/45 text-ink-secondary flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11.5px] sm:px-5"
        >
          <span>
            Attention scan is partial: {unavailable.join(', ')} unavailable.
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="text-primary font-semibold underline decoration-current/30 underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : null}

      {!errors.rooms &&
      !errors.schedules &&
      !errors.equipment &&
      !errors.alerts &&
      !errors.users &&
      items.length === 0 ? (
        <PanelEmpty
          title="No urgent exceptions"
          description="No critical alert, delayed case, theatre outage, maintenance exception or pending account was found in the current data."
        />
      ) : items.length === 0 ? (
        <PanelError message="No usable operational feed was available, so no urgency conclusion can be drawn." />
      ) : (
        <div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => {
            const tone = toneStyles[item.tone];

            return (
              <AlertCard
                key={item.id}
                compact
                icon={
                  item.equipment ? (
                    <EquipmentVisual
                      name={item.equipment.name}
                      category={item.equipment.category}
                      variant="mini"
                      className="h-7 w-7 rounded-[9px]"
                    />
                  ) : item.source === 'Critical alert' ||
                  item.source === 'Staff unavailable' ? (
                    <Warning size={14} weight="fill" aria-hidden="true" />
                  ) : item.source === 'Delayed case' ? (
                    <ClockCountdown size={14} weight="duotone" aria-hidden="true" />
                  ) : item.source === 'Theatre availability' ? (
                    <DoorOpen size={14} weight="duotone" aria-hidden="true" />
                  ) : item.source === 'Equipment readiness' ? (
                    <FirstAidKit size={14} weight="duotone" aria-hidden="true" />
                  ) : (
                    <UserCheck size={14} weight="duotone" aria-hidden="true" />
                  )
                }
                severity={
                  item.tone === 'critical'
                    ? 'danger'
                    : item.tone === 'warning'
                      ? 'warning'
                      : 'info'
                }
                title={item.title}
                message={item.detail}
                meta={
                  <span
                    className={`${tone.label} text-[9px] font-semibold tracking-[0.08em] uppercase`}
                  >
                    {item.source}
                  </span>
                }
                href={item.href}
                hrefLabel="Review"
              />
            );
          })}
        </div>
      )}


    </Panel>
  );
}
