# Withdrawn application visibility

## Goal

Make withdrawn applications easy to recognise without hiding them from the employer candidate
list.

## Context

Withdrawn applications currently rank wherever they happen to sit in the scenario order and show
the same plain stage text as active applications. The record header also uses the standard yellow
stage badge for every stage.

## Acceptance criteria

- The employer candidate list keeps withdrawn applications visible but sorts them below all other
  stages; the relative order of the remaining records is unchanged.
- A withdrawn row shows “Wycofana” as a red-toned badge instead of plain text.
- The record detail header stage badge turns red for withdrawn applications.
- Availability on a withdrawn application is read-only: no editor and no edit action.
- Text remains legible and the badge does not rely on colour alone, because the label stays
  “Wycofana”.
- Search still filters before ordering.

## Implementation areas

- `src/features/prototype/workspace.tsx`: stable withdrawn-last ordering in the employer list and
  the red badge for withdrawn rows.
- `src/features/prototype/application-record.tsx`: stage data attribute for the detail header.
- `src/features/prototype/candidate-application.tsx`: read-only availability for withdrawn
  applications.
- `src/app/workspace.css` and `src/app/records.css`: red withdrawn badge styling in both places.
- `FEATURES.md`: employer list/detail and candidate withdrawal status behavior.

## Validation

- Passed `prettier --check`, `npm run lint`, `npm run typecheck`, `npm test` (49 tests) and
  `npm run build`.
- Passed the full Playwright suite against the system Chrome channel (39 tests); one transient
  browser-context timeout was re-run successfully.
- The withdrawal journey asserts that availability is editable before withdrawal and becomes
  read-only text without an edit action afterwards.
- The legacy candidate-record snapshot test now expects the intentional availability textbox
  instead of asserting that no textbox exists.
- `npm run check` cannot complete in this environment because the design-system agent kit requires
  Node.js 24 while the host runs Node.js 26; every other stage was run separately.
