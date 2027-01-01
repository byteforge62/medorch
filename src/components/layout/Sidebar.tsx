'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Bell,
  BookOpen,
  Buildings,
  CalendarBlank,
  CalendarCheck,
  ClipboardText,
  DoorOpen,
  FirstAidKit,
  GearSix,
  Notepad,
  Pill,
  SquaresFour,
  Stethoscope,
  UserList,
  Users,
  VideoCamera,
  X,
  type IconProps,
} from '@phosphor-icons/react';
import type { UserRole } from '@/generated/prisma/client';
import { BrandMark, Wordmark } from '@/components/shared/Brand';
import { usePreferences } from '@/providers/PreferencesProvider';

/** Stable id shared with the Header toggle so `aria-controls` resolves. */
export const PRIMARY_NAVIGATION_ID = 'primary-navigation';

interface NavItem {
  name: string;
  href: string;
  roles: UserRole[];
  icon: React.ComponentType<IconProps>;
  group: 'work' | 'control' | 'support';
}

const navItems: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
    icon: SquaresFour,
    group: 'work',
  },
  {
    name: 'Schedules',
    href: '/schedules',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF'],
    icon: CalendarBlank,
    group: 'work',
  },
  {
    name: 'Theatres',
    href: '/ot-rooms',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF'],
    icon: DoorOpen,
    group: 'work',
  },
  {
    name: 'Departments',
    href: '/departments',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF'],
    icon: Buildings,
    group: 'work',
  },
  {
    name: 'Patients',
    href: '/patients',
    roles: ['ADMIN', 'DOCTOR'],
    icon: Users,
    group: 'work',
  },
  {
    name: 'Doctors',
    href: '/doctors',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF'],
    icon: Stethoscope,
    group: 'work',
  },
  {
    name: 'Equipment',
    href: '/equipment',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF'],
    icon: FirstAidKit,
    group: 'work',
  },
  {
    name: 'Alerts',
    href: '/alerts',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
    icon: Bell,
    group: 'work',
  },
  {
    name: 'My appointments',
    href: '/patients/appointments',
    roles: ['PATIENT'],
    icon: CalendarCheck,
    group: 'work',
  },
  {
    name: 'Online consultation',
    href: '/consultancy',
    roles: ['PATIENT'],
    icon: VideoCamera,
    group: 'work',
  },
  {
    name: 'Visit notes',
    href: '/visit-notes',
    roles: ['PATIENT'],
    icon: Notepad,
    group: 'work',
  },
  {
    name: 'Prescriptions',
    href: '/prescriptions',
    roles: ['PATIENT'],
    icon: Pill,
    group: 'work',
  },
  {
    name: 'Consultancy',
    href: '/consultations',
    roles: ['ADMIN', 'DOCTOR'],
    icon: VideoCamera,
    group: 'work',
  },
  {
    name: 'Triage queue',
    href: '/consultations',
    roles: ['OT_STAFF'],
    icon: FirstAidKit,
    group: 'work',
  },
  {
    name: 'Consultations',
    href: '/consultations',
    roles: ['PATIENT'],
    icon: ClipboardText,
    group: 'work',
  },
  {
    name: 'Accounts',
    href: '/users',
    roles: ['ADMIN'],
    icon: UserList,
    group: 'control',
  },
  {
    name: 'Audit trail',
    href: '/audit',
    roles: ['ADMIN'],
    icon: ClipboardText,
    group: 'control',
  },
  {
    name: 'Documentation',
    href: '/docs/workspace',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
    icon: BookOpen,
    group: 'support',
  },
  {
    name: 'Settings',
    href: '/settings',
    roles: ['ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
    icon: GearSix,
    group: 'support',
  },
];

const groupLabels: Record<NavItem['group'], string> = {
  work: 'Theatre operations',
  control: 'Administration',
  support: 'Support',
};

function initialsOf(name?: string | null) {
  return (name || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}


export function Sidebar({
  isOpen,
  onClose,
  role: roleOverride,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** Role override for previews and tests; runtime reads the session. */
  role?: UserRole;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { preferences } = usePreferences();
  const compact = preferences.compactSidebar;
  const role = roleOverride ?? ((session?.user?.role || 'PATIENT') as UserRole);

  const allowed = navItems.filter((item) => item.roles.includes(role));
  const groups: NavItem['group'][] = ['work', 'control', 'support'];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {isOpen ? (
        <div
          className="bg-[var(--rail-overlay)] fixed inset-0 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        id={PRIMARY_NAVIGATION_ID}
        data-app-sidebar
        aria-label="Primary navigation"
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[17rem] flex-col overflow-hidden bg-rail text-white transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,0.75,0.2,1)] lg:translate-x-0 ${
          compact ? 'lg:w-[5rem]' : 'lg:w-[17rem]'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-px bg-white/10"
        />

        <div
          className={`relative flex h-[5.6rem] shrink-0 items-center justify-between px-5 ${
            compact ? 'lg:justify-center lg:px-2' : ''
          }`}
        >
          <span className={compact ? 'lg:hidden' : undefined}>
            <Wordmark
              href="/dashboard"
              tone="chalk"
              size="lg"
              subtitle="Theatre operations"
            />
          </span>
          {compact ? (
            <Link
              href="/dashboard"
              aria-label="MedOrch dashboard"
              className="hidden lg:inline-flex"
            >
              <BrandMark className="h-9 w-9" />
            </Link>
          ) : null}

                      <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <nav className="thin-scroll relative flex-1 overflow-y-auto px-3 pt-4 pb-4">
          {groups.map((group) => {
            const items = allowed.filter((item) => item.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group} className="mb-5">
                <p
                  className={`mb-2 px-3 text-[11px] font-medium text-white/45 ${
                    compact ? 'lg:hidden' : ''
                  }`}
                >
                  {groupLabels[group]}
                </p>

                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = isActive(item.href);
                    const IconComponent = item.icon;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onClose}
                          title={item.name}
                          aria-label={item.name}
                          aria-current={active ? 'page' : undefined}
                          className={`group relative flex h-10 items-center gap-3 rounded-[11px] px-3 transition-colors duration-200 ${
                            compact ? 'lg:justify-center lg:gap-0 lg:px-0' : ''
                          } ${
                            active
                              ? 'bg-white/[0.08] text-white ring-1 ring-inset ring-white/10'
                              : 'text-white/62 hover:bg-[var(--nav-hover-bg)] hover:text-white'
                          }`}
                        >
                          {active ? (
                            <span
                              aria-hidden="true"
                              className={`bg-brand-lavender absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-full ${
                                compact ? 'lg:hidden' : ''
                              }`}
                            />
                          ) : null}
                          <IconComponent
                            size={17}
                            weight={active ? 'fill' : 'regular'}
                            className={
                              active
                                ? 'text-[#5EEAD4]'
                                : 'text-white/45 group-hover:text-white/75'
                            }
                            aria-hidden="true"
                          />
                          <span
                            className={`min-w-0 flex-1 truncate text-[13px] ${
                              active ? 'font-semibold' : 'font-medium'
                            } ${compact ? 'lg:hidden' : ''}`}
                          >
                            {item.name}
                          </span>
                          {active ? (
                            <span
                              className={`bg-[#5EEAD4] h-1 w-1 rounded-full ${
                                compact ? 'lg:hidden' : ''
                              }`}
                              aria-hidden="true"
                            />
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="relative shrink-0 border-t border-white/10 px-4 py-4">
          {preferences.showIdentityInHeader ? (
            <div
              className={`flex items-center gap-3 ${
                compact ? 'lg:justify-center' : ''
              }`}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-[11px] font-semibold text-white/85"
                aria-hidden="true"
              >
                {initialsOf(session?.user?.name)}
              </span>
              <span className={`min-w-0 ${compact ? 'lg:hidden' : ''}`}>
                <span className="block truncate text-[12.5px] font-semibold text-white/90">
                  {session?.user?.name ?? 'Signed in'}
                </span>
                <span className="mt-0.5 block truncate text-[11px] font-medium text-white/45">
                  {role.replaceAll('_', ' ')}
                </span>
              </span>
            </div>
          ) : (
            <span
              className={`block truncate text-[12px] font-medium text-white/60 ${
                compact ? 'lg:hidden' : ''
              }`}
            >
              Signed in
            </span>
          )}
        </div>
      </aside>
    </>
  );
}
