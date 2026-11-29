# Project Progress

## Phase 6B — Production QA & Polish

### Completed

- Added Playwright production e2e projects at 360px and 1280px with a dedicated `NEXT_PUBLIC_DEV_TOOLS=true` build/start path. Normal production builds keep dev tools hidden.
- Added deterministic per-test storage/clock reset and production journeys for visitor OTP booking, barber manual arrival/completion, early/late cancellation, delay remedy reschedule and `BARBER_DELAY` cancellation, no-show response, claim confirmation, application approval/OTP reauthentication, guards/403/reauthentication-required, and historical confirmation wrong/correct/expired states.
- Added production SEO checks for metadata, canonical, JSON-LD validity/excluded fields, sitemap seed-only URLs, robots, noindex, private phones, and blocked-time reasons.
- Added runtime production checks proving dev tools are absent, `/dev/design-system` returns 404, and `/403`, `/404`, unknown-route, and auth noindex behavior work.
- Added 20 compressed WebP screenshots (360px and 1280px) under `docs/reference/screenshots/`, totaling about 350 KB.
- Added mobile Lighthouse automation and reports. Final scores: `/` 100/100/100/100; `/barbers` 99/100/100/100; `/barbers/barber-arman` 91/100/100/100 for Performance/Accessibility/Best Practices/SEO.
- Fixed Lighthouse findings by adding the app icon, explicit responsive logo sizes/fetch priority, sequential discovery headings, and 48px public touch targets.
- Added `README.md` with setup, scripts, architecture, folder structure, demo accounts/OTP, scenarios, simulated clock, API migration guide, brand assets, env vars, and a sub-10-minute full-lifecycle demo.
- Added `docs/BACKEND_CONTRACT.md`; every backend assumption is marked **Confirm with backend**.
- Added an e2e evidence column to `docs/SPEC_COVERAGE.md` and updated assumptions/progress documentation.

### Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including logical-property RTL checks.
- `npm run format:check` — passed.
- `npm test` — passed: 46 test files, 267 tests.
- `npm run e2e` — passed: 32 Playwright tests across mobile-360 and desktop-1280.
- `npm run lighthouse` — passed: every category ≥90 on all three public routes.
- `npm run check:seo` — passed.
- `npm run build` — passed (33 routes generated, including `/icon.svg`).
- `npm run check:production` — passed (static + runtime).
- `git log -- docs/SPEC.md docs/MASTER_PROMPT.md` — only the original `e387ecf` addition; both documents remain unmodified.

### Deferred / human confirmation

- No Phase 6B target is unmet.
- The backend team must confirm every item in `docs/BACKEND_CONTRACT.md`, especially weekday numbering, `barberId` schedule ownership, policy constants, fixed timezone, Toman units, eligibility/allowed-actions fields, role/session/OTP transport, atomic approval, public SEO endpoints, and error mapping.
- Real backend authorization, SMS, server-side indexing of persisted-only barbers, payments, and other SPEC exclusions remain out of scope.

### How to run

1. `npm install`, then `npm run dev` for the interactive demo.
2. `npm run e2e` for the isolated production Playwright build and mobile/desktop journeys.
3. `npm run lighthouse` for fresh mobile reports.
4. `npm run check:seo && npm run check:production` for deployment checks.
5. Read `README.md` for the full demo script and `docs/BACKEND_CONTRACT.md` for integration confirmations.

## Phase 6A — Quality Assurance & Polish

### Completed

- Audited SPEC sections 1–53 and the complete route map, recorded implemented/partial/deferred coverage in `docs/SPEC_COVERAGE.md`, and confirmed the excluded financial/future-feature surfaces did not leak into the product.
- Added axe accessibility audits for phone login, OTP verification, booking, the Jalali calendar grid, barber calendar, confirmation dialog, customer application, and admin application review. All audits pass.
- Added keyboard-only walkthroughs that complete the booking wizard, navigate/select Jalali dates, and verify dialog focus entry/Escape restoration. Dialog focus returns to its trigger.
- Corrected the Jalali calendar's ARIA grid structure with proper row, columnheader, and gridcell ownership; icon-only controls retain Persian accessible names.
- Added WCAG AA contrast tests for text, indigo, and status tokens. Darkened booked/amber/muted text tokens and added a darker peach icon token while preserving the core palette.
- Added reduced-motion regression coverage for smooth scrolling, animations, iteration count, and transitions.
- Audited RTL icon mirroring and logical properties; kept phone/OTP/codes LTR-isolated, Persian digits in UI output, Toman formatting centralized, and long names wrapping instead of truncating or overflowing.
- Added Jalali leap-year, Nowruz, month-boundary, Gregorian-year-boundary, Saturday-first week, Persian-digit, and complete 30-minute time-grid tests.
- Centralized `Asia/Tehran` and `+03:30` in `src/config/app.ts`; runtime, seed, UI, fixtures, and tests no longer duplicate the fixed timezone constants.
- Added deep persisted-database validation, account-role-bound session validation, invalid-clock rejection, malformed JSON/legacy-version recovery tests, and hydration consistency tests.
- Added architecture guards for domain purity, absence of browser network APIs, retired placeholders, and centralized interactive policy values. Removed the unused `RoutePlaceholder` component/messages and reused one `TIME_OPTIONS` grid.
- Removed an unsupported 255-character blocked-time reason cap and prevented negative service prices from being silently normalized to positive values.
- Reviewed every implemented route at 360px with browser structural/computed-style checks: RTL, one `h1`, Vazirmatn, indigo-50 page background, white 24px cards, and no page-level horizontal overflow. Representative desktop routes retained their sidebars and theme without overflow.
- Found and fixed a long-unbroken-barber-name overflow in the booking step summary; a 160-character Persian name now renders at 360px with `scrollWidth` 345px.

### Tests added

- `src/features/accessibility/Accessibility.test.tsx` — seven axe audits.
- `src/features/accessibility/Keyboard.test.tsx` — booking, calendar, and dialog keyboard walkthroughs.
- `src/features/accessibility/Hydration.test.tsx` — login and persisted-profile hydration without mismatch.
- `src/styles/tokens.test.ts` / `reduced-motion.test.ts` — WCAG AA token pairs and reduced-motion rules.
- `src/utils/jalali.test.ts` / `time-grid.test.ts` — Jalali boundaries, leap year, week start, Persian labels, and full day grid.
- `src/store/persistence.test.ts` — valid, corrupted, malformed, legacy, escalated-session, and invalid-clock recovery.
- `src/architecture.test.ts` — domain purity, no network layer, no retired placeholders, and central policy values.
- `BookingWizard.test.tsx` — long-name wrapping regression; the stale resumed-slot race now waits for the error before asserting the reset step.

### Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including logical-property RTL checks.
- `npm run format:check` — passed.
- `npm test` — passed twice consecutively: 46 test files, 267 tests.
- `npm run build` — passed (32 routes generated).
- `npm run check:production` — passed.
- Browser structural/computed-style audit — all implemented routes passed at 360px; representative desktop workspace/public routes passed at 1280px.
- Browser long-name stress test — public discovery/profile and booking remained within the 360px viewport after the booking-summary fix.

### Deferred / remaining 6B

- Playwright/E2E automation and a broader browser/device matrix.
- Lighthouse performance, SEO, and best-practice runs.
- README and final operator/demo documentation.
- Any issues surfaced by those automated passes.
- Existing product boundaries remain unchanged: real backend authorization, SMS, server-side indexing of persisted-only barbers, payments, and other SPEC exclusions are still deferred.

### How to demo

1. Run `npm install` and `npm run dev`.
2. Run `npm test -- src/features/accessibility src/styles src/store/persistence.test.ts src/utils/jalali.test.ts src/architecture.test.ts` for the focused 6A regression set.
3. Open `docs/SPEC_COVERAGE.md` for section-by-section coverage and the remaining 6B list.
4. Use the browser keyboard only to complete `/customer/book/barber-arman`, open a date picker, and close a confirmation dialog with Escape.
5. Use «ابزارهای نمونه» to switch among customer, barber, and admin routes and compare the shared indigo theme at narrow widths.

## Phase 5 — Admin & Barber Onboarding

### Completed

- Replaced the customer application placeholders with a validated become-a-barber form and full application history. The form requires a verified phone, a non-empty public name, 30-minute-aligned start/end times, `start < end`, and at least 30 minutes; the service blocks a second pending application and existing barbers.
- Added scoped application service methods for customers and admins. Customer reads are ownership-checked, admin list/detail/review require an authenticated active `ADMIN` role, and non-admin or cross-user operations return `ACCESS_DENIED` without changing data.
- Added the focused admin dashboard, filterable application table/mobile cards, and read-only application details. Pending applications support confirmation-based approval and rejection with a required visible note; reviewed applications cannot be reviewed again.
- Approval reuses `BarberApplicationService` and its existing schedule-seeding rule: a mock barber profile is created, `BARBER` is added to account roles only, and a complete `barberId`-keyed week is seeded with the requested default hours and Friday closed. No services are created; dashboard and service pages show onboarding empty states that link to service creation.
- Added explicit OTP reauthentication. The existing session keeps its old roles until a fresh challenge is verified; completion refreshes `activeSessionRoles` from the account, preserves `returnTo`, and activates the customer/barber workspace switcher. Barber routes show a distinct «ورود دوباره لازم است» state when the account has `BARBER` but the session does not.
- Added a compact mobile workspace switcher for dual-role sessions and preserved all active roles while navigating between workspaces. The seeded admin remains limited to the two application-management destinations.
- Added a persisted client-store overlay to public discovery and a persisted-only public profile fallback. Newly approved barbers appear immediately with an empty-service state and no private phone; the fallback is `noindex` until a real backend can index it.
- Fixed authentication profile completion so a captured post-auth destination is not lost when customer-role activation redirects through the existing-profile effect.
- Rechecked and hardened long identifiers on the outstanding Phase 4 mobile pages. Claims, reschedule, no-show response, and barber appointment list no longer risk page-level horizontal overflow at 360px.
- Added Persian messages for all application, admin review, reauthentication, and new-barber empty states. `APPLICATION_INVALID`, `APPLICATION_ALREADY_PENDING`, `APPLICATION_ALREADY_REVIEWED`, `ALREADY_BARBER`, `ACCESS_DENIED`, and `REAUTHENTICATION_REQUIRED` are reachable and styled.

### Tests added

- `src/services/barber-application.service.test.ts` — verified-customer submission, invalid/unverified input, duplicate pending applications, existing-barber denial, cross-user read/review denial, non-admin list/review denial, spoofed applicant denial, admin phone projection, rejection/reapply, approval seeding, empty services, public catalog projection, and read-only reviewed records.
- `src/features/applications/Phase5Onboarding.test.tsx` — form validation/submission, pending/existing-barber empty states, approval/rejection dialogs, visible notes, read-only review, and reauthentication start.
- `src/features/auth/auth-flow.test.ts` / `CompleteProfileForm.test.tsx` — OTP-gated role refresh, wrong-account denial, unchanged roles before verification, `returnTo` preservation, and profile-completion resume.
- `src/features/barber/BarberWorkspaceGuard.test.tsx` — distinct reauthentication state plus admin/customer workspace denial.
- `src/features/discovery/BarberDiscovery.test.tsx` — approved persisted barber appears in discovery and the persisted-only public profile without exposing the private phone.

### Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including the logical-property RTL gate.
- `npm run format:check` — passed.
- `npm test` — passed: 38 test files, 224 tests.
- `npm run build` — passed (32 routes generated).
- `npm run check:production` — passed.
- Browser golden path (development and production) — customer application → dev account switcher/admin review → approval → customer APPROVED state → barber-route reauthentication requirement → OTP verification → dual-role switcher and seeded barber dashboard → empty services guidance → public discovery and persisted profile.
- Browser rejection path — required-note validation, persisted admin note, applicant visibility, and reapply action are covered by RTL and service tests.
- Browser 360px structural checks — all five new pages, `/customer/claims`, `/customer/appointments/[id]/reschedule`, `/customer/appointments/[id]/no-show-response`, `/barber/appointments`, the reauthentication guard, OTP screen, public discovery/profile markup, and both review dialogs rendered with `dir=rtl`, one `h1`, and no page-level horizontal overflow.
- Production browser checks — discovery hydrated to four barbers after approval, the persisted-only profile opened without a private phone, and real mock OTP reauthentication returned to the preserved application-history target with both roles active.

### Deferred

- Real backend/API authorization, SMS delivery, server-side indexing of newly approved barbers, payments, wallet/loyalty, public reviews, admin disputes, and barber-side rescheduling remain out of scope.
- Automated Playwright coverage remains Phase 6 scope; Phase 5 used Vitest/RTL plus development and production browser smoke checks.

### How to demo

1. Run `npm install` and `npm run dev`, open «ابزارهای نمونه», and switch to `usr-customer-4`. The seeded `app-pending` application is already in review; `/customer/become-a-barber` shows the duplicate-blocked state.
2. Switch to `usr-admin`, open `/admin/barber-applications/app-pending`, and approve with confirmation. The applicant receives `BARBER`, a new barber profile, and a Friday-closed weekly schedule with no services.
3. Switch back to `usr-customer-4` with the dev account switcher. This intentionally bypasses OTP and issues all account roles; `/barber/dashboard` works, `/barber/services` shows the add-first-service guidance, and `/barbers` includes نیلوفر کریمی through the client-store overlay.
4. For the real OTP path, reset demo data and repeat approval, sign out, then log in as `09121000004` with OTP `123456`. Open `/customer/barber-applications`, choose «ورود دوباره برای فعال‌سازی نقش», and verify the fresh OTP. The session gains both roles and the workspace switcher appears.
5. Before reauthentication, open `/barber/dashboard` directly to see «ورود دوباره لازم است» rather than a plain 403.
6. Rejection loop: as admin, reject a pending application and enter a note. As the applicant, open `/customer/barber-applications` to see the note and «ثبت درخواست تازه».
7. Use «بازنشانی داده‌های نمونه» between scenarios. The persisted schema is unchanged, so the store remains version 3.

### Known issues

- No blocking issues. Persisted-only public profiles are client fallbacks with `noindex`; a real backend must provide server-rendered/indexable approved-barber data as described in `docs/ASSUMPTIONS.md`.

## Phase 4 — Post-booking Interactions

### Completed

- Added delay management for eligible BOOKED appointments: positive-minute validation, expected-arrival calculation from the scheduled start, update/remove actions, and a chronological delay history that survives delay reduction/removal.
- Added customer-facing delay visibility, automatic `BARBER_DELAY` cancellation classification, and a delay-remedy reschedule path that bypasses the normal 120-minute cutoff without consuming the normal allowance.
- Implemented the reschedule route with current-appointment summary, Jalali day picker, availability-aware slot strip, old-versus-new comparison, delay-remedy notice, confirmation dialog, and identity preservation (the original appointment ID, barber, and service never change).
- Implemented the customer claims inbox backed by verified-phone matching. Confirm links the guest appointment without changing `bookingSource=BARBER` or `customerAccepted=false`; reject removes it from the inbox while leaving the appointment BOOKED and unowned.
- Implemented barber no-show marking only after the stored deadline (start + grace + maximum announced delay), customer accept/dispute responses that are final and one-time, and the “pending customer response is not proof of absence” warning on both sides.
- Implemented two-sided integer ratings (1–5) through the shared `RatingDialog`, with eligibility limited to completed appointments that passed the required acceptance/verification conditions and can be submitted once per side. Ineligible and duplicate states are shown without fabricated rating content.
- Implemented public historical confirmation at `/appointments/:appointmentId/confirm`: six-digit code entry, TTL expiry, maximum-attempt lockout, correct-code confirmation, and authenticated ownership-checked rejection of a historical slot. The page is public and `noindex`.
- Surfaced Phase 4 actions in customer appointment cards/details, customer dashboard action-required, barber appointment details, and the dev scenario panel. Reschedule, rating, no-show, claim, historical confirmation, and delay links are registered as stable demo scenarios.
- Added deterministic BOOKED seed scenarios for the delay remedy, normal reschedule allowance, accepted-customer no-show deadline, and guest no-show deadline; bumped the persisted demo store to version 3 while keeping existing scenario IDs stable.
- Enforced Phase 3 barber ownership on delay, no-show marking, and barber-to-customer rating, and customer ownership on reschedule, claims, no-show responses, ratings, and historical rejection. Cross-account operations return `ACCESS_DENIED` without leaking another account's data.
- Reused the existing domain policies/services/repositories. Eligibility is exposed through `getRescheduleEligibility`, `resolveNoShowDeadline`/`canRespondToNoShow`, and `getRatingEligibility` instead of duplicating rules in UI components.
- Fixed the barber expected-arrival display for seed values stored as `HH:mm`, stabilized the two slow Phase 3 UI tests with explicit timeouts, and confirmed the public related-barber cards reuse one `now` value.

### Audit against the Phase 4 request

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Delay announcement, update, removal, history | Done | `appointmentDelay` service/policy, barber details delay dialog/history, customer delay card |
| 2 | Expected arrival and `BARBER_DELAY` cancellation | Done | Delay policy + customer cancellation preview/details; browser verified |
| 3 | Reschedule eligibility, cutoff, allowance, remedy | Done | `reschedulePolicy`, reschedule route, service tests T-121/T-120/T-119 and T-30 remedy |
| 4 | Reschedule UI and identity preservation | Done | `CustomerRescheduleView`, availability `excludeAppointmentId`, comparison + confirmation |
| 5 | Claims inbox confirm/reject | Done | `claim.service.listClaimable`, `CustomerClaimsView`, confirm/reject UI tests |
| 6 | Claim invariants | Done | Confirm preserves BARBER source and non-acceptance; claimed guest gets no automatic normal reschedule |
| 7 | Barber no-show marking and deadline | Done | `noShowPolicy`, barber details gating, frozen deadline after delay reduction |
| 8 | Customer no-show accept/dispute | Done | `CustomerNoShowResponseView`, one-time final response, ownership check |
| 9 | Two-sided ratings | Done | `ratingPolicy.getRatingEligibility`, shared `RatingDialog`, duplicate/ineligible tests |
| 10 | Historical confirmation | Done | Public noindex route, wrong/correct/expired/lockout states, customer reject path |
| 11 | Action-required surfacing | Done | Dashboard action items use claimable claims; cards/details expose valid Phase 4 actions only |
| 12 | Deterministic seed + dev links | Done | Delay-remedy, normal-reschedule, accepted/guest no-show scenarios; store version 3 |
| 13 | Ownership and acceptance tests | Done | `phase4-interactions.service.test.ts` (10), UI suites, seed test, cross-account denials |
| 14 | Validation and documentation | Done | Full checks below, browser smoke, progress/assumptions updates |

### Tests added

- `src/services/phase4-interactions.service.test.ts` — reschedule at T-121/T-120 and blocked T-119; delay-remedy bypass without allowance consumption; delay announcement → expected arrival → BARBER_DELAY cancellation; deadline preservation after delay reduction; no-show before/at deadline; accepted/guest states; one-time confirm/dispute; claim confirm/reject invariants; duplicate/ineligible ratings; historical correct/wrong/expired/locked codes; customer and barber cross-account denial.
- `src/mocks/seed.test.ts` — new BOOKED delay/reschedule/no-show scenarios and their stored deadlines.
- `CustomerRescheduleView.test.tsx` — comparison, confirmation, identity preservation, and denied ownership.
- `CustomerClaimsView.test.tsx` — confirm preserves source/acceptance; reject removes the inbox item without cancelling the appointment.
- `CustomerNoShowResponseView.test.tsx` — eligible actions only; dispute is final and applies no penalty.
- `RatingDialog.test.tsx` — customer submission success and duplicate failure.
- `BarberAppointmentDetailsView.test.tsx` / `BarberScheduleView.test.tsx` — lifecycle/no-show interactions and explicit timeouts for the two previously slow tests.

### Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including the logical-property RTL gate.
- `npm run format:check` — passed.
- `npm test` — passed: 34 test files, 203 tests.
- `npm run build` — passed (32 routes generated).
- `npm run check:production` — passed.
- Browser smoke (desktop) — barber delay dialog/history and expected arrival `۱۰:۵۰`; barber no-show gating before/after the deadline and PENDING_CUSTOMER warning; customer delay visibility and `BARBER_DELAY` cancellation; normal and delay-remedy reschedule comparisons; claims confirm and reject; customer dispute response and one-time state; customer and barber rating dialogs; historical confirmation wrong code with attempts remaining, correct code, and expired state; cross-account `ACCESS_DENIED`.
- Browser smoke (360px) — historical confirmation, barber appointment details, and customer appointment details rendered at a 360px iframe viewport with no horizontal overflow (`scrollWidth` 345px inside a 360px viewport, `dir=rtl`, single `h1`).
- Public related-barber cards were verified to share one request-time `now` for hours and relative labels.

### Deferred

- Real backend/API authorization, SMS delivery, payments, wallet/loyalty, public reviews, admin disputes, and barber-side rescheduling remain out of scope.
- Automated browser/E2E coverage remains Phase 6 scope; this phase used Vitest/RTL plus manual desktop and 360px structural smoke.

### How to demo

1. Run `npm install` and `npm run dev`, open «ابزارهای نمونه», and jump to the demo time.
2. Delay: switch to `usr-barber-dual`/BARBER, open `/barber/appointments/apt-booked-delay-remedy`, review/update/remove the 20-minute delay and its history. Switch to `usr-customer-4`, open the same appointment to see expected arrival `۱۰:۵۰`; cancel and verify «لغو به‌دلیل تأخیر آرایشگر», or use «تغییر نوبت» to see the remedy bypass.
3. Normal reschedule: switch to `usr-customer-5`, open `/customer/appointments/apt-normal-reschedule/reschedule`, select a new Jalali day/slot, compare old/new, and confirm. The appointment ID, barber, and service stay unchanged and one allowance is consumed.
4. No-show: as `usr-barber-arman`, open `/barber/appointments/apt-no-show-accepted-booked`; «ثبت عدم حضور» is disabled before the deadline. Advance the clock with the dev panel, mark no-show, then switch to `usr-customer-2` and open `/customer/appointments/apt-no-show-pending/no-show-response` to confirm or dispute once (the pending warning is not proof of absence).
5. Claims: as `usr-customer-1`, open `/customer/claims`, confirm the Saman guest booking (source stays «نوبت دستی مهمان»), or reset the demo data and reject it to verify it leaves the inbox while the appointment stays BOOKED.
6. Ratings: as `usr-customer-1`, open `/customer/appointments/apt-completed-ratable` and rate Arman; then switch to `usr-barber-arman`, open `/barber/appointments/apt-completed-ratable`, and rate the customer. Duplicate submissions show a non-success error.
7. Historical confirmation: open `/appointments/apt-confirmation-pending/confirm`; enter `111111` to see «کد تأیید صحیح نیست» with attempts remaining, then `483920` to confirm. `/appointments/apt-confirmation-expired/confirm` shows the expired state.
8. Use «بازنشانی داده‌های نمونه» between scenarios; the seed store is version 3.

## Phase 3 — Barber Workspace

### Completed

- Added a guarded `/barber` workspace with a shared owned-data provider, responsive sidebar/mobile navigation, and workspace switching limited to `activeSessionRoles`.
- Implemented the operational dashboard with today/upcoming/status counts, today timeline, next appointment, working hours, active delays, and quick actions. No revenue or commission UI is present.
- Implemented Jalali daily/weekly calendar navigation, AVAILABLE/BOOKED/BLOCKED states, closed/fully-booked states, continuous multi-slot appointment blocks, detail drawers, and manual-booking/block-time entry points.
- Routed every calendar availability decision through the Phase 2 `AvailabilityService`; the mock availability repository now delegates to the same domain policy instead of maintaining a second algorithm.
- Implemented responsive appointment list/table with date/status/name/source filters and distinct CUSTOMER, MANUAL_GUEST, and CLAIMED_GUEST badges.
- Implemented appointment details with owned lifecycle actions: BOOKED → ARRIVED → COMPLETED and barber cancellation with required ≤255-character reason and `BARBER_REQUEST` classification.
- Implemented manual guest booking with service/date/time preview, Iranian phone validation, exact `BOOKED / BARBER / NOT_REQUIRED / customerAccepted=false` initialization, and no registered-customer selector or phone auto-linking.
- Implemented service CRUD with 30-minute duration validation, Toman formatting, confirmation dialogs, and simulated conflicts for services linked to appointments.
- Implemented the Saturday-first seven-day schedule editor with active switches, aligned time selectors, copy-to-days, domain conflict listing, and unsaved-change protection.
- Implemented blocked-time list/week/day views, single and bulk creation, edit/delete confirmations, overlap validation, and private reasons confined to barber screens.
- Implemented the read-only private barber profile with account/session roles and management links.
- Added repository-level optional barber scoping for appointment/service/blocked-time reads and writes; Phase 3 services use those scopes and return `ACCESS_DENIED` for cross-barber records.
- Added the dedicated breadcrumb navigation Persian aria-label and a regression test proving hydrated today-hours labels change when the simulated clock advances one day.
- Customer-created appointments now have cross-workspace integration coverage proving they appear on the barber dashboard, list, and calendar with CUSTOMER badges; barber cancellation reasons are also verified in customer details.

### Tests added

- Barber snapshot ownership, dashboard derivations, booking-origin classification, manual guest initialization, lifecycle ownership, cancellation validation, and repository-level denial.
- Service catalog, weekly schedule, blocked-time, bulk validation, public availability exclusion, and private-reason non-disclosure tests.
- Route guard redirect/deny/allow tests.
- Calendar 90-minute continuous block, closed day, fully booked day, and horizontal weekly-scroll tests.
- Manual-booking calendar prefill preservation and invalid-phone UI tests.
- Appointment arrival/completion and cancellation-reason UI tests.
- Schedule conflict and unsaved-navigation guard test.
- Cross-workspace customer booking and cancellation-reason integration tests.

### Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including the logical-property RTL gate.
- `npm test` — passed: 29 test files, 180 tests.
- `npm run format:check` — passed.
- `npm run build` — passed.
- `npm run check:production` — passed.
- Browser smoke — all barber routes rendered with `dir=rtl`, one `h1`, no page-level horizontal overflow, and no console errors/warnings.
- Browser golden path — calendar free slot → prefilled manual booking → service selection preserved `14:00` → guest booking → details → calendar block.
- Browser weekly view — seven day columns inside an `overflow-x:auto` scroller (`1050px` content width).
- Browser roles — dual-role session showed the workspace switcher and customer action; a BARBER-only active session hid both.
- Validation screenshots: `docs/reference/phase3-barber-calendar.png` and `docs/reference/phase3-barber-profile.png`.

### Deferred

- Delay management, no-show marking, barber rating, rescheduling, claims, and historical confirmation workflows remain Phase 4 scope.
- Admin and applications remain Phase 5 scope.
- Real backend/API authorization, SMS, payments, and financial functionality remain unimplemented.

### How to demo

1. Run `npm install` and `npm run dev`.
2. Open «ابزارهای نمونه» and switch to `usr-barber-arman` with the BARBER role, or use the seeded demo session.
3. Visit `/barber/dashboard` to inspect operational counts, today timeline, next appointment, hours, and delays.
4. Open `/barber/calendar`, switch between daily/weekly views, and select a green slot.
5. Choose manual booking, select a service, and confirm the date/time prefill remains selected; submit a guest name to open the new details page.
6. From details, register arrival and complete the appointment, or cancel with a reason and verify it appears in customer details.
7. Use `/barber/appointments` filters to distinguish customer, manual guest, and claimed guest sources.
8. Add/edit/delete an unlinked service in `/barber/services`; linked seeded services demonstrate conflict errors.
9. Close a day with an active appointment in `/barber/schedule` to see the conflict list and unsaved-navigation guard.
10. Create single or bulk blocks in `/barber/blocked-times`, then verify those slots disappear from public availability without exposing the private reason.
11. Use the dual-role demo account to verify the customer ⇄ barber switcher respects active session roles.

### Known issues

- No blocking issues. Persisted browser data is demo-only; reset it from the dev tools when switching scenarios.
- The unsaved-schedule guard covers internal link clicks and page unload; browser back-button behavior still relies on the browser's native history handling.

## Phase 2 — Public Auth Customer Booking

## Completed

- Replaced the public landing, discovery, and barber-profile placeholders with server-rendered pages and small client islands.
- Added the indigo landing hero, five-step explanation, barber preview cards, barber promo banner, search/filter discovery, and complete public footer/navigation.
- Added schedule-derived “today” hours everywhere barber cards or profile headers appear. Server labels use seed schedules at request/revalidate time; client labels refine from the persisted version-2 schedule and simulated clock. Default `workStartTime`/`workEndTime` are never used as public card hours.
- Added barber service rows, 14-day Jalali date chips, duration-aware 30-minute time chips, closed/full states, mobile sticky price CTA, and booking-intent preservation.
- Kept public SEO intact: server-rendered names/services/hours, Persian titles/descriptions, canonical/Open Graph/Twitter metadata, Organization/WebSite and HairSalon/BarberShop/BreadcrumbList JSON-LD, sitemap, robots, and no private phones, ratings, reviews, or blocked-time reasons.
- Implemented phone login, six-digit OTP verification, resend countdown, profile completion, local unknown-account creation, role-aware post-auth routing, and booking resume.
- OTP request/resend now respects the existing challenge cooldown instead of resetting it. Correct, incorrect, expired, attempts-exceeded, and resend-too-early scenarios use the simulated clock and central policy values.
- Existing account roles are preserved during login. `CUSTOMER` is added only when a user explicitly completes customer-profile creation.
- Implemented the customer shell dashboard with next/upcoming appointments, real action-required items, quick actions, and no financial/loyalty UI.
- Implemented the six-step booking wizard: barber, service, date, time, review, success. It supports edit selection, cancellation, intent resume, domain availability revalidation, duplicate-submit protection, and slot-race recovery.
- Customer-created appointments use `BOOKED / CUSTOMER / NOT_REQUIRED / customerAccepted=true` and immediately remove their slots from public availability.
- Implemented appointment filters/cards/details, ownership checks, lifecycle progress, status-valid actions, and customer cancellation with automatic early/late/barber-delay classification.
- Implemented editable customer display name, read-only verified phone/roles, workspace access, and sign-out. Sign-out clears booking/auth resume state.
- Added custom simulated-clock advancement to the dev tools for reproducible OTP and cancellation boundary scenarios.
- Saved the supplied layout reference at `docs/reference/mobile-mockup.webp` and used its pill navigation, chip selectors, service rows, search/filter, hero, and sticky CTA patterns without copying unsupported content.

## Tests added

- Schedule-derived today labels, Friday closure, missing-schedule behavior, and client clock refinement.
- Live availability UI integration: booked-slot removal, blocked-time changes, longer-service constraints, and closed days.
- Booking service initialization, duplicate-slot races, and consecutive-slot requirements.
- OTP cooldown, expiry, attempts lockout, role resolution, explicit customer-role enablement, and sign-out cleanup.
- Booking wizard normal flow, intent resume, stale intent, race recovery, cancellation, and success persistence.
- Appointment ownership denial and early/late cancellation classification through the UI.
- Existing wizard/dashboard/domain/repository tests remain green.

## Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including the logical-property RTL gate.
- `npm test` — passed: 22 test files, 149 tests.
- `npm run format:check` — passed.
- `npm run build` — passed.
- `npm run check:production` — passed.
- Browser demo — visitor → public profile → service/date/time → login → OTP → new profile → resumed review → success → dashboard/list → details → early/late cancellation.
- Browser availability — seeded appointment and blocked intervals remove slots; a newly booked `09:30` slot disappears from the public profile immediately.
- Browser OTP — Persian-digit phone/OTP input, masked LTR phone, incorrect-code feedback, correct-code verification, and profile resume.
- SEO output — real server-rendered content, correct titles/canonical/robots, expected JSON-LD types, no aggregate ratings/reviews/phones, generated sitemap and robots.
- Responsive — actual 360px Chromium emulation for home, discovery, profile, login, dashboard, booking, appointments, details, and customer profile: `dir=rtl`, one `h1`, no horizontal overflow, floating pill navigation on customer routes, and sticky public CTA.
- Desktop browser screenshots and console checks — clean after adding priority to workspace header logos.
- Validation screenshots are stored under `docs/reference/`.

## Deferred

- Reschedule, claims workflows, no-show responses, ratings, historical confirmation, barber applications, and barber/admin workspaces remain out of scope.
- Real backend/API integration, SMS delivery, payments, wallet/loyalty, and other future/excluded features remain unimplemented.
- Playwright automation remains deferred to Phase 6; Phase 2 used Vitest/RTL plus manual browser and Chromium viewport validation.

## How to demo

1. Run `npm install` and `npm run dev`.
2. Open `/barbers/barber-arman`, choose a service, an open Jalali date, and a time.
3. Use a new phone such as `09123456789`; OTP is `123456`. Create a display name and continue.
4. The wizard resumes at review with the original service/date/time. Confirm booking and open the success reference.
5. Check `/customer/dashboard` and `/customer/appointments`; the new appointment appears and its slot is gone from public availability.
6. Open appointment details and cancel. Use «ابزارهای نمونه» → «رفتن به زمان نمونه» and «پرش با مقدار دلخواه» to move near/far from the appointment and observe `CUSTOMER_EARLY` versus `CUSTOMER_LATE`.
7. OTP scenarios: use a wrong code five times for lockout, «عبور از مهلت ارسال دوباره» for cooldown expiry, and «انقضای کد» for expiry.
8. Use «بازنشانی داده‌های نمونه» to restore the seed state.

## Assets

- Found and preserved: supplied rose-gold logo at `public/brand/logo.png`.
- Found in Phase 2: supplied mobile mockup saved at `docs/reference/mobile-mockup.webp`.
- Generated in Phase 1: scissors favicon/source mark, app icons, and Open Graph image.

## Known issues

- No blocking issues. The default canonical origin is `http://localhost:3000`; set `NEXT_PUBLIC_SITE_URL` before deployment.
- Demo data is anchored to `2026-11-28`. Use the dev clock for deterministic availability and cancellation scenarios.
- Public discovery intentionally supports name search only; no location, distance, rating, or category filters are fabricated.
