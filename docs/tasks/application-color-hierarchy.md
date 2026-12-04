# Application list and record color hierarchy

## Intent

The applications screen accumulated too many yellow surfaces. Yellow simultaneously marked the
active navigation item, application and next-step statuses, an unavailable feedback state and the
availability call to action. Together with the green Match Score and the red terminal stage, the
list read as several competing signals.

The chosen direction keeps yellow for two jobs only:

- the current navigation location (existing sidebar treatment);
- an unfinished action inside an application card (`Do uzupełnienia`,
  `Poproszono o feedback`).

Stage labels and Match Score become neutral facts. A small semantic dot carries the terminal or
score state. The right rail uses one vertical rule instead of bordered panels nested inside the
card. On the record detail, the next-step card keeps its full border; only the palette changes.

## Acceptance criteria

- `application-stage` and `record-stage` use the muted paper surface, a thin line contour and a
  small status dot instead of a full semantic tint.
- `match-score` uses a neutral outlined chip and a small score-band dot; it keeps regular weight.
- `next-step-badge[data-incomplete="true"]` is the only yellow-highlighted status in the list and
  keeps a visible amber dot.
- The availability reminder has no fill or full border; it is a quiet underlined row.
- The application-card rail is separated by a single vertical rule that starts below Match Score
  and disappears in the single-column mobile layout. The rule spans the card row height.
- The nested next-step and feedback panels in the list have no border, background or padding of
  their own.
- The sent-application notice uses the neutral card surface instead of a yellow fill.
- The application record detail keeps the existing next-step card border; its stage/score facts
  use the same neutral treatment.
- No copy, route, domain operation or stored-data contract changes.
- Desktop/mobile layouts, focus states, contrast and empty/terminal cards remain intact.
- The availability reminder keeps at least a 24px target height while remaining visually quiet.

## Notes

- Preserve the brand-mark and active-navigation yellow.
- Keep the global yellow text selection; this task is limited to workspace facts and actions.
- `FEATURES.md` describes behavior; this is a presentation-only change and does not require a row
  update.

## Implementation

- Added `application-list-card-rail` around list-card secondary content so the vertical rule can
  begin below Match Score.
- Neutralized stage labels and Match Score, added small semantic dots, and made the incomplete
  next-step badge the single yellow action marker.
- Flattened the list next-step/feedback panels and availability reminder.
- Neutralized the sent-application notice and softened the card hover so neutral chips keep their
  shape. The card title and availability row no longer inherit the global yellow link hover: the
  whole card changes surface and the title gets an underline instead.
- Updated browser assertions for the new computed stage and score treatments and for the empty
  rail on terminal cards.
- Updated the active GUI note so later changes keep the neutral fact treatment.

## Validation

Executed with local Node 26.13.1 and the installed Chrome fallback:

- `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (71 unit tests),
  `npm run verify:packet` and `npm run build` passed.
- All 50 Chromium journeys passed (`prototype`, `next-steps`, `next-step-overview`,
  `rejection-feedback`, `posthog-privacy`) with `CI=1 PLAYWRIGHT_CHANNEL=chrome`.
- `npm run check` stopped before the remaining steps because the historical
  `docs/design-system/agent-kit` guard requires Node 24; the host provides Node 26.13.1. Its
  preceding `verify-kit.mjs` check passed with all 67 reference files unchanged. This is an
  environment/tooling constraint, not a failure of the change.
- Actual renders inspected at 1280/390 for the candidate list and record detail, plus the employer
  candidate list at 1280. The vertical rule starts below Match Score, disappears in the mobile
  single-column layout and is absent from cards without secondary content.
- Computed checks: stage `rgb(242, 237, 228)` with a 1px line inset; Match Score transparent with
  the same contour; status leftovers use red/green dots; the incomplete badge remains the only
  yellow fill; the availability reminder has no fill or border and a 42px two-line target height
  with a 24px minimum.
- Hover keeps the neutral chips readable against the softened card surface. The old yellow link
  hover on card titles is gone; the title underlines and the card surface changes instead.
- Score and incomplete-badge dots use darker color mixes so the small semantic marks remain
  legible against the neutral surfaces.
- Axe WCAG A/AA scans reported no violations on the list and record detail.
- Independent review found no blocking issues. Its actionable notes (tap target, hover contrast,
  card-title hover, empty-rail coverage and mobile spacing) were addressed before the final run.
- `FEATURES.md` was reviewed. This is a presentation-only change; routes, roles, copy, domain
  operations and stored data are unchanged.

## Design-system sync — v1.1 (2026-12-04)

Targeted refresh of the active design-system guidance; the remaining 28 component families stay as the 2026-11-10 v1 record.

- Updated the local `notes-z-atramentem` skill: color rules, status/score anatomy, application-list rail, availability reminder, decisions log, visual-example descriptions and optional tokens.
- Updated host contracts in `docs/design-system/HOST-COMPONENTS.md`, `RECORDS.md` (MatchScore) and `STATUS.md`.
- Updated designer documentation C20 and C21 in `components.md` and `index.html`, including anatomy, variants, tokens, geometry, typography, behavior, do/don't, accessibility and sources.
- Recaptured evidence S23, S24, S25, S37 and crops E21/E24 from the current application; refreshed manifest SHA-256 values, pixel dimensions and revision markers. The same captures refresh the skill's application examples.
- Added a v1.1 note explaining that only C20/C21 were revalidated; older employer record screenshots remain historical color evidence.

### Design-system validation

- Link check: 1393 HTML references and all Markdown links/anchors resolve; no missing files or targets.
- Local HTTP render: 1440/390/320 CSS px without horizontal overflow; search filters the index; updated images and tables render; Axe WCAG A/AA reports no violations.
- `node docs/design-system/verify-kit.mjs`: all 67 historical reference files unchanged. Full `npm run design-system:check` stops at the historical agent-kit Node 24 guard under Node 26.13.1.
- Application gate remains green: 71 unit tests, 50 Chromium journeys, formatting, lint, typecheck, packet and build.
- Not revalidated: all 30 families, screen-reader behavior and every terminal-state screenshot.
