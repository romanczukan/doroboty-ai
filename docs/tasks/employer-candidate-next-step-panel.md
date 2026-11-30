# Candidate and employer application-list next-step panel

## Intent

Show each application’s next-step status in both the employer candidate list and the candidate’s “Moje aplikacje” list, without requiring the person to open the record. Keep the current recruitment stage and Match Score visible, and preserve the employer-only summary.

## Acceptance criteria

- Each employer candidate card and candidate application card has a dedicated “Kolejne kroki” panel on the right on wider screens and below the card content on narrow screens.
- The panel uses the same status rules and next-step data as the editable “Kolejne kroki” card in the application detail.
- It shows the next-step kind and scheduled date when present, and concise missing-step/date or terminal-process copy otherwise.
- Candidate list cards retain their role, company and stage details; recruiting decisions do not change.
- Update the candidate and employer feature register; record that repository behavior guidance was reviewed.

## Repository guidance review

Reviewed `AGENTS.md`, `BRIEF.md`, `docs/case/CASE_PROTOCOL.md`, `TODO.md`, `FEATURES.md`, `GUI.md`, and the active Notes z atramentem iteration guidance. The change only projects existing application next-step data in the two application lists; it does not add a recruiting action or change the candidate’s underlying application data.
