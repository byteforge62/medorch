# 28 — Developer Reference

## Conventions

- TypeScript everywhere; no `any` in application code unless unavoidable at a
  library boundary.
- `@/*` maps to `src/*`.
- Server-only modules import `server-only`.
- Prisma types come from `@/generated/prisma/client` and enums from
  `@/generated/prisma/enums`.
- Domain errors are `Error("CODE")`; HTTP mapping belongs in the route.
- Shared status labels and colours come from `src/lib/operational-status.ts`;
  do not hardcode a second vocabulary.
- UI colour comes from tokens/utilities, not raw hex, except fixed brand marks
  on the dark rail.

## Add a page

1. Create `src/app/(workspace)/<route>/page.tsx`.
2. Add the narrowest guard:
   ```ts
   const session = await requirePermission("…");
   // or await requireRole([...]); or await requireAuth();
   ```
   The workspace layout only proves authentication; the page must authorize.
3. Render a feature component. Keep data loading on the server when the page
   needs a role-scoped projection; otherwise use a client component with
   `apiClient`.
4. Add `loading.tsx` and `error.tsx` if the route has meaningful async work.
5. Add the destination to `src/components/layout/Sidebar.tsx` with the correct
   `roles` array, and update `tests/unit/role-navigation.test.tsx` expectations
   if the set changes.
6. Verify the API endpoints the page calls enforce the same permission.

## Add an API route

1. Create `src/app/api/<resource>/route.ts` (or a nested `[id]` route).
2. Get a request id and authorize:
   ```ts
   const requestId = getRequestId(request);
   const { session, response } = await authorizeApiPermission("resource:read", requestId);
   if (!session) return response;
   ```
3. Parse route params and body with Zod (`readJsonBody` for JSON).
4. Call a service; do not put cross-record rules in the handler.
5. Return `apiSuccess(data)` or `apiError(message, status, details?, requestId)`.
6. Map known domain codes and Prisma codes; log unknown failures with the
   request id.
7. Document the route in [chapter 07](./07-Backend-and-API-Architecture.md).
8. Add a unit test for the pure decision and, where data rules are involved, an
   integration test.

## Add a model

1. Edit `prisma/schema.prisma`.
2. Add relations and explicit `onDelete` behaviour. Prefer `Restrict` for
   historical records, `Cascade` for child rows, `SetNull` for optional links.
3. Add indexes for the queries you will run.
4. Create a migration:
   ```bash
   npx prisma migrate dev --name <intent>
   ```
5. Regenerate the client: `npx prisma generate`.
6. Add a repository, a service and Zod schemas.
7. Seed representative data if the model appears in the product.
8. Document the model in [chapter 08](./08-Database-Design.md).

Do not edit an applied migration. Do not hand-edit generated files.

## Modify scheduling logic safely

1. Read [chapter 09](./09-Scheduling-Engine.md) and
   `src/server/services/schedule.service.ts`.
2. Decide whether the change is a rule (service) or an invariant (database).
   Prefer both when correctness depends on concurrency.
3. Preserve the half-open interval `[start, end)` and the exclusion of
   `CANCELLED`/`COMPLETED`.
4. Run:
   ```bash
   npm run test:schedule-constraints
   npm run test:integration
   npm run test:unit
   ```
5. Verify adjacent bookings still succeed and terminal states still do not
   block.
6. Update the conflict message mapping if a new constraint is added.
7. Update the chapter and the conflict UI copy.

Never weaken a constraint to make a form simpler. Fix the form.

## Add a resource (CRUD module)

Checklist:

- Prisma model + migration + indexes;
- repository with explicit projections;
- service with reference checks and audit writes;
- Zod validation;
- routes with permission checks;
- page guard and navigation entry;
- client feature with loading/empty/error states;
- tests for permissions, validation, and any data rule;
- documentation chapter.

## Add validation

- Put the schema in `src/server/validation/<domain>.validation.ts`.
- Trim text, bound lengths, close enums, use `.uuid()` for identifiers.
- Use `.refine` only for cross-field rules; put database-dependent checks in the
  service.
- Return `400` with `validation.error.flatten()` in `details`.

## Add a test

- Unit: `tests/unit/*.test.ts(x)` or an existing feature test file. Use
  `node:test` and `node:assert/strict`.
- Database: `tests/*.test.ts`, guarded by `TEST_DATABASE_URL`. Create only the
  fixtures you own and clean them up.
- Browser: `e2e/*.spec.ts` with Playwright, using the auth storage states in
  `e2e/helpers.ts`.
- Add the file to the relevant `package.json` script if it is not covered by a
  glob.

## Troubleshooting recipes

| Problem | Where to look |
| --- | --- |
| 401 on an API call from the UI | Session expired or `auth()` returned no user; check the JWT invalidation path |
| 403 with a valid session | `ROLE_PERMISSIONS` and the route's `authorizeApiPermission` argument |
| 404 for an existing schedule | OT staff assignment check |
| 409 on a valid-looking booking | Run the overlap query manually; check adjacent vs overlapping, and terminal statuses |
| Change saved but the screen is stale | The refresh failed after a successful write; the UI reports this separately |
| Equipment cannot be assigned | Status is not `AVAILABLE`; release it from its current case first |
| Patient cannot sign in | Email unverified or account not approved |
| Verification email missing | SMTP variables and server log |
| Build type error after a schema change | `npx prisma generate`, then rebuild |
| Test DB refused | `TEST_DATABASE_URL` host/name/equality guard |

## Where to change what

| Need | File |
| --- | --- |
| Role abilities | `src/lib/auth/permission.ts` |
| Status labels/colours | `src/lib/operational-status.ts` |
| Status transitions | `src/server/auth/schedule-access.ts` |
| Conflict messages | `src/server/errors/schedule-conflict-error.ts` |
| Schedule rules | `src/server/services/schedule.service.ts` |
| Workspace projection | `src/server/services/schedule-workspace.service.ts` |
| Tokens | `src/app/globals.css` |
| Navigation | `src/components/layout/Sidebar.tsx` |
| Schema | `prisma/schema.prisma` |

## Definition of done

A change is done when:

1. the behaviour is implemented at the right layer;
2. the server enforces it (not only the UI);
3. loading, empty and error states are handled;
4. no existing tested rule was weakened;
5. lint, TypeScript, unit tests and the production build pass;
6. database-backed tests were run where the change touches data rules, or the
   reason they could not be run is reported;
7. the matching chapter in this book is updated.
