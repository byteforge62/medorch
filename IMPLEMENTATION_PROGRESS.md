# Implementation Progress

Status of the system audit, reliability pass and documentation book. This file
records what is actually done, what was verified, and the exact next steps. It is
not a plan presented as completed work.

Last updated: 2026-11-23

## Completed

| Area | Work |
| --- | --- |
| Audit | Reviewed routing, layouts, API handlers, services, repositories, schema, migrations, auth, permissions, tests, CI, Docker and documentation |
| Scheduling integrity | Verified service conflicts and PostgreSQL GiST exclusion constraints for room, surgeon and patient; half-open intervals; terminal-state exclusion; status compare-and-set |
| Schedule management | Verified create/edit/status/staff/equipment/notes flows and the workspace projection |
| Fixed defect | Schedule detail sent the equipment id instead of the `ScheduleEquipment` assignment id on release (always 404); now sends `assignment.id` |
| Security | Non-admin alert creation now forces the recipient to the caller; previously any doctor/OT staff could address an alert to any user via the API |
| Navigation | Added Alerts to the sidebar for all four roles (page and `alerts:read` already existed) |
| UI consistency | Raised the last 9–10px labels in the alert workspace and patient dashboard date block |
| Cleanup | Removed five unused dashboard components: `QuickActions`, `OperationalOverview`, `AlertsSummaryWidget`, `RecentSchedulesList`, `OTRoomsGrid` |
| Docs (repo) | Updated README email configuration to the SMTP variables the code reads |
| Documentation book | Added `docs/README.md` and chapters 00–28 covering the implemented system |

## Verification run

| Check | Result |
| --- | --- |
| `npm run lint` | Pass — 0 errors, 2 pre-existing warnings |
| `npx tsc --noEmit` | Pass |
| `npm run test:unit` | Pass — 66/66 |
| `npx prisma validate` | Pass |
| `npm run build` | Pass |
| `npm run test:integration` | Not run — no reachable PostgreSQL/Docker daemon |
| `npm run test:e2e` | Not run — requires database and server |
| `npm run test:runtime` | Not run — requires database |
| Browser visual review | Not performed |

## Remaining work (ordered)

1. Start PostgreSQL (`docker compose up -d`), run `npm run test:db:prepare`,
   `npm run test:integration`, `npm run test:e2e`.
2. Run the app and review `/dashboard`, `/schedules`, `/schedules/[id]`,
   `/ot-rooms`, `/alerts` at desktop and phone widths.
3. Correct `.env.example`: it still lists `RESEND_API_KEY`; the code reads
   `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_FROM`.
4. Decide whether doctor `schedules:manage` should stay org-wide or become
   ownership-scoped; the current policy is documented and tested as org-wide.
5. Consider staff and equipment interval constraints; currently staff overlaps
   are advisory and equipment is globally `IN_USE` until released.
6. Consider cross-validating `scheduledDate` against `startTime`/`endTime`.
7. Optional: add pagination and server-side search; add a dashboard aggregate
   endpoint.

## Files changed in this pass

- `src/features/schedules/components/ScheduleDetails.tsx` — release uses assignment id
- `src/server/services/alerts.service.ts` — recipient ownership rule
- `src/app/api/alerts/route.ts` — pass the requesting user
- `src/components/layout/Sidebar.tsx` — Alerts destination
- `src/features/alerts/components/AlertsWorkspace.tsx` — readable metadata sizes
- `src/features/dashboard/components/PatientDashboard.tsx` — readable date block
- Removed: `src/features/dashboard/components/{QuickActions,OperationalOverview,AlertsSummaryWidget,RecentSchedulesList,OTRoomsGrid}.tsx`
- `README.md` — documentation book link and SMTP configuration
- `docs/README.md`, `docs/00-*.md` … `docs/28-*.md` — documentation book
- `IMPLEMENTATION_PROGRESS.md` — this file

No schema change, no migration, no API contract removal, no permission weakening.
