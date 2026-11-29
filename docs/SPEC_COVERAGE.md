# SPEC Coverage Audit

Audit date: 2026-11-29. Scope: Phases 6A–6B. Phases 1–5 are implemented; this document records coverage against `docs/SPEC.md` sections 1–53 and the final route map, with production e2e evidence.

## Status meanings

- **Implemented**: The required frontend behavior exists and is exercised by domain, service, component, or browser checks.
- **Partial**: The core frontend behavior exists, but a documented external or prototype boundary remains.
- **Deferred**: Intentionally excluded from the current product scope.

Master Prompt amendments take precedence over conflicting SPEC text. In particular, the UI is Persian/RTL only, availability comes from weekly schedules, and no backend/API layer is built.

## Section coverage

| § | Area | Status | Evidence and notes | E2E evidence |
|---:|---|---|---|---|
| 1 | Project overview | Implemented | Functional local mock marketplace; no backend, HTTP business layer, API routes, or real SMS. Architecture guard rejects network APIs. | [architecture guard](../src/architecture.test.ts) |
| 2 | Visual design and UX | Implemented | Mobile-first Persian RTL UI, Vazirmatn, Jalali dates, Toman formatting, reusable cards/dialogs/tables, skeletons, empty/error/success states, toasts, and confirmations. LTR localization is intentionally omitted per Master Amendment 1. | [screenshots](reference/screenshots/) + [Lighthouse](LIGHTHOUSE.md) |
| 3 | User roles | Implemented | CUSTOMER, BARBER, ADMIN, unauthenticated visitors, and guest bookings are modeled. Dual-role workspace switching respects `activeSessionRoles`; approval does not mutate the current session. | [onboarding/guards](../e2e/onboarding-guards.spec.ts) |
| 4 | Landing page | Implemented | Public header/hero/discovery preview/how-it-works/barber promo/footer are server-rendered from the public seed repository. | [public SEO](../e2e/historical-seo.spec.ts) + [home screenshot](reference/screenshots/desktop-1280-public-home.webp) |
| 5 | Discover barbers | Implemented | Name search, result count, reset, loading/empty states, responsive cards, schedule-derived hours, service preview, and persisted approved-barber overlay. No unsupported location/distance/rating filters. | [public SEO](../e2e/historical-seo.spec.ts) + [discovery screenshot](reference/screenshots/mobile-360-public-discovery.webp) |
| 6 | Public barber profile | Partial | Seed profiles are server-rendered with metadata/JSON-LD; persisted-only approved profiles use a private-data-free client fallback with `noindex`. A real public API must make those profiles server-rendered/indexable. | [public SEO](../e2e/historical-seo.spec.ts); persisted fallback in [onboarding](../e2e/onboarding-guards.spec.ts) |
| 7 | Phone login | Implemented | Iranian phone normalization, Persian/Latin digit acceptance, invalid-phone state, local OTP request, and return-target preservation. | [visitor booking](../e2e/booking.spec.ts) |
| 8 | OTP verification | Implemented | Six-digit accessible input, paste/keyboard navigation, masked LTR phone, resend countdown, incorrect/expired/locked/cooldown states, mock OTP, and role-aware post-auth routing. SMS delivery is intentionally simulated. | [visitor booking](../e2e/booking.spec.ts); OTP errors unit/RTL |
| 9 | Complete customer profile | Implemented | Verified phone is read-only; display name creates the separate customer profile. Post-auth destination is captured before role activation so booking/application resume is not lost. | [visitor booking](../e2e/booking.spec.ts) |
| 10 | Customer dashboard | Implemented | Greeting, next/upcoming appointments, claims/no-show/historical/application action-required items, and quick actions. No financial or loyalty UI. | [dashboard screenshot](reference/screenshots/desktop-1280-customer-dashboard.webp); unit/RTL derivations |
| 11 | Booking wizard | Implemented | Six steps, one service, 30-minute duration-aware availability, edit/review/cancel/success, exact modern booking initialization, duplicate-submit lock, stale-slot recovery, and keyboard-only completion test. | [visitor booking](../e2e/booking.spec.ts) |
| 12 | My appointments | Implemented | All/upcoming/arrived/completed/cancelled/no-show/action-required filters, contextual actions, status/source badges, and empty states. | [claim journey](../e2e/customer-interactions.spec.ts); unit/RTL |
| 13 | Customer appointment details | Implemented | Full appointment facts, lifecycle, delay/expected arrival, cancellation/no-show information, and status/eligibility-gated actions. | [customer interactions](../e2e/customer-interactions.spec.ts) |
| 14 | Reschedule | Implemented | Eligible BOOKED only, inclusive 120-minute cutoff, allowance consumption, delay remedy, claimed-guest restrictions, availability revalidation, comparison, and identity preservation. | [remedy reschedule](../e2e/customer-interactions.spec.ts) |
| 15 | Cancellation dialog | Implemented | Confirmation, automatic CUSTOMER_EARLY/CUSTOMER_LATE/BARBER_DELAY classification, and no invented fees/refunds. | [early/late/delay cancellation](../e2e/customer-interactions.spec.ts) |
| 16 | Appointment claims | Implemented | Verified-phone inbox, confirm/reject dialogs, ownership/profile checks, one-time decisions, preserved BARBER provenance and non-acceptance. | [claim confirmation](../e2e/customer-interactions.spec.ts) |
| 17 | No-show response | Implemented | Report facts, pending-not-proof warning, eligible one-time confirm/dispute, independent review states, and no admin dispute workflow. | [no-show response](../e2e/customer-interactions.spec.ts) |
| 18 | Customer rating | Implemented | Accessible 1–5 star dialog, completed/verified/accepted eligibility, one rating per appointment, and duplicate/ineligible errors. | Unit/RTL only |
| 19 | Customer profile | Implemented | Editable display name, read-only verified phone/account roles, application/workspace links, and mock sign-out. | Unit/RTL only |
| 20 | Become a barber | Implemented | Public name/default hours, 30-minute alignment, start<end, ≥30 minutes, verified phone, one pending application, existing-barber denial, cancel, and history link. | [application/approval/reauth](../e2e/onboarding-guards.spec.ts) |
| 21 | Application status/history | Implemented | PENDING/APPROVED/REJECTED cards, admin notes, reapply, OTP reauthentication button, account/session role distinction, and preserved `returnTo`. | [application/approval/reauth](../e2e/onboarding-guards.spec.ts) |
| 22 | Barber dashboard | Implemented | Operational counts, today timeline, next appointment, schedule-derived hours, delays, and quick actions. No revenue/commission UI. | [approval journey](../e2e/onboarding-guards.spec.ts) |
| 23 | Barber calendar | Implemented | Daily/weekly views, navigation/today, AVAILABLE/BOOKED/BLOCKED slots, closed/full states, continuous multi-slot blocks, details drawer, manual-booking/block entry, and keyboard access. | [calendar screenshot](reference/screenshots/mobile-360-barber-calendar.webp); unit/RTL interactions |
| 24 | Barber appointments | Implemented | Desktop table/mobile cards, date/status/name/source filters, ownership scoping, and distinct customer/manual/claimed origins. | [appointments screenshot](reference/screenshots/desktop-1280-barber-appointments.webp) |
| 25 | Barber appointment details | Implemented | Full authorized facts, arrival/completion/cancel/delay/no-show/rating actions, confirmation dialogs, invalid-transition and duplicate protection. | [barber lifecycle](../e2e/barber.spec.ts) + [interactions](../e2e/customer-interactions.spec.ts) |
| 26 | Manual appointment | Implemented | Guest-only booking, owned service/date/time, phone validation, preview, schedule/overlap checks, and exact BOOKED/BARBER/NOT_REQUIRED/non-accepted initialization. | [manual booking lifecycle](../e2e/barber.spec.ts) |
| 27 | Delay management | Implemented | Positive whole minutes, expected-arrival preview, announce/update/remove, history, remedy eligibility, and customer visibility. | [delay remedy](../e2e/customer-interactions.spec.ts) |
| 28 | Mark arrived | Implemented | Confirmed BOOKED → ARRIVED transition with invalid-state denial. | [barber lifecycle](../e2e/barber.spec.ts) |
| 29 | Complete appointment | Implemented | Confirmed ARRIVED → COMPLETED transition; direct BOOKED → COMPLETED is rejected. | [barber lifecycle](../e2e/barber.spec.ts) |
| 30 | Mark no-show | Implemented | Stored deadline with grace and maximum delay, no early marking, report creation, accepted/guest review-state split, and simulated-clock scenarios. | [no-show journey](../e2e/customer-interactions.spec.ts) |
| 31 | Barber cancellation | Implemented | Required ≤255-character reason, confirmation, BOOKED-only cancellation, BARBER_REQUEST classification, and customer-visible reason. | Unit/RTL only |
| 32 | Barber rates customer | Implemented | Completed/owned/verified/accepted eligibility, 1–5 stars, one rating per side, and guest/claimed denial. | Unit/RTL only |
| 33 | Service management | Implemented | CRUD, 30-minute duration and non-negative integer price validation, ownership, stored-appointment conflict, and delete confirmation. | Unit/RTL only |
| 34 | Weekly schedule | Implemented | Seven-day Saturday-first editor, active switches, aligned valid intervals, conflict listing, copy-to-days, save, and unsaved-change link/unload guard. | Unit/RTL only |
| 35 | Blocked times | Implemented | List/week/day views, single/bulk create, edit/delete, overlap validation, availability exclusion, and private reasons confined to barber screens. | Unit/RTL only |
| 36 | Barber profile | Implemented | Read-only private profile with barber ID, phone, default hours, account/session roles, and management/workspace links. | Unit/RTL only |
| 37 | Admin dashboard | Implemented | Pending/approved/rejected/total counts, recent and awaiting-review lists, and view-all link. Scope is applications only. | [admin dashboard screenshot](reference/screenshots/desktop-1280-admin-dashboard.webp) |
| 38 | Admin applications | Implemented | Status filters, desktop table/mobile cards, all required columns, view/approve/reject actions, and PENDING-only review. | [admin review](../e2e/onboarding-guards.spec.ts) + [detail screenshot](reference/screenshots/mobile-360-admin-application.webp) |
| 39 | Admin application details | Implemented | Applicant/application facts, approval confirmation, profile/role/Friday-closed schedule creation, required-note rejection dialog, timestamp/note visibility, and read-only reviewed state. | [admin approval/reauth](../e2e/onboarding-guards.spec.ts) |
| 40 | Historical confirmation | Implemented | Public noindex compatibility page, six-digit code, TTL/attempt lockout, correct/incorrect/expired states, and ownership-checked customer rejection. | [historical confirmation/SEO](../e2e/historical-seo.spec.ts) |
| 41 | Appointment state model | Implemented | Exact operational statuses and supported transitions; confirmation and no-show review remain independent. | [barber lifecycle](../e2e/barber.spec.ts) + unit tests |
| 42 | Booking source | Implemented | CUSTOMER/BARBER provenance is preserved through claims, rescheduling, cancellation, completion, and no-show. | [claim invariants](../e2e/customer-interactions.spec.ts) |
| 43 | Cancellation classification | Implemented | Exact reason values and automatic customer/barber/delay classification. | [cancellation classifications](../e2e/customer-interactions.spec.ts) |
| 44 | Mock data models | Implemented | All specified shared models exist. `WeeklySchedule.barberId` is a documented frontend-only ownership key; no mandatory backend fields are invented. | Unit/RTL only |
| 45 | Reusable UI components | Implemented | Required navigation, cards, badges, calendars, date/time/phone/OTP/rating inputs, dialogs, states, search/filter/table, stepper, unsaved-change, access-denied, and not-found components exist. | [axe audits](../src/features/accessibility/Accessibility.test.tsx) + [screenshots](reference/screenshots/) |
| 46 | Status colors | Implemented | Statuses always include text labels. Theme contrast tests enforce WCAG AA for indigo/text/status pairs; booked/amber/muted/peach icon tokens were adjusted in 6A. | [contrast tests](../src/styles/tokens.test.ts) + [Lighthouse](LIGHTHOUSE.md) |
| 47 | Architecture | Implemented | UI → services → pure domain policies → repositories → mock store. No React/Zustand/Date.now in domain and no fetch/axios/XMLHttpRequest/WebSocket business layer; automated architecture guards enforce this. | [architecture guard](../src/architecture.test.ts) |
| 48 | Mock data/scenarios | Implemented | Deterministic interconnected seed covers all requested roles, services, schedules, blocks, appointment states, claims, applications, ratings, no-show reviews, historical confirmations, dev switcher, clock, persistence, and reset. | [deterministic reset helper](../e2e/helpers.ts) + all e2e |
| 49 | Mock business logic | Implemented | All listed simulations exist and cross-workspace integration tests prove bookings, blocks, delays, approvals, completions, and claims propagate correctly. | [production e2e suite](../e2e/) |
| 50 | Security/privacy simulation | Partial | Client route guards, active session roles, resource ownership checks, private-phone/reason non-disclosure, and no silent session role changes are implemented. Real backend authorization remains intentionally deferred. | [guards/reauth](../e2e/onboarding-guards.spec.ts) + [privacy SEO](../e2e/historical-seo.spec.ts) |
| 51 | Required errors/empty states | Implemented | Persian mapped domain errors and styled empty/error states cover the full required list, including application pending/reviewed and reauthentication states. | E2E error journeys + unit/RTL |
| 52 | Financial functionality | Deferred | No payment gateway, checkout, wallet, deposit, refund, payout, commission, settlement, cancellation fee, or transaction history. Architecture/content audit found no excluded financial implementation. | [exclusion audit](../src/architecture.test.ts) |
| 53 | Other future features | Deferred | No real-time chat, real SMS, push infrastructure, geolocation/maps, branches, multi-barber organizations, loyalty, discounts, subscriptions, multi-service booking, barber rescheduling, public reviews/leaderboards, CRM, admin disputes, identity documents, or profile portfolio uploads. | [exclusion audit](../src/architecture.test.ts) |

## Route map coverage

| Workspace | Route | Status |
|---|---|---|
| Public | `/` | Implemented |
| Public | `/barbers` | Implemented |
| Public | `/barbers/[barberId]` | Implemented; persisted-only fallback is `noindex` |
| Auth | `/auth/login` | Implemented |
| Auth | `/auth/verify` | Implemented |
| Auth | `/auth/complete-profile` | Implemented |
| Public compatibility | `/appointments/[appointmentId]/confirm` | Implemented; public and `noindex` |
| Customer | `/customer/dashboard` | Implemented |
| Customer | `/customer/book/[barberId]` | Implemented |
| Customer | `/customer/appointments` | Implemented |
| Customer | `/customer/appointments/[appointmentId]` | Implemented |
| Customer | `/customer/appointments/[appointmentId]/reschedule` | Implemented |
| Customer | `/customer/appointments/[appointmentId]/no-show-response` | Implemented |
| Customer | `/customer/claims` | Implemented |
| Customer | `/customer/profile` | Implemented |
| Customer | `/customer/become-a-barber` | Implemented |
| Customer | `/customer/barber-applications` | Implemented |
| Barber | `/barber/dashboard` | Implemented |
| Barber | `/barber/calendar` | Implemented |
| Barber | `/barber/appointments` | Implemented |
| Barber | `/barber/appointments/new` | Implemented |
| Barber | `/barber/appointments/[appointmentId]` | Implemented |
| Barber | `/barber/services` | Implemented |
| Barber | `/barber/schedule` | Implemented |
| Barber | `/barber/blocked-times` | Implemented |
| Barber | `/barber/profile` | Implemented |
| Admin | `/admin/dashboard` | Implemented |
| Admin | `/admin/barber-applications` | Implemented |
| Admin | `/admin/barber-applications/[applicationId]` | Implemented |
| Shared | `/403` | Implemented |
| Shared | `/404` | Implemented |
| Development only | `/dev/design-system` | Implemented; not a product route |

Cancellation, rating, delay, lifecycle, service editing, and blocked-time editing are intentionally nested dialogs/drawers as permitted by the SPEC.

## Phase 6A fixes and evidence

- Removed the retired `RoutePlaceholder` component and phase-placeholder messages; no in-scope placeholder routes remain.
- Centralized `Asia/Tehran` and `+03:30` in `src/config/app.ts`; runtime, seed, UI, fixtures, and tests now use the shared values.
- Added axe audits for login, OTP, booking, Jalali calendar, barber calendar, confirmation dialog, customer application, and admin review. All pass.
- Added keyboard-only booking completion, calendar selection/month navigation, and dialog focus/Escape restoration tests. All pass.
- Added WCAG AA token-contrast tests and reduced-motion regression coverage.
- Corrected calendar grid ARIA ownership by adding proper row/columnheader/gridcell structure.
- Added Jalali leap-year, Nowruz, month-boundary, Gregorian-year-boundary, Saturday-week, Persian-digit, and complete time-grid tests.
- Hardened long-name wrapping in public, booking, appointment, barber, and profile views.
- Added deep persisted-database validation, session role-escalation rejection, invalid-clock rejection, malformed JSON/legacy-version recovery tests, and hydration consistency tests.
- Added architecture guards for domain purity, network absence, retired placeholders, and centralized interactive policy values.
- Reused `TIME_OPTIONS` and central policy constants; removed an unsupported 255-character blocked-time reason cap and prevented negative service prices from being silently normalized to positive values.

## Phase 6A validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including logical-property RTL checks.
- `npm run format:check` — passed.
- `npm test` — passed twice consecutively: 46 test files, 267 tests.
- `npm run build` — passed (32 routes generated).
- `npm run check:production` — passed.
- Browser structural/computed-style audit — every implemented route passed at 360px; representative public/customer/barber/admin routes passed at 1280px.
- Browser long-name stress test — a 160-character unbroken Persian barber name no longer overflows the booking page at 360px.

## Phase 6B production evidence

- Added Playwright mobile-360 and desktop-1280 projects against a dedicated dev-tools-enabled production build. All 32 journey/evidence tests pass with deterministic per-test storage/clock reset.
- Added `npm run e2e`, `e2e:build`, and `e2e:start`; normal production builds keep dev tools disabled.
- Captured 20 compressed WebP screenshots in `docs/reference/screenshots/` (about 350 KB total).
- Mobile Lighthouse: `/` 100/100/100/100, `/barbers` 99/100/100/100, `/barbers/barber-arman` 91/100/100/100 (Performance/Accessibility/Best Practices/SEO). See `docs/LIGHTHOUSE.md`.
- Added production SEO and runtime scripts covering canonical metadata, JSON-LD, sitemap/robots, noindex, private-data non-disclosure, dev-tool hiding, `/dev/*` 404, and error/not-found pages.
- Added `README.md` and `docs/BACKEND_CONTRACT.md`; every backend assumption is marked **Confirm with backend**.
- Confirmed `docs/SPEC.md` and `docs/MASTER_PROMPT.md` have no commits after their original `e387ecf` addition.

## External boundaries

- Real backend authorization, SMS, server-side indexing of persisted-only barbers, payments, and other SPEC exclusions remain deferred.
- No Phase 6B target is unmet. Broader real-device/browser matrices beyond Chromium mobile/desktop remain an operational follow-up, not a product gap.
