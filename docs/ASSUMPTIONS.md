# Assumptions

## Demo time and timezone

- The deterministic seed is anchored to `2026-11-28T10:00:00+03:30` (`DEMO_TODAY`/`DEMO_NOW`). The live clock defaults to real time as required by the Master Prompt; the dev panel can jump to the fixed demo time or advance by a custom number of minutes. Change `src/config/app.ts` to rebase all scenarios.
- Iran is treated as a fixed `UTC+03:30` timezone because the current civil calendar does not observe daylight-saving time. ISO dates remain `YYYY-MM-DD` and times remain `HH:mm` in domain data.
- Server-rendered public hours are computed from seed schedules with the request/revalidate time. Client islands refine those labels and date windows from the persisted simulated clock after hydration.

## Schedule representation

- SPEC §44 defines the public `WeeklySchedule` shape as day/start/end/active. The frontend model adds a `barberId` ownership key to every schedule row so mock persistence and repositories never depend on barber array order. This is a frontend modeling decision; a future backend adapter can map it to the backend's actual relation.
- Weekday indexes use the canonical `WeekDay` enum in `src/domain/weekday.ts`, ordered Saturday-first through Friday. `weekDayIndex()`, calendars, seed data, repositories, services, and approval schedule seeding all use that enum.
- The default approved-barber schedule activates every canonical weekday except `appConfig.defaultSchedule.closedDay`, which is `WeekDay.FRIDAY`.
- Persisted demo data version `3` resets older versions, including legacy data that used positional seven-day schedule blocks.
- Public “today” labels never fall back to `Barber.workStartTime`/`workEndTime`; a missing or inactive schedule day is shown as closed.

## Policy boundaries

- The 120-minute cancellation/reschedule cutoff is inclusive: exactly 120 minutes remains early/normal; 119 minutes is late/cut off.
- OTP and historical confirmation validity expire at the exact TTL boundary. Incorrect attempts are capped at the configured maximum.
- Re-requesting an OTP for an existing phone uses the resend path and cooldown instead of replacing the challenge. Logging in during cooldown opens the existing verification challenge.
- A no-show deadline is the appointment start plus the grace period plus the maximum announced delay. Reducing/removing a delay never shortens an already established deadline.
- A delay remedy may bypass the normal reschedule cutoff and exhausted allowance. A claimed guest booking still requires an explicit delay remedy; claiming alone does not grant normal rescheduling eligibility.
- Claim confirmation preserves `bookingSource=BARBER` and `customerAccepted=false`.
- Approval changes account roles only. Existing `activeSessionRoles` change only after explicit OTP reauthentication; the dev account switcher intentionally bypasses this product rule for demos.
- Customer cancellation classification is automatic and shown before confirmation. No cancellation fee, refund, or monetary penalty is calculated.

## Authentication and booking intent

- An unknown verified phone creates a deterministic local `CUSTOMER` account. Existing account roles are preserved during login; `CUSTOMER` is added only when the user completes customer-profile creation.
- Booking intent is stored in `sessionStorage` as barber/service/date/time and takes priority over the generic return target after authentication.
- Sign-out clears booking intent, return target, auth phone, and last-booking success state so another account cannot resume the previous user's flow.
- The booking date window is 14 days, configured by `appConfig.bookingWindowDays`. Closed dates remain selectable so the closed-day state can be explained.
- The last successful booking reference is retained in `sessionStorage` for reload recovery; a fresh navigation starts a new booking.

## Frontend/security

- Route guards and roles are prototype-only client behavior, not backend authorization. Resource ownership checks belong in future authenticated services/backend endpoints.
- Browser persistence is versioned under `gheychi-demo-database`, `gheychi-session`, and `gheychi-clock`; invalid/migrated data falls back to the deterministic seed.
- `NEXT_PUBLIC_SITE_URL` defaults to `http://localhost:3000` for local canonical/OG URLs and must be set for deployment.
- Dev tools render only in development or when `NEXT_PUBLIC_DEV_TOOLS=true`.
- Public search supports barber names only. Location, distance, ratings, categories, and favorites are not fabricated.
- Dashboard action-required entries are derived from real mock data and link to the implemented claim, historical-confirmation, no-show, and barber-application workflows.

## Phase 3 barber workspace

- The barber workspace resolves the current barber from `session.userId`; passing a different `barberId` to scoped repository reads/writes returns `ACCESS_DENIED`. This is still prototype authorization, not a replacement for backend security.
- Dashboard status counts cover the barber's full owned appointment history, while “upcoming” includes only BOOKED/ARRIVED appointments starting at or after the simulated current time. The timeline contains all appointments dated today.
- The operational calendar renders active BOOKED/ARRIVED reservations and blocked intervals. Historical CANCELLED/COMPLETED/NO_SHOW records remain available in the appointment list and details.
- Calendar free-slot decisions use `AvailabilityService` with 30-minute duration. Appointment and block positioning is presentation only; no scheduling rule is duplicated in calendar components.
- A service linked to any stored appointment cannot be edited or deleted in the prototype. This intentionally simulates the SPEC's stored-data conflict behavior and may be relaxed by a future backend adapter.
- Bulk blocked-time creation validates the entire collection before writing. Blocks are independent intervals; no recurring-block model is assumed.
- Booking origin badges are derived as CUSTOMER for customer bookings, CLAIMED_GUEST when `AppointmentInternalState.claimedGuest` is true, and MANUAL_GUEST otherwise. Claiming never changes `bookingSource` or customer acceptance.
- Manual guest booking requires the authenticated barber's `userId` in addition to `barberId`; a matching guest phone never links a customer automatically.
- Workspace switching lists only `activeSessionRoles`. Account roles outside the active session require reauthentication before they appear as available workspaces.
- Schedule unsaved-change protection intercepts same-origin link clicks and page unload. Browser back-button prompting remains native browser behavior.
- The barber profile is read-only. Default working hours are shown as profile metadata; the weekly schedule remains the availability source of truth.
- Blocked-time reasons are private to barber workspace screens and are never included in availability projections or public seed data.

## Phase 6A quality assurance

- `APP_TIME_ZONE` and `APP_UTC_OFFSET` in `src/config/app.ts` are the single fixed-timezone constants. Iran is still treated as UTC+03:30 because the current civil calendar does not observe daylight-saving time.
- The 6A contrast adjustment darkens muted text, booked blue, and amber warning/arrival text to meet WCAG AA on their actual soft backgrounds. `peach-700` is used for meaningful icons while the original `peach-500` remains available as a decorative core token.
- Axe runs in jsdom with its color-contrast rule disabled because canvas/layout color sampling is not reliable there; `src/styles/tokens.test.ts` independently calculates and enforces the required token contrast ratios.
- Persisted demo data is validated structurally before hydration. Invalid nested records, role-escalating sessions, invalid clock values, malformed JSON, and legacy store versions fall back to seed/null/current-safe state. This remains prototype resilience, not backend validation.
- Phase 6A used browser structural/computed-style checks across all routes at 360px plus representative desktop routes. Phase 6B adds 20 Playwright WebP screenshots and mobile Lighthouse reports in `docs/LIGHTHOUSE.md`.
- Blocked-time reasons have no invented frontend maximum length. The 255-character limit remains only where the SPEC defines it for barber cancellation reasons.
- Service price input preserves a negative sign long enough for domain validation to reject it instead of silently stripping the sign and accepting a positive amount.

## Phase 5 admin and barber onboarding

- Application services require an explicit mock session. Customer list/get operations are scoped to `session.userId`; admin list/get/review operations require active `ADMIN`; submission cannot spoof another `userId`. These checks remain prototype-only and must be repeated by authenticated backend endpoints.
- Approval is intentionally orchestrated by the existing `BarberApplicationService`, not by UI code. It reuses `createDefaultSchedules`, the canonical Saturday-first weekday enum, and `appConfig.defaultSchedule.closedDay` (Friday). Every schedule row carries the new `barberId`.
- A newly approved barber starts with no service offerings. The prototype does not infer or copy services from another account; dashboard and service-management empty states direct the barber to create the first service.
- Approval changes account roles but never session roles. A fresh OTP verification is the only product-flow operation that refreshes `activeSessionRoles`; the dev account switcher intentionally bypasses OTP and issues the selected account's roles for demo testing.
- Reauthentication requests a challenge for the already verified account phone, stores the safe return target in `sessionStorage`, and completes only after `AuthService.verifyOtp` succeeds. A different account's phone is rejected without changing the current session.
- Workspace navigation preserves the full active-role set for a reauthenticated CUSTOMER+BARBER account. The current route determines the visible workspace; switching workspaces does not silently revoke the other active role.
- Rejection notes have no invented maximum length in the prototype; they are trimmed, must be non-empty, and are displayed to the applicant. Reviewed applications are read-only.
- New barber and application IDs use browser-generated UUIDs. A future backend may assign IDs and slugs; UI code depends on repository/service results rather than a specific backend identifier format.
- Persisted-only barbers are overlaid onto public discovery from the hydrated client database through `buildPublicBarberCatalog`. The dynamic `/barbers/[barberId]` route has a client fallback for those IDs and returns `noindex` metadata because the server seed repository cannot know browser-local approvals.
- In a real backend, approval should write the barber and Friday-closed default schedule atomically, then the public barber API should feed the server-safe public repository used by `/barbers`, `/barbers/[barberId]`, `generateStaticParams`, and `sitemap.ts`. That API must omit private phone numbers and blocked-time reasons. Only backend-persisted approved barbers would be server-rendered and indexed; the local client overlay remains a prototype demo path.
- The public discovery client island is wrapped in Suspense because it reads `useSearchParams` on a statically generated route. This prevents the loading fallback from replacing the hydrated catalog.
- Customer-profile completion captures the post-auth destination before enabling the CUSTOMER role. This avoids a synchronous persisted-store update causing the existing-profile redirect effect to clear `returnTo` before form submission uses it.
- Phase 5 does not change the persisted database shape, so `DEMO_STORE_VERSION` remains `3`; legacy positional schedules are still rejected/reset by the existing migration.

## Phase 4 post-booking interactions

- A delay changes only the expected arrival (`scheduled start + current delay`), never the original scheduled slot. Reducing/removing a delay updates the current value but preserves the historical delay entries and the already-established no-show deadline.
- Rescheduling keeps the currently announced delay attached to the appointment and recomputes expected arrival from the new start. The appointment ID, barber, service, duration, and invited/claimed identity are preserved.
- The normal reschedule allowance is consumed only by a successful normal reschedule. A delay-remedy reschedule is available even when the allowance is exhausted or the cutoff has passed, and it clears the remedy flag without consuming an allowance.
- A barber can mark no-show only at or after the stored deadline. A report starts as `PENDING_CUSTOMER`; it does not by itself prove absence or apply a penalty. The customer gets one final accept/dispute response; confirm applies the no-show consequence and dispute leaves it unapplied.
- Claimable appointments require a verified-phone match with a BARBER-source guest booking that has no linked customer, is still active, starts in the future, and has no prior confirmed/rejected decision. Rejecting removes it from that user's inbox permanently; the appointment itself remains BOOKED and unowned.
- Claim confirmation links `customerId`/name/phone and sets the internal claimed-guest flag, but keeps `bookingSource=BARBER` and `customerAccepted=false`. Claiming alone does not grant normal reschedule allowance or rating eligibility.
- Ratings are integer 1–5 and are allowed once per side only when the completed-appointment eligibility flags are true. A failed/duplicate submit does not consume eligibility. The rating dialog resets its stars by mounting its body only while open.
- Historical confirmation codes use the configured TTL and maximum attempts. Wrong attempts are persisted; an expired or exhausted request shows a terminal state. Customer rejection is an authenticated, ownership-checked operation that cancels the historical appointment with `OTHER` classification and preserves the public page's noindex/no-private-phone behavior.
- Phase 4 adds demo store version `3`. New deterministic BOOKED scenarios are `apt-booked-delay-remedy`, `apt-normal-reschedule`, `apt-no-show-accepted-booked`, and `apt-no-show-guest-booked`; existing scenario IDs stay stable.
- Cross-account Phase 4 operations return `ACCESS_DENIED` through service ownership checks. This remains prototype client authorization, not backend security.

## Design and content

- The supplied logo is always mounted on a dark indigo plate. The scissors mark is used for generated favicons/app icons.
- The supplied mobile mockup is saved at `docs/reference/mobile-mockup.webp`; Phase 2 uses its layout patterns but not its photos, ratings, distances, favorites, or promotions.
- Phase 1 routing placeholders remain only for explicitly out-of-scope features. Public, auth, dashboard, booking, appointments, details/cancellation, and customer profile are implemented.
- Public seed data excludes private phone numbers and blocked-time reasons.
