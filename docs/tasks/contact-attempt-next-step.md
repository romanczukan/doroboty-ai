# Contact attempt next step

## Intent and acceptance criteria

Recruiters planning a next step can choose "Próba kontaktu" from the existing
"Kolejny krok" dropdown. It joins the fixed presets and behaves like a meeting:
the optional schedule uses a Polish `Europe/Warsaw` date and time, and the form
labels the date field "Data kontaktu" instead of the shared "Data spotkania".

Acceptance criteria:

- The "Kolejny krok" dropdown lists "Próba kontaktu" before the existing presets.
- A contact attempt stores the fixed kind `contact` with an optional datetime; a
  date without a time is not accepted, matching the meeting steps.
- The editor labels its date input "Data kontaktu"; the time, comment and
  validation behavior stay shared with other meeting steps.
- Candidate and employer cards, overview panels and process history render the
  preset label through the existing shared `nextStepLabel` helper.
- Storage validation accepts old saves unchanged; no migration or reset occurs.
- Keyboard focus, error states and existing date/time rules remain intact.

## Validation plan

- Unit coverage for planning, label, Polish date formatting, history and storage
  round-trips, plus rejection of a date-only contact attempt.
- Browser journey for employer creation, the "Data kontaktu" label, saving,
  persistence and candidate visibility.
- Run `./scripts/verify` and report what actually executed.

## Results

- Added the `contact` variant to the shared next-step schema and the
  "Próba kontaktu" preset to the dropdown; it supports the same optional Polish
  wall-time scheduling as interviews and technical evaluations.
- The date input is labelled "Data kontaktu" for this kind; hints, comment rules,
  completion and terminal behavior are unchanged.
- Added unit and browser coverage for the new preset.
- Validation: `./scripts/verify` passed under Node 24 via `npx -p node@24` with
  `PLAYWRIGHT_CHANNEL=chrome`: formatting, immutable 67-file design-system kit
  and six renderer tests, ESLint, TypeScript, 65 unit scenarios, the 120-journey
  baseline packet, production build and all 47 browser journeys.
- Separate review confirmed the change is additive: old saves remain valid, the
  shared kind list drives the dropdown, authorization/stage rules are untouched,
  and no free text is added to analytics. No outstanding findings.

Changes remain uncommitted on `main`; no commit, merge or push was performed.
