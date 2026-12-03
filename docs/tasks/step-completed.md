# Mark a planned next step as completed

## Intent and acceptance criteria

Add an employer-only "Krok zrealizowany" action to an existing planned next step. It must work whether the step has a scheduled date or not, and whether that date is in the past or the future. The action opens a small date-only form for the actual completion date. The completion is stored in the recruitment history as a result the candidate can read, without exposing any employer controls. It must not advance the recruitment stage, and the existing "Zmień ustalenia" option remains unchanged.

Decisions confirmed with the user:

- Completing a step closes only the plan; the stage is changed separately.
- The card keeps showing the completed step and its completion date until a new step is planned.
- The completion date defaults to today in Poland and cannot be in the future.
- The history entry contains only the step name and the actual completion date.

## Validation plan

- Unit coverage for dated and undated steps, future scheduled dates, completion-date validation, Polish calendar days, history projection, next-step planning after completion, role/company boundaries and version-1 compatibility.
- Browser journey for the employer form, future-date error, completed card/history result, candidate read-only view and planning the next step.
- Run `./scripts/verify` and inspect desktop/mobile rendering plus accessibility.

## Results

- Added an employer-only `complete_step` domain operation. It validates employer/company ownership, the active nonterminal plan, and a date-only completion date no later than today in Europe/Warsaw. It closes the plan without changing the stage or stage events.
- Extended next-step update history with a version-1-compatible `completedOn` field defaulting to `null`. Manual completions store both the audit timestamp and the actual completion date.
- The employer card now offers "Krok zrealizowany" beside the unchanged "Zmień ustalenia" action, including for undated and past/future scheduled steps. The small form defaults to today, rejects future dates and preserves focus on open, save and cancel.
- After completion the card and list summary show the completed step and actual date with a "Zrealizowano" status. Candidates see the result in the card and chronological history without any completion controls.
- History projects "Krok zrealizowany" with the step name and actual date. Automatic completion caused by marking the first conversation held keeps its existing stage-event-only presentation.
- Unit coverage includes dated/undated completion, future scheduled dates, future/invalid completion dates, Polish calendar days, role/company/terminal boundaries, history projection, planning the next step after completion, export/reload and old saves defaulting the new field.
- Browser coverage includes planning, cancellation focus, future-date validation, employer completion, history result, candidate read-only view, mobile widths, axe and planning a next step afterwards.
- `PLAYWRIGHT_CHANNEL=chrome npm run check` passed on Node 24.23.0: formatting, immutable design-system kit, ESLint, TypeScript, 56 unit tests, baseline packet verification, production build and all 41 browser journeys. The system Node 26 is rejected by the design-system check, so the verification used a local Node 24 binary. No dependencies were added.
- The first full browser run had one non-reproducible horizontal-overflow failure in the pre-existing long-comment planning journey. A later run at five workers hit two Chrome launch/context timeouts instead of assertion failures. Both journeys passed alone, with two workers and in the final two-worker full suite, without changes to that pre-existing test.
- Inspected the completed employer desktop and candidate mobile renders under ignored `artifacts/step-completed/`. The existing Vite/Zod annotation and bundle-size warnings remain nonblocking.

## Separate final review

Reviewed the tracked diff, including schema defaults, authorization before mutation, date-only validation, Polish calendar-day handling, history projection, candidate read-only rendering, focus flow, list summaries and version-1 compatibility. `git diff --check` passed. No outstanding functional findings remain after the review.
