# Terminal status colors in the record header

## Intent and acceptance criteria

Improve the color coding of the status label at the top of the application record.

- Hired applications use the green success token.
- Rejected and withdrawn applications use the red error token.
- Active "Aplikacja wysłana" and "W procesie" labels keep the existing paper/yellow treatment.
- The change applies only to the record header, not to lists or the next-step card.

Acceptance criteria:

- `data-stage="hired"` renders a green background and a readable dark-green foreground.
- `data-stage="rejected"` and `data-stage="withdrawn"` render the red background and readable dark-red foreground.
- Existing focus behavior, derived statuses and text labels remain unchanged.
- Automated contrast/axe checks still pass.

## Validation plan

- Browser assertions for the computed terminal badge backgrounds and `data-stage`.
- Run the full `npm run check` gate under Node 24 and inspect desktop/mobile records.

## Results

- Added green and red token-based variants for the header status label; active labels keep the existing treatment.
- `data-stage="hired"` uses `--gui-success-transparent` with a dark-green mix; `rejected` and `withdrawn` share the red error treatment.
- Browser coverage asserts the hired and rejected `data-stage` values and computed backgrounds.
- Full `CI=1 PLAYWRIGHT_CHANNEL=chrome npm run check` passed under Node 24.22.2: formatting, design-system kit, ESLint, TypeScript, 64 unit tests, baseline packet, production build and 44 browser journeys.
- No new dependencies were added. Existing build warnings remain unchanged.
