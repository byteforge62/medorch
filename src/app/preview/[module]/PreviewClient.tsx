'use client';


import { installPreviewFetch } from '@/features/preview/data/fixtures';

// Installed before any component effect fetches; a second import is a no-op
installPreviewFetch();

import Link from 'next/link';
import type { UserRole } from '@/generated/prisma/client';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { SessionProvider } from '@/providers/SessionProvider';

import { PatientRegistry } from '@/features/patients/components/PatientRegistry';
import { DoctorDirectory } from '@/features/doctors/components/DoctorDirectory';
import { OTRoomManagement } from '@/features/operating-rooms/components/OtRoomManagement';
import { EquipmentManagement } from '@/features/equipment/components/EquipmentManagement';
import { SchedulePage } from '@/features/schedules/components/SchedulePage';
import { AuditLogViewer } from '@/features/audit-logs/components/AuditLogViewer';
import { UserList } from '@/features/users/components/UserList';

import { DoctorDashboard } from '@/features/dashboard/components/DoctorDashboard';
import { OTStaffDashboard } from '@/features/dashboard/components/OTStaffDashboard';
import { PatientDashboard } from '@/features/dashboard/components/PatientDashboard';
import { AdminDashboard } from '@/features/dashboard/components/admin/AdminDashboard';

const PREVIEW_USER = {
  name: 'Preview Operator',
  email: 'preview@medorch.test',
  role: 'ADMIN',
};

function AdminControlRoom() {
  // The admin branch already renders its own console, header included
  return <AdminDashboard />;
}

const MODULES: Record<
  string,
  { label: string; role: UserRole; render: () => React.ReactNode }
> = {
  admin: {
    label: 'Admin dashboard',
    role: 'ADMIN',
    render: () => <AdminControlRoom />,
  },
  doctor: {
    label: 'Doctor dashboard',
    role: 'DOCTOR',
    render: () => <DoctorDashboard userName="Dr. Anaya Sharma" />,
  },
  ot: {
    label: 'OT staff dashboard',
    role: 'OT_STAFF',
    render: () => <OTStaffDashboard userName="Dev Anand" />,
  },
  patient: {
    label: 'Patient dashboard',
    role: 'PATIENT',
    render: () => <PatientDashboard userName="Ira Devan" />,
  },
  patients: {
    label: 'Patient Registry',
    role: 'ADMIN',
    render: () => <PatientRegistry />,
  },
  doctors: {
    label: 'Doctor Directory',
    role: 'ADMIN',
    render: () => <DoctorDirectory />,
  },
  'ot-rooms': {
    label: 'OT Rooms',
    role: 'ADMIN',
    render: () => <OTRoomManagement />,
  },
  equipment: {
    label: 'Equipment',
    role: 'ADMIN',
    render: () => <EquipmentManagement />,
  },
  schedules: {
    label: 'Schedules',
    role: 'ADMIN',
    render: () => <SchedulePage />,
  },
  audit: {
    label: 'Audit Logs',
    role: 'ADMIN',
    render: () => <AuditLogViewer />,
  },
  users: {
    label: 'User Management',
    role: 'ADMIN',
    render: () => (
      <main className="space-y-6">
        <PageHeader
          eyebrow="Access control"
          title="Users"
          description="Provision accounts, approve registrations, and review who can reach which part of MedOrch."
        />
        <UserList />
      </main>
    ),
  },
};

export function PreviewClient({ module }: { module: string }) {
  const entry = MODULES[module];

  if (!entry) {
    return (
      <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
        <h1 className="text-ink text-3xl font-semibold">Preview modules</h1>
        <ul className="grid grid-cols-2 gap-3">
          {Object.entries(MODULES).map(([slug, item]) => (
            <li key={slug}>
              <Link
                href={`/preview/${slug}`}
                className="border-rule bg-sheet block rounded-[var(--radius-panel)] border px-4 py-3 text-sm font-medium shadow-sm"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  return (
    <SessionProvider>
      <AppShell role={entry.role} user={{ ...PREVIEW_USER, role: entry.role }}>
        <div className="border-danger/35 bg-danger-soft/50 text-danger mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold">
          Preview · synthetic fixture data — not a clinical record
        </div>

        {entry.render()}
      </AppShell>
    </SessionProvider>
  );
}
