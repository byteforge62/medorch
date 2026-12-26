# File and Route Index

This index is an orientation map for the current repository tree. Use IDE search or `code_search` to confirm paths before making changes.

## Pages and route families

| UI path | Source path | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` | Public landing page. |
| `/docs` | `src/app/docs/page.tsx`, `src/features/docs/docs-content.ts`, `DocsPortal.tsx` | Public documentation portal (introduction with all guides). |
| `/docs/[slug]` | `src/app/docs/[slug]/page.tsx`, `src/features/docs/components/DocsPage.tsx` | Individual documentation guide; unknown slugs return 404. |
| `/login` | `src/app/login/page.tsx`, `src/features/auth/components/LoginForm.tsx` | Credentials login. |
| `/register` | `src/app/register/page.tsx`, `src/features/auth/components/RegisterForm.tsx` | Patient registration. |
| `/verify-email` | `src/app/verify-email/page.tsx` | Email verification. |
| `/resend-verification` | `src/app/resend-verification/page.tsx` | Request verification email again. |
| `/forgot-password` | `src/app/forgot-password/page.tsx` | Request reset instructions. |
| `/reset-password` | `src/app/reset-password/page.tsx` | Reset with token. |
| `/unauthorized` | `src/app/unauthorized/page.tsx` | Permission-denied destination. |
| `/dashboard` | `src/app/(workspace)/dashboard/page.tsx`, `src/features/dashboard/` | Role-aware operational dashboard (one component per role). |
| `/schedules` | `src/app/(workspace)/schedules/page.tsx`, `src/features/schedules/components/SchedulesWorkspace.tsx` | Theatre-day workspace with timeline, week strip, filters and inspector. |
| `/schedules/[id]` | `src/app/(workspace)/schedules/[id]/page.tsx`, `src/features/schedules/components/ScheduleDetails.tsx` | Schedule detail and management UI. |
| `/patients` | `src/app/(workspace)/patients/page.tsx`, `src/features/patients/components/PatientRegistry.tsx` | Patient registry. |
| `/patients/[id]` | `src/app/(workspace)/patients/[id]/page.tsx`, `src/features/patients/components/PatientDetail.tsx` | Patient detail. |
| `/patients/appointments` | `src/app/(workspace)/patients/appointments/page.tsx`, `src/features/patients/components/MyAppointments.tsx` | Patient's own appointments. |
| `/patients/appointments/[id]` | `src/app/(workspace)/patients/appointments/[id]/page.tsx`, `src/features/patients/components/AppointmentDetail.tsx` | Appointment detail. |
| `/doctors` | `src/app/(workspace)/doctors/page.tsx`, `src/features/doctors/components/DoctorDirectory.tsx` | Doctor directory. |
| `/doctors/[id]` | `src/app/(workspace)/doctors/[id]/page.tsx`, `src/features/doctors/components/DoctorDetail.tsx` | Doctor detail. |
| `/departments` | `src/app/(workspace)/departments/page.tsx`, `src/features/departments/components/DepartmentManagement.tsx` | Department management. |
| `/ot-rooms` | `src/app/(workspace)/ot-rooms/page.tsx`, `src/features/operating-rooms/components/OtRoomManagement.tsx` | OT room management. |
| `/equipment` | `src/app/(workspace)/equipment/page.tsx`, `src/features/equipment/components/EquipmentManagement.tsx` | Equipment management. |
| `/alerts` | `src/app/(workspace)/alerts/page.tsx`, `src/features/alerts/components/AlertsWorkspace.tsx` | Alert centre (also opens from the header as `AlertCenter.tsx`). |
| `/users` | `src/app/(workspace)/users/page.tsx`, `src/features/users/components/UserList.tsx` | User listing, approvals and account status. |
| `/audit` | `src/app/(workspace)/audit/page.tsx`, `src/features/audit-logs/components/AuditLogViewer.tsx` | Audit event viewer. |
| `/admin` | `src/app/(workspace)/admin/page.tsx` | Historical path; redirects to `/dashboard`. |
| `/design-system` | `src/app/design-system/page.tsx` and sub-routes | Internal design-system catalogue (not product navigation). |
| `/preview/[module]` | `src/app/preview/[module]/page.tsx` | Static module previews driven by fixtures. |

`src/app/(workspace)/` is a route group and does not appear in URLs. The public `/docs` routes sit outside it. Older list components (`SchedulePage.tsx`, `ScheduleList.tsx`, `ScheduleCard.tsx`) are used only by `/preview/[module]`.

## API route inventory

Auth and account recovery:

- `src/app/api/auth/[...nextauth]/route.ts` — Auth.js handlers.
- `src/app/api/auth/register/route.ts`
- `src/app/api/auth/verify-email/route.ts`
- `src/app/api/auth/resend-verification/route.ts`
- `src/app/api/auth/forgot-password/route.ts`
- `src/app/api/auth/reset-password/route.ts`

User and profile resources:

- `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts`, `src/app/api/users/[id]/approve/route.ts`
- `src/app/api/doctors/route.ts`, `src/app/api/doctors/[id]/route.ts`, `src/app/api/doctors/[id]/status/route.ts`
- `src/app/api/patients/route.ts`, `src/app/api/patients/[id]/route.ts`
- `src/app/api/departments/route.ts`, `src/app/api/departments/[id]/route.ts`
- `src/app/api/ot-rooms/route.ts`, `src/app/api/ot-rooms/[id]/route.ts`, `src/app/api/ot-rooms/[id]/status/route.ts`, `src/app/api/ot-rooms/[id]/active/route.ts`
- `src/app/api/equipment/route.ts`, `src/app/api/equipment/[id]/route.ts`, `src/app/api/equipment/[id]/status/route.ts`

Scheduling:

- `src/app/api/schedules/route.ts`
- `src/app/api/schedules/[id]/route.ts`
- `src/app/api/schedules/[id]/status/route.ts`
- `src/app/api/schedules/[id]/staff/route.ts`
- `src/app/api/schedules/[id]/staff/[staffId]/route.ts`
- `src/app/api/schedules/[id]/equipment/route.ts`
- `src/app/api/schedules/[id]/equipment/[equipmentId]/route.ts` (the segment is the assignment id)
- `src/app/api/schedules/[id]/notes/route.ts`
- `src/app/api/schedules/[id]/notes/[noteId]/route.ts`
- `src/app/api/me/schedules/route.ts` — doctor-specific schedule list.
- `src/app/api/me/staff-schedules/route.ts` — OT staff assignment list.
- `src/app/api/me/appointments/route.ts` — patient's own appointments.

Other:

- `src/app/api/alerts/route.ts`, `src/app/api/alerts/read-all/route.ts`, `src/app/api/alerts/[id]/route.ts`, `src/app/api/alerts/[id]/read/route.ts`
- `src/app/api/audit/route.ts`

## Domain modules

| Module | Key files | Main responsibilities |
|---|---|---|
| Auth | `src/auth.ts`, `src/lib/auth/*`, `src/server/api/auth.ts` | Credential verification, session validity, page/API authorization. |
| Schedules | `src/server/validation/schedule.validation.ts`, `schedule.service.ts`, `schedule.repository.ts`, `schedule-access.ts`, `schedule-conflict-error.ts` | Schedule rules, status transitions, conflict handling, staff/equipment/note operations and response access helpers. |
| Patients | `src/server/validation/patient.validation.ts`, `patient.service.ts`, `patient.repository.ts` | Patient input validation and data access. |
| Doctors | `src/server/validation/doctor.validation.ts`, `doctor.service.ts`, `doctor.repository.ts` | Doctor profiles and status. |
| Departments | `src/server/validation/department.validation.ts`, `department.service.ts`, `department.repository.ts` | Department records. |
| OT rooms | `src/server/validation/ot-room.validation.ts`, `ot-room.service.ts`, `ot-room.repository.ts` | Room inventory, status and activation. |
| Equipment | `src/server/validation/equipment.validation.ts`, `equipment.service.ts`, `equipment.repository.ts` | Equipment inventory and lifecycle. |
| Users | `src/server/validation/user.validation.ts`, `user.service.ts`, `user.repository.ts` | User records and account operations. |
| Alerts | `src/server/validation/alerts.validation.ts`, `alerts.service.ts`, `alerts.repository.ts` | User-scoped alert operations. |
| Audit | `src/server/services/audit.service.ts`, `audit.repository.ts` | Audit event writes and reads. |
| Docs portal | `src/features/docs/docs-content.ts`, `src/features/docs/content/*.ts`, `src/features/docs/components/*.tsx` | Structured public guides, search, TOC, blocks and screenshots. |

## Shared infrastructure

- `src/server/api/response.ts`: response envelopes.
- `src/server/api/validation.ts`: malformed JSON handling.
- `src/server/api/request-id.ts`: request correlation ID.
- `src/lib/api/client.ts`: browser-side API client.
- `src/server/db/prisma.ts`: Prisma singleton.
- `src/server/email/email-templates.ts`: branded HTML email templates.
- `src/components/layout/`: `AppShell`, `Header`, `Sidebar`.
- `src/features/dashboard/`: role dashboards, admin panels and operational widgets.
- `src/features/schedules/components/`: workspace, week strip, toolbar, timeline, inspector, conflict panel, form, status actions/badge, detail screen, and legacy preview list/calendar components.
- `src/features/alerts/components/AlertCenter.tsx`: alert drawer/center.
- `src/components/ui/`: shared buttons, badges, cards, empty/error/loading states.
- `src/app/global-error.tsx`: root error boundary.
- `prisma/demo-data.ts`, `prisma/demo-seed.ts`, `prisma/seed-safety.ts`, `prisma/seed.production.ts`: deterministic demo seed and production guards.
- `scripts/bootstrap-admin.ts`: promote an existing account to ACTIVE ADMIN with environment checks.
- `public/docs/`: screenshot files for the `/docs` portal (missing files render placeholders).

## Tests

| Test | Focus | External dependency |
|---|---|---|
| `tests/api-request-validation.test.ts` | Shared JSON-body validation behavior. | No database intended. |
| `tests/foundation-validation.test.ts` | Foundation validation rules. | No database intended. |
| `tests/permissions.test.ts` | Role-to-permission map. | Keep isolated from Auth.js/Prisma imports. |
| `tests/schedule-access.test.ts` | Schedule transitions/access/redaction helpers. | No database intended. |
| `tests/schedule-constraints.test.ts` | PostgreSQL exclusion constraints for overlapping schedules. | Requires `DATABASE_URL` to a disposable test DB. |
| `tests/unit/demo-seed.test.ts`, `tests/unit/seed-safety.test.ts` | Seed target checks, idempotency and demo seed config. | No database intended. |
| `tests/unit/registration-mail.test.ts`, `tests/unit/mail-config.test.ts` | Email template and mail configuration helpers. | No database intended. |

See [docs chapter 20](./20-Testing.md) and [TESTING.md](./TESTING.md) for the full suite inventory.
