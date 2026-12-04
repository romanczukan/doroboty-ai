# Remove the public candidate comment from stage changes

## Intent and acceptance criteria

The employer candidate detail no longer offers the optional public comment next to the private
recruiting note. A stage change only records the private note and, for rejection, the close reason.

Acceptance criteria:

- The "Komentarz dla kandydata (opcjonalnie)" heading, hint and textarea are gone from
  `/#/app/kandydaci/:id` while the recruiting note remains.
- Stage changes no longer accept, validate, store or project a stage public comment.
- The next-step planning comment remains unchanged and still appears in the next-step card and
  chronological history for the candidate.
- Existing local saves and imports remain readable; older stage-comment fields are ignored.
- Unit and browser coverage match the reduced surface, and the format/lint/type/test/build gate
  passes.

## Results

- Removed the stage comment field and its local state from `RecruitingApplication`; the private
  recruiting note and terminal decision flow are unchanged.
- Removed `publicComment` from the stage action and stored stage event schema, and from stage
  history projection. The next-step `publicComment` source in `NextStepCard` now reads only next
  step updates.
- Updated unit and browser journeys to stop filling or asserting the removed stage comment.
- Updated `FEATURES.md` rows CAN-15 and EMP-09 to drop public stage comments while keeping
  next-step comments documented.

## Validation

- `prettier --check`, ESLint, TypeScript, 65 unit tests, participant-packet verification and the
  production build passed under Node.js 26.13.1.
- All 47 Chromium browser journeys passed with `CI=1 PLAYWRIGHT_CHANNEL=chrome`.
- `./scripts/verify` stopped at the design-system kit check because that script requires Node.js
  24 exactly while Node.js 26.13.1 is installed in this environment. No design-system files
  changed.
