# Terminal recruitment stages only

## Intent and acceptance criteria

Remove the recruiter-selected intermediate progression ("W przeglądzie", "Zaproszenie na rozmowę", "Pierwsza rozmowa odbyta", "Kolejny etap"). New applications can only receive a terminal decision: "Zatrudnienie" or "Proces zakończony". Candidate withdrawal remains terminal.

Decisions confirmed with the user:

- Next-step planning stays as a separate tool; it is not part of the stage machine.
- After submission the application shows "Aplikacja wysłana" until any next step is planned. Planning any step changes the derived status to "W procesie".
- "W procesie" is derived from activity, not stored as a stage event. It remains after a step is completed until a terminal decision.
- Old saves/imports with intermediate stages migrate their current stage to "Aplikacja wysłana" and keep the old stage names in chronological history.
- Stopped processes still close any active next-step plan.

Acceptance criteria:

- The employer record offers only the two terminal decisions plus the private note and public comment fields.
- The candidate and employer lists and record headers show "Aplikacja wysłana", "W procesie", "Zatrudnienie", "Proces zakończony" or "Wycofana".
- No new stage event is written when a next step is planned or completed.
- Old saves still load, show legacy stage labels in history and derive "W procesie" from that history.
- Existing next-step planning, completion, public comments, dates, reload and role boundaries keep working.

## Validation plan

- Unit coverage for the reduced stage graph, terminal closure, derived status, migration and history projection.
- Browser journeys for direct hire/rejection, status changes from next-step activity, terminal closure, migration fixtures and existing next-step flows.
- Run `./scripts/verify` and inspect desktop/mobile rendering plus accessibility.

## Results

- Reduced the current stage graph to `submitted`, `hired`, `rejected` and `withdrawn`. The employer record now offers only "Zatrudnienie" and "Proces zakończony"; withdrawal remains candidate-only.
- `W procesie` is derived from step activity (`nextStepUpdates` or migrated legacy history) and is not written as a stage event. Planning a step sets it, completing a step keeps it, and a terminal decision replaces it.
- Removed the automatic first-interview completion tied to `first_conversation_held`. A terminal decision closes any active plan with the existing `closed` history reason.
- `parseState` migrates legacy current stages to `submitted` while keeping legacy stage events readable in the chronological history. Shared validation accepts migrated last events but does not re-validate legacy transitions.
- Updated candidate/employer list and record badges, history labels, the unused presentation map, unit coverage, browser fixtures and product register entries.
- `npm test`: 62 unit tests passed.
- Full `npm run check` under Node 24.22.2 and Chrome reached the browser suite. At five workers, one Chrome context failed to start within the 30-second setup timeout (no assertion failure). The failing custom-step journey passed alone, and the complete 43-journey browser suite passed with two workers.
- `npm run build` passed with the existing Zod annotation and bundle-size warnings. No dependencies were added.
