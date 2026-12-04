# End-process confirmation with a reason

## Intent and acceptance criteria

Both employer terminal buttons now open a confirmation dialog instead of writing the decision immediately.

Decisions confirmed with the user:

- Hire opens a confirmation dialog without a reason.
- Rejection opens a dialog with a required reason and a final confirmation.
- Available reasons: "Kandydatura odrzucona", "Brak możliwości kontynuowania rekrutacji" and "Inne".
- "Inne" requires custom text of at most 50 characters.
- The selected reason is visible to both the candidate and the employer in the process history.
- The existing private recruiting note and optional public candidate comment remain unchanged.

Acceptance criteria:

- Clicking "Zatrudnienie" or "Proces zakończony" does not change the stage until the dialog is confirmed.
- Cancelling or pressing Escape leaves the application unchanged and returns focus to the trigger.
- Rejection cannot be submitted without a reason; "Inne" cannot be submitted without text.
- The reason is stored with the rejected stage event, survives reload/export/import and appears in chronological history for both roles.
- Older rejected records without a reason still load and render without an invented reason.
- Keyboard focus, validation messages, desktop/mobile layout and axe checks pass.

## Validation plan

- Unit coverage for required reasons, custom text trimming/length, history projection and legacy compatibility.
- Browser journeys for cancel/focus, validation, preset and custom reasons, hire confirmation, reload and candidate visibility.
- Run `./scripts/verify` under Node 24 and inspect desktop/mobile renders.

## Results

- Added a shared `EndProcessDialog` with a hire confirmation and a rejection reason form.
- Added a validated `closeReason` field to terminal stage events. Rejections require one of the three reasons; "Inne" requires trimmed 1–50-character text.
- History projects "Powód zakończenia: …" for both audiences, and the terminal next-step card repeats it near the top of the record. Existing private notes and public comments remain separate.
- Legacy rejected events default to no reason, so old saves and imports stay compatible.
- Full `CI=1 PLAYWRIGHT_CHANNEL=chrome npm run check` under Node 24.22.2 passed: formatting, immutable design-system kit, ESLint, TypeScript, 64 unit tests, baseline packet, production build and 44 browser journeys at two workers.
- Inspected desktop and 390 px mobile captures. The mobile full-page capture repeated the sticky page chrome, so the dialog was inspected in a viewport capture instead.
- `npm run build` passed with the existing Zod annotation and bundle-size warnings. No dependencies were added.
