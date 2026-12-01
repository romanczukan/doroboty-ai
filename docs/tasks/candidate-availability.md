# Candidate availability

## Goal

Let a candidate describe and update when they can start a new job from their application details.

## Context

Availability belongs to an application. The editor is available from the candidate's own application details. Its value is free text because a calendar date is not always known. Candidates can opt in to copying a saved value to all of their applications.

## Acceptance criteria

- After saving, the input becomes plain text and the action becomes “Edytuj”.
- A candidate can enter, save and later update a free-text start-availability statement on their own application detail.
- A withdrawn application shows the statement as read-only text without an edit action.
- Without the checkbox, the value persists only on the current application; with it, the value is copied to all applications for that candidate.
- Recruiters see the current value for the application in candidate details; they cannot edit it.
- Submitted answer/CV snapshots remain unchanged.
- Existing version-1 saves and imports without availability continue to load.
- The field has an accessible label, sensible length limit and save feedback.

## Implementation areas

- `src/features/prototype/model.ts`: application data, backward-compatible parsing and owner-checked action.
- `src/features/prototype/candidate-application.tsx`: candidate-only editor in application details.
- `src/features/prototype/application-record.tsx`: read-only availability in recruiter details.
- `src/app/records.css`: detail-sheet spacing on desktop and mobile.
- `FEATURES.md`: candidate application-detail behavior.

## Validation

- Passed `npm run typecheck`.
- Passed `npm run lint`.
- Passed `npm run build`; Vite reported existing Zod annotation and bundle-size advisories.
- Passed Prettier checks for the changed source/docs and `git diff --check`.
- Automated tests and browser journeys were not run.
