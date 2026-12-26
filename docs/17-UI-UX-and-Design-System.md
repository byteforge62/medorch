# 17 — UI/UX and Design System

## Identity

The product uses one visual language: **Clinical Cobalt & Bio-Teal**. An airy
porcelain canvas, white working sheets, cobalt as the working colour, and a
bio-teal accent that marks live synchronisation. The public landing page and the
authenticated workspace share the same tokens and illustration language.

There is no second theme system. The public site, auth screens, workspace and
design-system catalogue all read `src/app/globals.css`.

## Tokens

Defined as CSS custom properties under `:root` and exposed to Tailwind through
`@theme inline`.

### Colour

| Group | Tokens | Use |
| --- | --- | --- |
| Canvas | `--paper`, `--paper-deep`, `--sheet`, `--surface-subtle`, `--surface-muted` | Page and panel surfaces |
| Ink | `--ink`, `--ink-secondary`, `--ink-muted`, `--ink-subtle` | Text hierarchy |
| Structure | `--rule`, `--rule-soft`, `--rule-strong`, `--border-line` | Borders and dividers |
| Primary | `--pine`, `--pine-deep`, `--pine-bright`, `--pine-soft` | Cobalt actions and selection |
| Secondary | `--secondary`, `--brass` | Bio-teal vitality |
| Semantic | `--success`, `--warning`, `--danger`, `--info` (+ soft/border variants) | Status and feedback |
| Rail | `--rail`, `--rail-elevated`, `--rail-line`, `--rail-muted` | Dark navigation spine |
| Plate | `--plate-ink`, `--plate-ink-soft`, `--plate-line` | Text on inverted surfaces |
| Elevation | `--shadow-xs` … `--shadow-lg` | Cool slate shadows |

Semantic status colours are resolved through one shared contract,
`src/lib/operational-status.ts`, so a status means the same colour and label in
the workspace, badges, dashboards and alerts. Tests assert that no two schedule
states share a rail colour and that labels are stable.

### Type

- Display: Plus Jakarta Sans, weights 500–700, tight tracking on large headings.
- Body: Inter.
- Sizes are expressed in `rem` for shared classes and `px` for dense
  instrumentation.
- The previous micro-type floor (8.5–11px) was raised. Field labels are 12.5px
  sentence case and metadata is generally 11–12px. A small number of dense
  instrumentation labels (timeline hour marks, secondary timestamps) remain at
  10–10.5px; nothing in the operational workspace is smaller than 10px.
- Tabular numerals are reserved for times, codes, counts and identifiers.

### Spacing and shape

- A 4px spacing rhythm.
- Radii: `--radius-control` for inputs/buttons, `--radius-panel` for panels,
  full pill for badges and segmented controls.
- Panels are either `panel` (bordered, shadowed sheet) or `panel-flush` (a sheet
  with ruled internal sections). Not every data item is a card.

## Component inventory

### Primitives — `src/components/ui`

| Component | Purpose |
| --- | --- |
| `Button` | Primary / secondary / outline / ghost, sizes, loading |
| `Input`, `Select`, `Textarea`, `Field` | Labelled controls with hint/error |
| `Badge`, `StatusPill` | Compact state labels |
| `Tabs` | Accessible tab set with reduced-motion indicator |
| `Drawer` | Overlay surface |
| `Surface` | Grouping and ruled data |
| `PageHeader` | Title, meta, description, actions |
| `Indicators`, `Type` | Readouts and typographic helpers |
| `LoadingState`, `SkeletonCard` | Busy states |
| `EmptyState`, `ErrorState` | Explicit no-data and failure states |
| `SiteNav` | Public navigation |

### Layout — `src/components/layout`

- `AppShell` — rail plus daybook canvas, mobile drawer state.
- `Sidebar` — role-filtered navigation, groups, identity footer.
- `Header` — navigation toggle, clock, identity, alert centre.

### Feature surfaces

Dashboards, schedule workspace/detail, management registers, alert centre,
auth screens. Their internal composition is described in the feature chapters.

## Layout rules

- The application is information-dense but calm: one primary action per region,
  secondary actions subordinate.
- Content sits on the canvas; modules own their working surfaces. Avoid nesting
  every section in a card.
- Tables and lists use ruled rows rather than separate cards per record.
- Status is conveyed by label **and** colour, never colour alone.
- Destructive actions are not styled as primary.
- Left alignment is the default; centring is reserved for genuinely centred
  content such as empty states and auth forms.

## Responsive behaviour

| Breakpoint | Behaviour |
| --- | --- |
| `< lg` | Sidebar becomes an overlay drawer; the header shows the toggle |
| `sm` | Two-column metric and detail grids; stacked rows become columns |
| `lg` | Persistent 17rem rail; content offset |
| `xl` | Multi-column dashboard boards and a two-column schedule detail |

- Schedule timeline and lists scroll or stack rather than shrinking targets.
- Dialogs are constrained to `max-h-[100dvh]` and scroll internally, with fixed
  header/footer actions.
- Forms stack fields on narrow screens.
- The workspace week strip and toolbar wrap rather than overflow.

## Interaction and motion

- Short page-enter and modal-enter transitions; no continuous or bouncing
  animation.
- `prefers-reduced-motion: reduce` disables transitions and animations.
- Hover states are restrained (background and border changes, no lifts or
  glows).
- The tab indicator uses `framer-motion` with reduced-motion detection.

## Accessibility

- Native semantics first: `button`, `a`, `label`, `select`, `textarea`, `dl`,
  `ol`/`ul`.
- Visible focus styles from the token ring.
- `aria-current="page"` on the active navigation item.
- `aria-controls` resolves between the navigation toggle and `#primary-navigation`.
- Repeated controls get contextual accessible names, for example
  "View schedule for <procedure>".
- Status changes and errors use `role="alert"`/`role="status"` where appropriate.
- Loading boundaries expose a busy state.
- Colour contrast targets 4.5:1 for body text on paper and sheet.
- Tests cover accessible names, landmarks, the loading boundary and the error
  boundary for schedules.

Not verified: a full screen-reader walkthrough, automated axe/Lighthouse audit,
or a manual keyboard traversal of every screen. See
[Known limitations](./26-Known-Limitations.md).

## Design-system catalogue

`/design-system` and its sub-routes render the primitives and tokens for
inspection. They are internal documentation pages, not product features, and
they are not linked from the operational navigation.

The public documentation portal at `/docs` uses the same tokens, typography and
focus styles. Its layout components live under `src/features/docs/components/`,
and empty screenshot slots render a labelled placeholder.

## Recent refinements in this pass

- Removed the body dot-grid texture and decorative accent strips from panels and
  metric cards.
- Removed glows from primary buttons, tabs and metric layers; reduced hover
  movement.
- Raised shared micro-type (`.eyebrow`, `.ui-kicker`, field labels, header
  identity, nav group labels).
- Rewrote `EmptyState` and `ErrorState` as left-aligned notices without icon
  plates.
- Increased sidebar navigation to 13px and identity text to 11–12.5px.
- Removed derived "live" theatre-day claims that were not backed by a feed.
- Added the Alerts destination to the sidebar for all roles.
- Replaced the last 9–10px labels in the alert workspace and patient dashboard
  date block with readable sizes.

## Known design gaps

- Dense timeline labels can still feel small on low-DPI displays.
- No print stylesheet for a theatre day sheet.
- No high-contrast or forced-colours theme.
- The landing page contains multiple historical design variants
  (`cobalt`, `clinical`, `system`); only the composed landing and preview routes
  are reachable, and the variants remain as design references.

## Related chapters

- [Frontend architecture](./06-Frontend-Architecture.md)
- [Accessibility in testing](./20-Testing.md)
- [Known limitations](./26-Known-Limitations.md)
