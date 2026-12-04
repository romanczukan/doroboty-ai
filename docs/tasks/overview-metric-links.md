# Clickable overview metric cards

## Intent and acceptance criteria

Make the three count cards on the workspace overview open the matching left-side navigation tabs instead of being static facts.

- Candidate "Aplikacje" and "W trakcie procesu" open `/#/app/aplikacje` ("Moje aplikacje").
- Candidate "Zapisane oferty" opens `/#/app/zapisane` ("Zapisane oferty").
- The employer overview keeps its role boundary: "Aplikacje" and "W trakcie procesu" open "Kandydaci", and "Twoje oferty" opens "Moje oferty".
- Each card is one keyboard-focusable link with a visible focus outline on the whole card and hover feedback.
- Counts, labels, layout and existing workspace actions remain unchanged.

## Validation plan

- Browser journey follows each candidate overview card and confirms the destination and sidebar selection.
- Check the employer destinations and keyboard focus.
- Run `./scripts/verify`; report the checks that actually ran.

## Results

- The metric cards now render as React Router links with a shared whole-card hover/focus recipe.
- The browser journey follows every candidate card by keyboard and checks the active left-side tab; it also checks the employer destinations.
- `CI=1 PLAYWRIGHT_CHANNEL=chrome ./scripts/verify` under Node 24: formatting, 67-file design-system integrity and six kit checks, lint, types, 71 unit tests, baseline packet, static build and 51 browser journeys passed. Existing nonblocking bundle-size and Rollup comment warnings remain.

## Separate review

- Re-read the diff against the screenshot: only the three count cards became links; labels, counts, grid, following actions and role routes are unchanged.
- Each card is one link, so keyboard users get one focus stop and the shared outline surrounds the whole card. Hover changes the card surface and underlines the label without adding a new icon or changing copy.
- Candidate and employer route boundaries match the existing sidebar tabs; no new route or state was introduced. FEATURES.md CAN-01 and EMP-01 were updated.
