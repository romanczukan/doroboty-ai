# Clickable application cards

## Intent and acceptance criteria

Make the whole application card open its detail in both the candidate "Moje aplikacje" list and the employer "Kandydaci" list, instead of requiring a click on the title or candidate name.

- Clicking the title link keeps working.
- Clicking the match score, summary, next-step panel or empty card padding opens the same application detail.
- The card remains one keyboard-focusable link with a visible focus outline on the whole card.
- Candidate and employer route boundaries stay unchanged.

## Validation plan

- Browser journey clicking a non-title area of a candidate card and an employer card.
- `./scripts/verify` including desktop/mobile and accessibility checks.

## Results

- Added a card-wide link hit area with hover and focus-within feedback in the shared application list.
- Browser journey covers non-title clicks in both role lists.
- `CI=1 PLAYWRIGHT_CHANNEL=chrome ./scripts/verify`: formatting, design-system integrity, lint, types, 64 unit tests, baseline packet, build and 45 browser journeys passed.
