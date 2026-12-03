# Recruiter next-step overview on the candidate list

## Intent and acceptance criteria

Add an employer-only, compact overview at the top of the candidates page, above the search
field. It helps the recruiter see at a glance which applications have no settled next step and
which dated steps are coming up, without opening each record.

Decisions confirmed with the user:

- "Oczekujące" contains every active application without a dated next step: no plan, a plan
  without a date, and a plan already marked as realized that still needs a follow-up plan.
- Dated steps whose scheduled date has passed remain on "Najbliższe wydarzenia", sorted first
  and marked "Zaległe".
- Each list shows at most five records and expands with a "Pokaż wszystkie" control.
- No demo applications are added to the initial scenario.

Acceptance criteria:

- The overview is rendered only for the employer and only within the current company scope.
- Terminal applications (withdrawn, rejected, hired) are omitted from both lists.
- "Oczekujące" is ordered by last activity, longest waiting first.
- "Najbliższe wydarzenia" is ordered chronologically from the earliest scheduled step.
- Records are compact rows with the candidate, job, next-step status, date or missing-date
  hint, and an overdue marker where relevant; the whole row links to the application record.
- The overview is independent of the candidate search field and does not replace the full list.
- Desktop, narrow-screen, keyboard and screen-reader access remain available.

## Validation plan

- Unit coverage for the terminal exclusion, pending classification (no step, undated, completed),
  chronological event ordering, past/future/date-only overdue handling and pending order.
- Browser journey for both lists, overdue marking, expansion, row navigation, company scoping,
  responsive widths and axe on the overview.
- Update the product behavior register and run `./scripts/verify`.

## Results

- Added a pure `nextStepOverview` projection and a `NextStepOverview` panel above the candidate
  search. It is scoped to the current company by the candidate page and stays out of the candidate
  experience.
- "Oczekujące" classifies active applications without a dated step, including a plan with no date
  and a just-realized plan that still needs a follow-up. It is ordered by the latest stage or
  planning activity, longest waiting first.
- "Najbliższe wydarzenia" lists dated steps chronologically. Passed meeting times and feedback
  deadline days remain first and carry a "Zaległe" marker; a feedback deadline is overdue only
  after its whole Polish calendar day.
- Both lists show five rows by default, with a "Pokaż wszystkie" / "Zwiń listę" control. Every
  compact row links to the application record and shows the candidate, job, step status and date
  or missing-date hint. Terminal applications are omitted.
- The overview is independent of the candidate search and does not replace the full list; it hides
  itself when the company has no active applications.
- Unit coverage covers terminal exclusion, pending classification and ordering, completed plans,
  chronological ordering and past/today/future overdue handling.
- A browser journey covers both lists, overdue marking, expansion, row navigation, search
  independence, company scoping, axe and widths from 1280px down to 320px.
- `PLAYWRIGHT_CHANNEL=chrome ./scripts/verify` passed with Node 24.22.2: formatting, immutable
  design-system kit, ESLint, TypeScript, 60 unit tests, packet verification, production build and
  all 42 browser journeys. The pre-existing Zod/Vite annotation and bundle-size warnings remain
  nonblocking. No dependencies were added.
- Inspected the desktop and mobile renders under ignored `artifacts/next-step-overview/`.

## Separate final review

Reviewed the changed page composition, pure projection, ordering rules, Polish calendar-day
handling, completed-plan classification, company scope, terminal filtering, row link semantics,
expansion control, focus/hover treatment and narrow-screen reflow. Confirmed the overview reads the
existing scenario only, adds no persistence, schema, analytics or network behavior, and leaves the
candidate view unchanged. `git diff --check` passed; no outstanding functional findings.
