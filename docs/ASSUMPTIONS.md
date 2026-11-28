# Assumptions

## Demo time and timezone

- The deterministic seed is anchored to `2026-11-28T10:00:00+03:30` (`DEMO_TODAY`/`DEMO_NOW`). The live clock defaults to real time as required by the Master Prompt; the dev panel can jump to the fixed demo time. Change `src/config/app.ts` to rebase all scenarios.
- Iran is treated as a fixed `UTC+03:30` timezone because the current civil calendar does not observe daylight-saving time. ISO dates remain `YYYY-MM-DD` and times remain `HH:mm` in domain data.

## Schedule representation

- SPEC §44 defines the public `WeeklySchedule` shape as day/start/end/active. The frontend model adds a `barberId` ownership key to every schedule row so mock persistence and repositories never depend on barber array order. This is a frontend modeling decision; a future backend adapter can map it to the backend's actual relation.
- Weekday indexes use the canonical `WeekDay` enum in `src/domain/weekday.ts`, ordered Saturday-first through Friday. `weekDayIndex()`, calendars, seed data, repositories, services, and approval schedule seeding all use that enum.
- The default approved-barber schedule activates every canonical weekday except `appConfig.defaultSchedule.closedDay`, which is `WeekDay.FRIDAY`.
- Persisted demo data version `2` resets legacy version-1 data that used positional seven-day schedule blocks.

## Policy boundaries

- The 120-minute cancellation/reschedule cutoff is inclusive: exactly 120 minutes remains early/normal; 119 minutes is late/cut off.
- OTP and historical confirmation validity expire at the exact TTL boundary. Incorrect attempts are capped at the configured maximum.
- A no-show deadline is the appointment start plus the grace period plus the maximum announced delay. Reducing/removing a delay never shortens an already established deadline.
- A delay remedy may bypass the normal reschedule cutoff and exhausted allowance. A claimed guest booking still requires an explicit delay remedy; claiming alone does not grant normal rescheduling eligibility.
- Claim confirmation preserves `bookingSource=BARBER` and `customerAccepted=false`.
- Approval changes account roles only. Existing `activeSessionRoles` change only after explicit reauthentication or an active-role switch.

## Frontend/security

- Route guards and roles are prototype-only client behavior, not backend authorization. Resource ownership checks belong in future authenticated services/backend endpoints.
- Browser persistence is versioned under `gheychi-demo-database`, `gheychi-session`, and `gheychi-clock`; invalid/migrated data falls back to the deterministic seed.
- `NEXT_PUBLIC_SITE_URL` defaults to `http://localhost:3000` for local canonical/OG URLs and must be set for deployment.
- Dev tools render only in development or when `NEXT_PUBLIC_DEV_TOOLS=true`.

## Design and content

- The supplied logo is always mounted on a dark indigo plate. The scissors mark is used for generated favicons/app icons.
- No separate mobile mockup was supplied, so the written Master §4 layout guidance is the visual reference.
- All product screens are Phase 1 routing placeholders. Their metadata, layouts, guards, and design-system states are complete; feature behavior belongs to later phases.
- Public seed data excludes private phone numbers and blocked-time reasons.
