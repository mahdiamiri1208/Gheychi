# Phase 2 Progress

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
