# Rejection feedback

## Intent and acceptance criteria

A recruiter can give a candidate feedback after rejecting an application. Feedback may be
delivered together with the rejection or later. If it is missing, the candidate can request it
once, with an optional short message. Feedback tasks appear in the employer pending-action
overview above the candidate search.

Acceptance criteria:

- The rejection dialog offers an optional feedback field of up to 1000 characters.
- Rejected applications without feedback appear in a “Feedback do wystawienia” list in
  `/#/app/kandydaci`, including requests from candidates. Requested items are prioritised.
- Candidates can request feedback once for their own rejected application and may attach an
  optional message of up to 300 characters.
- Recruiters can deliver feedback once for an application belonging to their company. Delivered
  feedback is read-only in both roles.
- Request and delivery events appear in chronological process history.
- Candidate application cards show the feedback status: missing, requested or delivered.
- Older local saves and imports without feedback remain readable and default to no feedback.
- The format, lint, type, unit, build and browser journeys pass.

## Results

- Added a version-1-compatible application `feedback` record with request time/message and
  delivery time/text, shared Zod validation and terminal/rejection boundaries.
- Added `request_feedback` and `provide_feedback` domain operations plus optional feedback on the
  rejection action. Requests and deliveries are one-time and authorized by role and company.
- Added the optional rejection-dialog field, employer and candidate feedback cards, chronological
  history entries and candidate-list status.
- Extended the employer overview with a third “Feedback do wystawienia” list. Rejected
  applications without feedback stay listed; candidate requests rank first.
- Updated FEATURES.md rows CAN-14, CAN-15, EMP-07, EMP-08, EMP-09 and SYS-10.

## Validation

- `npm run typecheck`, `npm run lint`, `npm run build` and 71 unit scenarios passed.
- All 49 Chromium journeys passed with `PLAYWRIGHT_CHANNEL=chrome`, including two new journeys
  for immediate feedback and the request → pending overview → delivery flow.
- New checks cover reload persistence, bounded text, read-only delivery, candidate-list status,
  process history, accessibility of the feedback card and a 390px layout.
- `npm run design-system:check` verified the immutable 67-file reference kit and then stopped at
  the agent-kit check because the environment runs Node.js 26.13.1 while that historical kit
  requires Node.js 24. No design-system files changed.

## Separate final review

Reviewed the final diff for role/company authorization, one-time delivery, schema defaults for
older saves, history projections, pending-overview inclusion and list status. Verified that
terminal next-step behaviour and existing withdrawal/rejection journeys remain unchanged.
