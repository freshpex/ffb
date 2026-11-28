# Seasonal experience update

This update improves the public landing experience, shared user and admin layouts, investment discovery, referrals, and seasonal preparation. Deposit and withdrawal components, Redux slices, API services, backend controllers, payout rules, and routes are unchanged.

## User experience

- Mobile bottom navigation, contained scrolling, readable controls, keyboard focus, Escape dismissal, and safe-area spacing.
- Festive landing page and dashboard entry point. Seasonal wording switches to evergreen copy outside October–January.
- `/login/season`: a personal invested-capital target, progress from the existing investment statistics endpoint, and links to verification, education, referrals, and plan comparison. Goals are stored per account in this browser, not synchronized across devices.
- Investment comparison uses existing published terms and the existing return helper. It checks minimum/maximum amounts and availability, shows estimated maturity, and carries the entered amount into investment review. Failed investment requests remain visible in the dialog.
- Referrals load the existing `/referrals/code` endpoint, use backend program details, support native sharing, WhatsApp and clipboard actions, and keep referral and commission pagination separate. CSV exports contain only the displayed commission page and escape spreadsheet formulas.
- No changes to investment rates, referral rewards, or financial accounting. Conversion, revenue and ROI improvements require live measurement; this release does not claim a guaranteed uplift.

## Admin experience

- Corrected header sizing, mobile navigation, route-aware menu dismissal, keyboard access, refreshed dashboard data, and clear disclosure that status breakdowns use up to 50 recent records per category.
- `/admin/season`: verification/support/analytics shortcuts and an editable campaign template with preview, per-admin browser-local saving, clipboard copy, and text download. The existing Email center remains the place to select recipients and send. Saving a draft does not publish it or send messages.

## Build and performance

Tailwind is compiled locally using the configuration-compatible v3 toolchain and PostCSS. The production UI no longer relies on a CDN to generate styles. Existing custom colors and responsive utilities are included in the build. The seasonal hero image is approximately 43 KB. The landing market chart loads on demand, duplicate chat initialization was removed, and automatic marketing popups are suppressed on phones.

## Validation

Run `npm test` for the focused comparison, pagination, completion-statistics, seasonal-boundary and CSV tests. Run `npm run build` for the production bundle. The repository uses a legacy ESLint configuration; changed JavaScript can be checked with `ESLINT_USE_FLAT_CONFIG=false` and ESLint's `--quiet` flag.

`tests/browser-smoke.mjs` uses Playwright and intercepted fixture responses. Start Vite locally, install Playwright in your testing environment or set `FFB_PLAYWRIGHT_MODULE` to its installed entry point, and run `node tests/browser-smoke.mjs`. Optional variables: `FFB_CHROMIUM_EXECUTABLE`, `FFB_PREVIEW_URL`, `FFB_QA_OUTPUT`. Checks cover 320, 390, 768 and 1440 pixel viewports, local goal/draft persistence, investment review/rejection, referral pagination, CSV downloads, runtime errors and horizontal overflow. All API responses are fixtures; no live financial or messaging operations run.

Production authentication, live API integration, physical-device checks and deployment are separate from these local checks.
