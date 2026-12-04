# Hide candidate availability after rejection

## Intent and acceptance criteria

When an application is rejected, the candidate should no longer see the option to specify their
availability to start work.

Acceptance criteria:

- A rejected application detail does not render the candidate availability section, its value or
  its edit action.
- The employer process view still shows the previously submitted availability summary.
- The candidate applications list keeps omitting the availability reminder for rejected cards.
- Other terminal states keep their current behaviour: withdrawn remains read-only.
- Format, lint, type, unit, build and browser journeys pass.

## Results

- `CandidateApplication` now renders `CandidateAvailability` only when the stage is not
  `rejected`. Existing availability data and the employer summary are preserved.
- Extended the rejection feedback browser journeys to assert the hidden candidate section, no
  edit form and no list reminder.
- Updated FEATURES.md row CAN-15.

## Validation

- `npm run format:check`, `npm run lint`, `npm run typecheck`, 71 unit scenarios, the participant
  packet check and the production build passed.
- All 49 Chromium journeys passed with `PLAYWRIGHT_CHANNEL=chrome`.
- `npm run design-system:check` still stops at the agent-kit Node.js 24 requirement in the current
  Node.js 26.13.1 environment; no design-system files changed.

## Separate final review

Reviewed the candidate/employer projections, retained saved availability data, unchanged withdrawn
read-only behaviour and the rejected-card reminder. `git diff --check` passed.
