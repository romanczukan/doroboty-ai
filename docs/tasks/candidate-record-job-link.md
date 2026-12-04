# Candidate record link to the original job offer

## Intent and acceptance

The candidate application detail header currently repeats the candidate name and company below the job title, which is confusing and offers no path back to the original offer. Replace that text in the candidate view with a link to the full published job offer.

- The employer view keeps its existing job/company context.
- A published offer links to `/#/oferty/<slug>`.
- An unpublished or missing offer shows “Ogłoszenie nie jest już dostępne” instead of a dead link.
- Status, Match Score, submission date and all existing application actions stay unchanged.
- The link is keyboard accessible and wraps on narrow screens.

## Implementation

`ApplicationRecord` accepts an optional job descriptor. `CandidateApplication` looks up the application's job in local state and passes its slug plus publication status. The candidate metadata slot renders the shared `record-job-link`; the employer slot keeps the job/company text.

## Validation

- `npm run typecheck`, `npm run lint`, `npm test` (71 tests), `npm run build` and `npm run format:check` passed.
- All 50 Playwright journeys passed with `PLAYWRIGHT_CHANNEL=chrome`, including a new journey for the published link target, removal of the old name/company text and the unpublished fallback.
- Manual Chromium inspection confirmed the header layout at desktop width.
- Full `./scripts/verify` still requires the Node 24 historical agent kit; the application checks above were run separately.
