# Separate date and time in next-step planning

## Intent and acceptance criteria

The recruiter's “Kolejne kroki” editor used a native `datetime-local` input. On
desktop Chrome the calendar popup only selects a date, so recruiters could not
pick the meeting hour from the visible picker even though the value required it.
The editor should make the hour an explicit, separately labelled control.

Acceptance criteria:

- Interview, technical evaluation and custom steps render a date input and a
  time input side by side; feedback keeps its date-only field.
- The time value stays Polish wall time (`Europe/Warsaw`) and is combined with
  the date before validation and storage, so stored instants do not change.
- A date without an hour (or an hour without a date) shows a Polish inline error
  and focuses the missing control instead of silently dropping the value.
- Editing an existing meeting prefills both controls; switching between feedback
  and meeting steps still clears stale values.
- Keyboard focus after opening and after validation, axe checks and
  1280/390/320 px layouts remain valid.

## Validation plan

- Browser journey for filling date and time separately, rescheduling, custom
  steps, feedback date-only, missing-hour validation and narrow screens.
- `npm run check` / `./scripts/verify` for formatting, lint, types, unit tests,
  build and browser journeys.

## Results

- Replaced the single `datetime-local` field with a native date input and a
  separate time input. Preset meetings are labelled “Data spotkania” and
  “Godzina”; custom steps use “Data” and “Godzina”; feedback keeps a single
  “Termin przekazania feedbacku” date field.
- Added a narrow-screen stack for the two controls. Values are combined into the
  existing `YYYY-MM-DDTHH:mm` wall-time string, so `meetingInputToInstant`,
  history, storage and Europe/Warsaw DST validation are unchanged.
- Added “Podaj datę.” and “Podaj godzinę.” validation with focus on the missing
  control; the error clears as soon as that control receives a value.
- Browser journeys were updated to fill both controls and now assert the
  missing-hour error. The four next-step journeys pass with
  `PLAYWRIGHT_CHANNEL=chrome` after a production build.
- `FEATURES.md` was reviewed and does not need an update: EMP-11 already states
  that meetings use optional `Europe/Warsaw` dates and that stored planning data
  is unchanged; this change only makes the hour selectable in the editor UI.
- Full `npm run check` passed under Node v24.23.0 with
  `PLAYWRIGHT_CHANNEL=chrome`: formatting, immutable design-system kit, ESLint,
  TypeScript, 52 unit scenarios, participant-packet check and production build.
  The default-parallel browser run hit two Chrome launch timeouts before any
  page loaded; the complete suite passed 40/40 with `--workers=4`, and the four
  next-step journeys also passed on their own.
- Inspected the editor at 1280 px and 390 px: date and time sit side by side on
  wide screens and stack into full-width fields on narrow screens without
  horizontal overflow.
- Changes are committed locally on `main` and were not pushed.
