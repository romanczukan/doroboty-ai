# Application card terminal states

## Intent and acceptance

Refine the application list cards in both roles:

- Show the recruitment stage as a color-coded label: green for `Zatrudnienie`, red for `Proces zakończony`/`Wycofana`, and the existing yellow treatment for active stages.
- Hide the “Kolejne kroki” panel for terminal applications (hired, rejected, withdrawn).
- On rejected cards, replace “Kolejne kroki” with the existing “Feedback po odrzuceniu” panel, using role-appropriate copy for candidates and employers.
- Preserve active next-step cards, availability reminders, search, card links and all feedback flows.
- Keep the detail view unchanged.

## Implementation

The list now renders the shared `.record-stage` label for every status and removed the one-off withdrawn badge. `NextStepSummary` renders only for `stage === "submitted"`. `FeedbackSummary` accepts an audience and shows candidate or employer wording for missing, requested and delivered feedback. Removed the now-unused `.application-status-withdrawn` rule and `Badge` import.

## Validation

- `npm run typecheck`, `npm run lint`, `npm test` (71 tests), `npm run build` and `npm run format:check` passed.
- Manual Chromium inspection of `/#/app/kandydaci` confirmed the green hired pill with no next steps, the red rejected pill with the employer feedback panel, and the active yellow card retaining “Kolejne kroki”.
- Playwright with the existing Chrome channel: 47 of 49 journeys passed; two setup timeouts while launching browser contexts under five workers passed on a single-worker rerun, so all 49 journeys pass.
- Full `./scripts/verify` remains blocked by the Node 24 requirement in the historical agent kit; unrelated application checks above were run separately.
