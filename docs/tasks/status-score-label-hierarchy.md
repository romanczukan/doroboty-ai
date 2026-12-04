# Status and Match Score label hierarchy

## Intent and acceptance

Make recruitment stage labels easier to scan than the supporting Match Score fact:

- Stage pills (`Aplikacja wysłana`, `W procesie`, `Proces zakończony`, `Wycofana`, `Zatrudnienie`) use a stronger tint and semibold text.
- Match Score keeps its red → orange → yellow → green bands but uses a paler tint and regular text weight.
- Preserve Polish labels, thresholds, noninteractive semantics, focus treatment and all existing flows.
- Check the record header, both role lists, mobile wrapping and contrast after the change; run the project gate.

## Implementation

Changed only host presentation: `.record-stage` and `.application-status-withdrawn` fills/weights in `src/app/records.css` and `src/app/workspace.css`, plus the shared `.match-score` fill/weight in `src/app/notes-ink.css`. No domain, copy, route or interaction behavior changed, so FEATURES.md was reviewed and does not need updating.

## Validation

### Executed

- `npm run format:check` passed.
- `npm run lint`, `npm run typecheck`, `npm test` (65 tests) and `npm run build` passed.
- `node docs/design-system/verify-kit.mjs` passed (67 reference files unchanged). The nested agent-kit check could not run because it hard-requires Node 24 and the host has Node 26.13.1.
- Manual Chromium inspection through the in-app browser covered the employer record header and candidate applications list. Stage pills compute to a stronger tint at `font-weight: 600`; Match Score computes to a 26% tint at `font-weight: 400`. Ink contrast across all stage states and score bands measured 10.75:1–16.95:1.
- `npx playwright test tests/e2e/prototype.spec.ts --grep "published job|process sheet keeps notes"` could not start: the provisioned Playwright Chromium headless shell is absent. Browser binaries were not installed automatically per AGENTS.md.

### Not verified

- Full `./scripts/verify` and browser journeys remain unexecuted in this environment until Node 24 and the Playwright Chromium binary are provisioned.
- Viewport-level mobile/320px wrapping was not re-run; the desktop list and header were inspected, and only color and font weight changed.
