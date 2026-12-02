# 14 — Notes and Alerts

## Schedule notes

Two distinct concepts share the word "note":

1. **Clinical notes** — the `Schedule.clinicalNotes` text field, entered in the
   schedule form and shown on the detail screen to ADMIN and DOCTOR only.
2. **Case notes** — rows in `ScheduleNote`, authored and timestamped, with edit
   and delete for their author.

This chapter covers case notes; clinical notes are part of the schedule record.

### Model and API

`ScheduleNote` stores `scheduleId`, `authorId`, `content` (1–5,000 characters),
`createdAt` and `updatedAt`.

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/api/schedules/{id}/notes` | `schedules:notes:manage` |
| POST | `/api/schedules/{id}/notes` | `schedules:notes:manage` |
| PATCH | `/api/schedules/{id}/notes/{noteId}` | `schedules:notes:manage` + author |
| DELETE | `/api/schedules/{id}/notes/{noteId}` | `schedules:notes:manage` + author |

`GET` requires the manage permission rather than the read permission. OT staff
therefore cannot read case notes at all, consistent with the detail redaction
that returns an empty notes array to them.

### Authorization

- ADMIN and DOCTOR may create notes on any schedule.
- Update and delete require `note.authorId === session.user.id`. An
  administrator cannot edit or delete another person's note through the API.
- A note id that belongs to another schedule returns `SCHEDULE_NOTE_NOT_FOUND`.
- Deleting a schedule cascades its notes; deleting a user with notes is
  restricted.

### Persistence and ordering

Notes are persisted in PostgreSQL and returned newest first. Each write and its
audit record are committed in one transaction. The detail screen also orders by
the API response and updates local state after edit/delete without refetching.

### UI

The "Case notes" section lists author, timestamp and content. The author sees
"Edit" and "Delete"; delete asks for confirmation. A textarea at the bottom adds
a note. Empty state: "No notes added yet." Failures appear inline and the loaded
note is not removed from the screen.

No note is silently discarded: a failed create leaves the text in the textarea.

## Alerts

### Model

`Alert` is addressed to one `User` and may link to a `Schedule`. It has a type
(`SCHEDULE`, `RESOURCE`, `SYSTEM`, `MAINTENANCE`), title (1–200), message
(1–1,000), severity (`INFO`, `WARNING`, `CRITICAL`), `isRead`/`readAt` and a
creation timestamp.

### Generation

Alerts are **not generated automatically** by schedule, room or equipment
events. There is no trigger, job or service hook. Alerts come from two sources:

1. the deterministic seed, which creates a small set of example alerts;
2. explicit creation through `POST /api/alerts` by an administrator, doctor or
   OT staff member.

Operational signals shown elsewhere — unavailable theatres, inactive surgeons,
missing staff, equipment due for maintenance — are derived live by the
dashboard and workspace from register data. They are not persisted as alerts
unless a user creates one.

This distinction matters: the dashboard is not a notification system, and an
alert existing does not mean an event generated it.

### API and rules

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/alerts` | `alerts:read`; non-admins see only their own |
| POST | `/api/alerts` | `alerts:create` (ADMIN, DOCTOR, OT_STAFF) |
| GET | `/api/alerts/{id}` | `alerts:read` + ownership for non-admins |
| PATCH | `/api/alerts/{id}` | `alerts:update` (ADMIN) or `alerts:update:own` + ownership |
| DELETE | `/api/alerts/{id}` | `alerts:delete` (ADMIN) or `alerts:delete:own` + ownership |
| PATCH | `/api/alerts/{id}/read` | alert update permission + ownership |
| PATCH | `/api/alerts/read-all` | alert update permission; self or ADMIN |

Query filters on `GET /api/alerts`: `userId`, `isRead` (`true`/`false`),
`severity`, `type`. For non-administrators the service overrides `userId` to the
caller, so a crafted query cannot widen scope.

### Recipient rule

Only an administrator can address an alert to another account. For every other
role the service forces `userId` to the caller's id, even if the request body
names someone else. The alert composer already hides the recipient selector for
non-admins; the service now enforces the same rule. This closed a gap where a
doctor or OT staff member could have dispatched an alert to any user through a
direct API call.

`createAlert` validates that the recipient exists and, when a schedule is linked,
that the schedule exists. The write and its audit record are transactional.

### Read state and dismissal

- Marking read sets `isRead = true` and `readAt = now`; marking unread clears
  `readAt`. A conditional update makes repeated calls harmless.
- "Mark all read" updates only the caller's unread alerts (or the target user's,
  for an administrator) and writes one audit record.
- Dismissal is a hard delete of the alert row (cascading from schedule/user
  deletes also removes alerts). The UI calls it "Dismiss" and removes the row
  from the list on success.
- There is no soft-delete or archive. A dismissed alert is gone.

### UI

`/alerts` renders `AlertsWorkspace`:

- register ordered unread-first, then newest;
- All/Unread filter with counts;
- severity badge, type, timestamp, recipient (admin view) and linked procedure;
- mark read, dismiss, and administrator edit;
- administrator composer to dispatch an alert to a user with an optional linked
  case;
- refresh and mark-all-read;
- loading, empty, error and partial-error states.

The header `AlertCenter` shows recent alerts and unread count, with links to the
full register. The admin dashboard includes an alert decision queue that marks
alerts read.

### Duplicate prevention

There is none. Posting the same alert twice creates two rows. The UI disables
the submit button while in flight, which prevents an ordinary double-click, but
the API is not idempotent.

### Permissions summary

| Operation | ADMIN | DOCTOR | OT_STAFF | PATIENT |
| --- | :-: | :-: | :-: | :-: |
| Read own alerts | ✓ | ✓ | ✓ | ✓ |
| Read all alerts | ✓ | — | — | — |
| Create for self | ✓ | ✓ | ✓ | — |
| Create for others | ✓ | — | — | — |
| Edit any alert | ✓ | — | — | — |
| Edit own alert | ✓ | ✓ | ✓ | ✓ |
| Dismiss any alert | ✓ | — | — | — |
| Dismiss own alert | ✓ | ✓ | ✓ | ✓ |

## Related chapters

- [Dashboard and analytics](./15-Dashboard-and-Analytics.md)
- [Role-based permissions](./05-Role-Based-Permissions.md)
- [Known limitations](./26-Known-Limitations.md)
