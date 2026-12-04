# Candidate availability reminder on application cards

## Intent and acceptance criteria

Encourage candidates who have not provided availability to complete it, without leaving the application list.

- On the candidate "Moje aplikacje" list, a card whose application has no availability shows a highlighted reminder below the "Kolejne kroki" panel with the text "Pomóż rekruterowi i określ swoją gotowość do pracy".
- The reminder does not appear for terminal applications (hired, rejected or withdrawn), because their process has ended and withdrawn availability is read-only, or once availability has been saved.
- Activating the reminder opens the application detail, scrolls the "Gotowość do rozpoczęcia pracy" section into view and moves keyboard focus to its heading.
- The reminder stays clickable above the card-wide link overlay, has a visible focus outline and works at desktop and mobile widths.
- The employer "Kandydaci" list and existing card-wide navigation remain unchanged.

## Validation plan

- Browser journey: open the reminder, assert the detail URL, focused availability heading, save availability and assert the reminder disappears.
- `./scripts/verify` for formatting, lint, types, unit tests, build and browser journeys.

## Results

- Added a candidate-only card reminder that links to the application detail with a `gotowosc=1` query flag.
- The candidate detail focuses the availability heading and centers it in the viewport after the route change and shell focus handling.
- Added a Playwright journey covering the reminder, focus, save and subsequent absence.
