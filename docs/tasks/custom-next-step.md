# Custom next step

## Intent and acceptance criteria

Recruiters planning a next step can choose a custom step when the three presets
(first interview, feedback, technical evaluation) do not fit. The custom option
lives in the existing "Kolejny krok" dropdown, reveals a required name field and
keeps the optional meeting date and public comment. The custom step belongs to
one application; the prototype does not add a company-wide catalogue.

Acceptance criteria:

- The dropdown keeps the three presets and adds a final "Własny krok…" option.
- Choosing it reveals a labelled, focused name input (trimmed, 1–100 characters)
  and a Polish validation message when the name is missing.
- A custom step stores its public name, optional Polish wall-time date and the
  shared public-comment rules. It survives export, reload and history validation.
- Candidate and employer views, list panels and history use the custom name
  instead of a preset label. Private employer notes stay excluded.
- Changing only the custom name creates a new plan-history entry; the version-1
  storage key and backward-compatible defaults stay unchanged.
- Analytics receive only the fixed kind `custom`, never the free-text name.
- Keyboard focus, axe checks and 1280/390/320 px layouts remain valid.

## Validation plan

- Unit coverage for name trimming/limits, planning with and without a date,
  history and projections, label-only changes and storage round-trips.
- Browser journey for employer creation, validation, reload, candidate
  visibility, editing and narrow-screen accessibility.
- Run `./scripts/verify` and report what actually executed.

## Results

- Added a fourth, discriminated `custom` variant with a trimmed 1–100-character
  public label and an optional `Europe/Warsaw` datetime. Version 1, the storage
  key and old saves/imports are unchanged; no migration or reset is required.
- The "Kolejny krok" dropdown keeps the presets and adds "Własny krok…". The
  revealed name field receives focus, shows an inline required-name error and
  clears it while typing. Switching kinds clears a stale name error; editing an
  existing custom step prefills its name and date.
- Candidate/employer cards, list panels and process history now render the
  custom name through a shared `nextStepLabel` helper. `sameNextStep` compares
  the label, so label-only changes are recorded and unrecorded drift is rejected.
- PostHog still records only the fixed kind (`custom`); the free-text name is
  never logged. Planning authorization, stage completion and terminal closure
  behavior are unchanged.
- Validation: 52 unit scenarios pass, including custom naming, trimming/limits,
  label-only history, projections and storage round-trips. The new browser
  journey covers empty-name validation/focus, save, reload, edit prefill,
  candidate visibility, private-note exclusion, 1280/390/320 px and axe.
- Full `./scripts/verify` passed under Node 24 (v24.23.0) with
  `PLAYWRIGHT_CHANNEL=chrome`: formatting, immutable 67-file design-system kit
  and six renderer tests, ESLint, TypeScript, 52 unit scenarios, the 120-journey
  baseline packet, production build and all 40 browser journeys. The host's
  default Node v26.13.1 intentionally fails the design-system Node-24 guard, so
  the gate was rerun with `npx -p node@24`; no project dependency changed.
- Inspected the employer form and saved card at desktop width and the candidate
  card at 320 px. The long-page mobile capture shows the documented headless
  Chrome full-page stitching artifact; layout, width and axe checks passed.
  Existing nonblocking Vite/Zod annotation and chunk-size warnings remain.

## Separate final review

Reviewed the final diff after implementation. Confirmed additive schema
compatibility, unchanged company/role authorization, public-only custom names,
no analytics free text, focus after open/select/error/save/cancel, and no
changes to stage transitions or terminal behavior. `git diff --check` and the
full verification gate passed. No outstanding functional findings.

Changes remain uncommitted on `codex/custom-next-step`; no merge, push or
publication was performed.
