# Backend Contract — Confirm With Backend

This document consolidates the frontend assumptions from `docs/ASSUMPTIONS.md`, the Partial rows in `docs/SPEC_COVERAGE.md` (§6 and §50), and the repository/service boundaries. **Every row requires backend confirmation before a real integration.**

## Time, calendar, and schedule

| Topic | Frontend assumption | Status |
|---|---|---|
| Timezone | `Asia/Tehran`, fixed `UTC+03:30`, no daylight-saving adjustment. Dates are `YYYY-MM-DD`; times are `HH:mm`. | Confirm with backend |
| Weekday representation | Canonical Saturday-first enum: Saturday `0`, Sunday `1`, Monday `2`, Tuesday `3`, Wednesday `4`, Thursday `5`, Friday `6`. | Confirm with backend |
| Schedule ownership | Every `WeeklySchedule` row carries `barberId`; schedules must never be resolved by array position. | Confirm with backend |
| Approved-barber seed | Activate every weekday except Friday with the requested default start/end interval. | Confirm with backend |
| Missing/inactive day | A missing or inactive schedule day means closed; default barber hours are not an availability fallback. | Confirm with backend |
| Schedule shape | One working interval per active day; no multiple shifts or recurring schedule model. | Confirm with backend |
| Booking window | The UI exposes 14 days from the current simulated/server date. | Confirm with backend |
| Clock authority | Production availability/cutoffs must use server time; the browser simulated clock is demo-only. | Confirm with backend |

## Policy constants

| Policy | Frontend value | Status |
|---|---:|---|
| Slot grid | 30 minutes | Confirm with backend |
| Cancellation cutoff | 120 minutes, inclusive at exactly T-120 | Confirm with backend |
| Reschedule cutoff | 120 minutes, inclusive at exactly T-120 | Confirm with backend |
| Normal reschedule allowance | 1 | Confirm with backend |
| No-show grace | 15 minutes | Confirm with backend |
| OTP TTL | 5 minutes | Confirm with backend |
| OTP maximum attempts | 5 | Confirm with backend |
| OTP resend cooldown | 60 seconds | Confirm with backend |
| OTP length | 6 digits | Confirm with backend |
| Historical confirmation TTL | 15 minutes | Confirm with backend |
| Historical confirmation attempts | 5 | Confirm with backend |
| Cancellation reason maximum | 255 characters | Confirm with backend |
| Rating range | Integer 1–5 | Confirm with backend |
| Minimum work interval | 30 minutes | Confirm with backend |
| Mock OTP | `123456`; never a production credential | Confirm with backend |

## Pricing and currency

| Topic | Frontend assumption | Status |
|---|---|---|
| Currency | Toman, formatted with Persian digits and thousands separators. | Confirm with backend |
| Price shape | Non-negative integer in the smallest supported unit; the UI does not model Rial/Toman conversion. | Confirm with backend |
| Financial behavior | No payment, checkout, wallet, refund, payout, commission, cancellation fee, or transaction history is implemented. | Confirm with backend |

## Authentication, roles, and sessions

| Topic | Frontend assumption | Status |
|---|---|---|
| Phone identity | Iranian mobile normalization accepts `09…`, `+989…`, `00989…`, spaces, parentheses, and hyphens; stored normalized form is `09XXXXXXXXX`. | Confirm with backend |
| OTP transport | Request, verify, and resend are repository operations. No real SMS provider is connected. | Confirm with backend |
| Resend behavior | Re-requesting during cooldown opens the existing challenge instead of silently replacing it. | Confirm with backend |
| Unknown phone | The mock creates a verified local CUSTOMER account; production registration/account-creation rules are unspecified. | Confirm with backend |
| Customer profile | Verified phone identity and customer profile are separate; CUSTOMER role is added only after profile creation. | Confirm with backend |
| Account roles | `User.roles` is the durable account permission set. | Confirm with backend |
| Session roles | `MockSession.activeSessionRoles` is the issued session/token permission set and is distinct from account roles. | Confirm with backend |
| Approval | Approval adds BARBER to account roles only and must not mutate the applicant's current session. | Confirm with backend |
| Reauthentication | A fresh OTP round-trip refreshes session roles from current account roles and preserves a safe `returnTo`. | Confirm with backend |
| Role switching | CUSTOMER+BARBER users can navigate between workspaces while retaining both active roles; ADMIN remains scoped to application tooling. | Confirm with backend |
| Authorization | Route guards and ownership checks are prototype-only; the backend must enforce them on every endpoint. | Confirm with backend |
| Session transport | Token/session issuance, refresh, revocation, expiry, and OTP reauthentication endpoints are not defined by the frontend. | Confirm with backend |

## Barber applications and onboarding

| Topic | Frontend assumption | Status |
|---|---|---|
| Application fields | ID, user ID, requested public name, default start/end, status, submitted/reviewed timestamps, and review note. | Confirm with backend |
| Statuses | Exact `PENDING`, `APPROVED`, `REJECTED`. | Confirm with backend |
| Eligibility | Verified phone and CUSTOMER role required; one pending application per user; existing barbers cannot apply. | Confirm with backend |
| Review permission | Only an authenticated active ADMIN can list/read/review applications in the prototype. | Confirm with backend |
| Applicant privacy | Applicants can read only their own applications. | Confirm with backend |
| Rejection | Note is trimmed, non-empty, stored with review timestamp, and visible to the applicant. | Confirm with backend |
| Reviewed records | Reviewed applications are read-only; repeat review returns `APPLICATION_ALREADY_REVIEWED`. | Confirm with backend |
| Approval transaction | Barber profile, Friday-closed schedule, BARBER account role, and APPROVED application should be written atomically. | Confirm with backend |
| Initial services | A newly approved barber starts with zero services; no services are copied/inferred. | Confirm with backend |
| IDs | Mock application/barber IDs use browser UUIDs; production ID and slug assignment are unspecified. | Confirm with backend |
| Admin scope | Admin tooling is limited to barber applications; no appointment, financial, or user-management admin tools. | Confirm with backend |

## Appointments and eligibility fields

| Topic | Frontend assumption | Status |
|---|---|---|
| Operational status | Exact `BOOKED`, `ARRIVED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`. | Confirm with backend |
| Normal transitions | `BOOKED → ARRIVED → COMPLETED`; `BOOKED → CANCELLED`; `BOOKED → NO_SHOW`. | Confirm with backend |
| Booking source | Exact `CUSTOMER` or `BARBER`; provenance never changes after claim/reschedule/cancel/complete/no-show. | Confirm with backend |
| Acceptance | `customerAccepted` is independent from booking source, ownership, confirmation, and operational status. | Confirm with backend |
| Confirmation | Exact `NOT_REQUIRED`, `PENDING`, `CONFIRMED`, `EXPIRED`, `REJECTED`; historical-only. | Confirm with backend |
| Cancellation classification | Exact `CUSTOMER_REQUEST`, `CUSTOMER_EARLY`, `CUSTOMER_LATE`, `BARBER_REQUEST`, `BARBER_DELAY`, `OTHER`. | Confirm with backend |
| Manual guest booking | Starts `BOOKED / BARBER / NOT_REQUIRED / customerAccepted=false`; matching phone never auto-links a customer. | Confirm with backend |
| Availability | Derived from weekly schedule, service duration, active appointments, blocked intervals, and server time. | Confirm with backend |
| Internal state | `AppointmentInternalState` is frontend mock state and is not assumed to exist in the public appointment response. | Confirm with backend |
| Reschedule eligibility | Expose `rescheduleAvailable`, remaining allowance, cutoff result, and delay-remedy eligibility explicitly. | Confirm with backend |
| Delay state | Expose current delay, expected arrival, maximum announced delay, delay history, and remedy eligibility. | Confirm with backend |
| No-show deadline | Appointment start + grace + maximum announced delay; reducing/removing delay never shortens an established deadline. | Confirm with backend |
| No-show review | Exact `PENDING_CUSTOMER`, `CUSTOMER_CONFIRMED_ABSENCE`, `DISPUTED`, `NOT_APPLICABLE`; one final customer response. | Confirm with backend |
| Rating eligibility | Expose customer/barber eligibility and existing ratings; each side may rate once only when verified/accepted/completed. | Confirm with backend |
| Historical confirmation | Expose code metadata, TTL, attempts, and terminal states separately from modern bookings. | Confirm with backend |
| Allowed actions | The API should return or enforce server-side allowed actions; the frontend must not treat displayed status alone as authorization. | Confirm with backend |

## Claims, services, schedules, and blocked times

| Topic | Frontend assumption | Status |
|---|---|---|
| Claim matching | Verified customer phone must match a BARBER-source guest booking with no owner, active/future appointment, and no prior decision. | Confirm with backend |
| Claim confirmation | Links customer identity but preserves BARBER source and `customerAccepted=false`. | Confirm with backend |
| Claim rejection | Records a final rejection and removes the inbox item without cancelling the appointment. | Confirm with backend |
| Claimed-guest eligibility | Claiming alone grants no normal reschedule allowance or rating eligibility. | Confirm with backend |
| Service ownership | Every service belongs to one barber; duration is a positive 30-minute multiple; price is a non-negative integer. | Confirm with backend |
| Stored-data conflict | The prototype blocks edit/delete of a service linked to an appointment. | Confirm with backend |
| Bulk blocks | All intervals validate before any write; blocks are independent, not recurring. | Confirm with backend |
| Block privacy | Private reasons are visible only in barber workflows and never in public availability/HTML. | Confirm with backend |
| Overlap rules | Active appointments and other blocked intervals cannot overlap new blocks/schedules. | Confirm with backend |
| Unsaved changes | Browser navigation/unload warnings are frontend-only; no backend draft model is assumed. | Confirm with backend |

## Public SEO and discovery endpoints

| Topic | Frontend assumption | Status |
|---|---|---|
| Public list | Server-rendered approved barber list supports name search only. | Confirm with backend |
| Public detail | `/barbers/[barberId]` exposes public name, schedule-derived hours, services, and availability. | Confirm with backend |
| Sitemap IDs | `generateStaticParams` and `sitemap.ts` need the authoritative public barber ID list. | Confirm with backend |
| Persisted-only barbers | Browser-local approvals are overlaid client-side and their profile fallback is `noindex`; a real backend must make them server-rendered/indexable. | Confirm with backend |
| Privacy | Public payloads/HTML must omit private authentication phones, blocked-time reasons, aggregate ratings, reviews, and addresses. | Confirm with backend |
| Metadata | Persian title/description, canonical, Open Graph/Twitter, and HairSalon/BarberShop/BreadcrumbList JSON-LD are required. | Confirm with backend |
| Noindex | Auth, customer, barber, admin, historical confirmation, 403, 404, dev, and persisted-only fallback routes are noindex. | Confirm with backend |
| Cache/revalidation | Public pages currently revalidate hourly; production cache/invalidation policy after approval is unspecified. | Confirm with backend |

## Error contract

The frontend maps domain errors to Persian UI messages. The backend adapter must map to these codes or agree on additions:

- Input/auth: `INVALID_INPUT`, `INVALID_PHONE`, `INVALID_OTP`, `OTP_EXPIRED`, `OTP_ATTEMPTS_EXCEEDED`, `OTP_RESEND_COOLDOWN`, `PROFILE_REQUIRED`, `UNAUTHENTICATED`, `ACCESS_DENIED`, `NOT_FOUND`, `REAUTHENTICATION_REQUIRED`.
- Appointments: `INVALID_TRANSITION`, `APPOINTMENT_NOT_ACTIVE`, `APPOINTMENT_NOT_BOOKED`, `APPOINTMENT_PAST`, `CANCELLATION_NOT_ALLOWED`, `CANCELLATION_REASON_REQUIRED`, `CANCELLATION_REASON_TOO_LONG`, `RESCHEDULE_NOT_ALLOWED`, `RESCHEDULE_ALLOWANCE_EXHAUSTED`, `RESCHEDULE_CUTOFF_PASSED`, `DELAY_NOT_ALLOWED`, `NO_SHOW_TOO_EARLY`, `NO_SHOW_NOT_ALLOWED`, `NO_SHOW_RESPONSE_NOT_ALLOWED`, `NO_SHOW_RESPONSE_ALREADY_SUBMITTED`.
- Claims/ratings/confirmation: `CLAIM_INVALID`, `CLAIM_ALREADY_DECIDED`, `RATING_NOT_ELIGIBLE`, `DUPLICATE_RATING`, `INVALID_RATING`, `CONFIRMATION_EXPIRED`, `CONFIRMATION_INVALID_CODE`, `CONFIRMATION_ATTEMPTS_EXCEEDED`, `CONFIRMATION_NOT_PENDING`.
- Catalog/schedule/applications: `SCHEDULE_INVALID`, `SCHEDULE_CONFLICT`, `BLOCKED_TIME_INVALID`, `BLOCKED_TIME_CONFLICT`, `SERVICE_INVALID`, `SERVICE_BARBER_MISMATCH`, `APPLICATION_INVALID`, `APPLICATION_ALREADY_PENDING`, `APPLICATION_ALREADY_REVIEWED`, `ALREADY_BARBER`.
- Availability: `SLOT_UNAVAILABLE`, `OUTSIDE_WORKING_HOURS`, `CLOSED_DAY`, `INVALID_DELAY`.

Status for the complete error mapping: **Confirm with backend**.

## Deployment and mock-only behavior

| Topic | Frontend assumption | Status |
|---|---|---|
| Environment | `NEXT_PUBLIC_SITE_URL` is the public origin; `NEXT_PUBLIC_DEV_TOOLS=false` in normal production. | Confirm with backend |
| Persistence | `gheychi-demo-database`, `gheychi-session`, and `gheychi-clock` are browser-local demo stores, not production storage. | Confirm with backend |
| Dev tools | Account switching, reset, scenario links, and simulated clock must never be publicly enabled. | Confirm with backend |
| API transport | No endpoint paths, HTTP verbs, pagination, auth headers, or response envelopes are hardcoded in UI components. | Confirm with backend |
| Atomicity/idempotency | Booking, approval, claim, rating, no-show, and lifecycle writes need backend idempotency/transaction rules. | Confirm with backend |
