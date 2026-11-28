# Project Progress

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
