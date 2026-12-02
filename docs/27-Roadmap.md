# 27 — Roadmap

Everything here is **not implemented**. It is ordered by risk and value, not by
novelty. Nothing in this chapter should be read as a description of current
behaviour.

## Critical

1. **Run and keep green the database-backed suites.** Integration and Playwright
   tests are the safety net for scheduling and permissions. They need a
   PostgreSQL service in CI and locally; the repository already defines them.
2. **Fix the environment template.** Replace the stale `RESEND_API_KEY` in
   `.env.example` with `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_FROM`, and add
   `AUTH_SECRET` guidance.
3. **Cross-validate `scheduledDate` against `startTime`.** Reject a booking whose
   calendar key disagrees with its interval, or derive the key from the interval.
4. **Harden the browser surface.** Add security headers (CSP, HSTS,
   frame-ancestors) and decide on an explicit CSRF strategy for JSON mutations.

## Recommended

5. **Staff interval constraints.** Add an exclusion constraint or a service check
   for overlapping staff assignments, with a documented policy for which staff
   roles are exclusive.
6. **Equipment allocation by interval.** Replace the global `IN_USE` claim with
   per-window availability, or document the global policy as intentional and
   remove the interval wording from the UI.
7. **Aggregate dashboard endpoint.** Replace multiple full-register requests with
   a server-side operational summary (counts, today's cases, attention items) to
   reduce payload and make the figures testable.
8. **Pagination and server-side search** for schedules, patients, doctors,
   theatres, equipment, users and alerts.
9. **Idempotency keys** for schedule and alert creation.
10. **Alert automation.** Generate persisted alerts for genuine events (schedule
    moved, equipment overdue, room out of service) with duplicate suppression;
    keep derived dashboard signals separate.
11. **User preferences and profile editing**, with a real persisted model,
    scoped API and tests.
12. **Audit retention and immutability** strategy, plus export.

## Optional

13. Schedule templates and "copy case".
14. Bulk cancel/reschedule with conflict preview.
15. Print/PDF theatre day sheet.
16. Calendar integration (ICS export).
17. Dark or high-contrast theme built from the same tokens.
18. Internationalisation and explicit time-zone selection per user.
19. Transactional email provider replacing the hardcoded Gmail SMTP host.
20. Observability: structured logs, request tracing, metrics, alerting on failed
    writes.

## Explicitly out of scope

- Becoming a real clinical record, e-prescribing or results system.
- Claims of HIPAA/GDPR compliance.
- Multi-tenant hospital groups.
- Native mobile applications.

## How to use this roadmap

Pick an item only with its verification plan. For scheduling changes, start from
[chapter 09](./09-Scheduling-Engine.md) and the constraint tests. For permission
changes, start from [chapter 05](./05-Role-Based-Permissions.md) and the
permission tests. Update this chapter only after the work is implemented and
documented elsewhere.

## Related chapters

- [Known limitations](./26-Known-Limitations.md)
- [Testing](./20-Testing.md)
- [Developer reference](./28-Developer-Reference.md)
