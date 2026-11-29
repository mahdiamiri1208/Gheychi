# Gheychi (قیچی)

A Persian, RTL barber-booking marketplace prototype built with Next.js App Router, TypeScript, Tailwind CSS, Zustand, React Hook Form, Zod, and deterministic local mock data. No backend or HTTP business layer is required to run the demo.

## Requirements

- Node.js 20+ and npm
- Google Chrome for Playwright/Lighthouse by default. Set `E2E_CHROME_CHANNEL=msedge` to use Edge instead.
- If Chrome is unavailable, install Playwright Chromium with `npx playwright install chromium` and adjust the Playwright `channel` setting.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The deterministic seed is anchored to `2026-11-28T10:00:00+03:30`; use the simulated clock for reproducible appointment boundaries.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with dev tools |
| `npm run build` | Normal production build; dev tools hidden |
| `npm start` | Start the normal production build |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint plus logical-property RTL check |
| `npm test` | Vitest domain/service/RTL suite |
| `npm run format:check` | Prettier check |
| `npm run e2e` | Dedicated dev-tools-enabled production build plus Playwright mobile/desktop journeys |
| `npm run e2e:build` | Build only the e2e production bundle |
| `npm run e2e:start` | Start the e2e bundle on port 3100 |
| `npm run e2e:ui` | Playwright UI runner |
| `npm run lighthouse` | Normal build plus mobile Lighthouse on the three public routes |
| `npm run check:seo` | Normal build plus production metadata/JSON-LD/sitemap/robots/privacy checks |
| `npm run check:production` | Static and runtime checks proving normal production hides dev tools and `/dev/*` |

The e2e scripts explicitly set `NEXT_PUBLIC_DEV_TOOLS=true`; normal `build`/`start` never do. Each Playwright test gets a fresh browser context, clears demo storage, and resets the clock to `DEMO_NOW`.

## Architecture

```text
UI/components
  → feature hooks
  → application services
  → pure domain policies/types
  → repository interfaces
  → MockRepository + persisted Zustand store
```

- `src/domain` contains pure TypeScript only: no React, Zustand, network, or `Date.now()`.
- `src/services` orchestrates repositories and domain policies and returns typed `Result<T, DomainErrorCode>` values.
- `src/repositories/interfaces.ts` is the future API boundary.
- Public SEO pages use the server-safe seed repository; client islands refine dynamic state from the persisted store.
- Account roles and `activeSessionRoles` are separate. Approval changes account roles only; OTP reauthentication refreshes session roles.

## Folder structure

```text
src/
  app/                 Next.js routes, layouts, metadata
  components/          UI primitives and shared product components
  features/            Auth, discovery, booking, appointments, barber, admin, applications
  domain/              Pure models, policies, result/error types
  services/            Application orchestration
  repositories/        Interfaces, mock implementations, public seed adapter
  store/               Persisted database, session, clock, UI stores
  mocks/               Deterministic seed data and scenarios
  config/              Routes, policy constants, app/brand configuration
  messages/fa.ts       All Persian UI copy
  utils/               Jalali, time, Persian digits, phone, pricing helpers
  styles/              Design tokens
e2e/                   Playwright production journeys and screenshots
scripts/               Lighthouse, SEO, production, brand checks
docs/                  Spec, assumptions, coverage, backend contract, evidence
```

## Demo accounts

OTP is always `123456` for the mock flow.

| Account | Phone | Roles |
|---|---|---|
| Admin | `09121000000` | ADMIN |
| نگار احمدی | `09121000001` | CUSTOMER |
| پارسا مرادی | `09121000002` | CUSTOMER |
| مریم رحیمی | `09121000003` | CUSTOMER |
| نیلوفر کریمی | `09121000004` | CUSTOMER; seeded pending application |
| سینا جعفری | `09121000005` | CUSTOMER; seeded rejected application |
| بردیا کیانی | `09121000006` | CUSTOMER + BARBER |
| آرمان نیک‌روش | `09121000009` | BARBER |
| سامان رستگار | `09121000010` | BARBER |

An unknown valid Iranian phone creates a local verified CUSTOMER account and then asks for a customer display name. The dev account switcher intentionally bypasses OTP and issues the selected account's roles for demo testing.

## Scenario list

- Visitor booking: `/barbers/barber-arman` → service/date/time → OTP → profile → review → success.
- Manual guest lifecycle: `/barber/appointments/new` → details → arrival → completion.
- Early/late cancellation: `apt-upcoming-booked` before/inside the 120-minute cutoff.
- Delay remedy: `apt-booked-delay-remedy` → customer reschedule or `BARBER_DELAY` cancellation.
- No-show: `apt-no-show-accepted-booked` after its stored deadline → customer dispute/confirm.
- Claim: `/customer/claims` → confirm `apt-unclaimed-guest`; BARBER provenance and non-acceptance remain unchanged.
- Onboarding: customer application → admin approval → OTP reauthentication → barber dashboard → public discovery.
- Rejection: admin note is visible to the applicant and a new application is allowed.
- Historical confirmation: `/appointments/apt-confirmation-pending/confirm`; code `483920`. Expired scenario: `apt-confirmation-expired`.
- Guards: unauthenticated redirect, plain 403 for missing roles, and a distinct reauthentication-required state when the account has BARBER but the session does not.

## Simulated clock

Open «ابزارهای نمونه» in development or the e2e build:

- «رفتن به زمان نمونه» restores `DEMO_NOW`.
- «۱۵ دقیقه جلو» advances the clock.
- «پرش با مقدار دلخواه» accepts a custom minute count.
- «بازگشت به زمان واقعی» returns to real time.
- «بازنشانی داده‌های نمونه» restores the deterministic seed and signs out.

All domain time decisions read the injected clock. Dates are ISO `YYYY-MM-DD`; times are `HH:mm`; the fixed timezone is `Asia/Tehran` / `+03:30`.

## How to swap MockRepository for a real API

1. Implement HTTP repositories that satisfy the interfaces in `src/repositories/interfaces.ts`. Keep components unaware of endpoint shapes.
2. Return the same domain enums and typed `Result` errors. Map transport/validation failures to existing `DomainErrorCode` values or extend the union and Persian message map deliberately.
3. Compose a real `ServiceRepositoryBundle` and inject a server/client clock. Do not place browser storage or Zustand in `src/domain`.
4. Replace the client mock adapter in `src/services/client.ts`; services and feature hooks should not need rewrites.
5. Add a server-safe public barber repository for `/barbers`, `/barbers/[barberId]`, `generateStaticParams`, and `sitemap.ts`. It must omit private phone numbers and blocked-time reasons.
6. Make approval atomic on the backend: create the barber, seed the Friday-closed schedule, add BARBER to account roles, and mark the application APPROVED in one transaction.
7. Keep account roles separate from session/token roles. Provide an OTP reauthentication endpoint that issues refreshed permissions only after verification and preserves the safe return target.
8. Enforce customer/barber/admin ownership on the server. Client guards remain UX only.
9. Remove dev-only account switching, reset, and simulated-clock behavior from production builds.
10. Confirm every item in `docs/BACKEND_CONTRACT.md` with the backend team before cutover.

See `docs/BACKEND_CONTRACT.md` for the consolidated assumptions.

## Brand assets

- Replace `public/brand/logo.png` and update `src/config/brand.ts` (`logo`, `logoAlt`, colors).
- The logo is always mounted on a dark indigo plate.
- Change the palette in `src/styles/tokens.css`; Tailwind color utilities map to those variables in `src/app/globals.css`.
- Regenerate favicons/app/OG assets with `node scripts/generate-brand-assets.mjs` after replacing the source mark/logo.
- `src/app/icon.svg` provides the Next.js favicon route.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical/OG/sitemap/robots origin |
| `NEXT_PUBLIC_DEV_TOOLS` | `false` in normal production | Enables the demo account switcher, clock, reset, and scenario links |

Copy `.env.example` to `.env.local`. Never enable dev tools in a public production deployment; the dedicated e2e scripts override the flag only for their isolated build.

## Demo script (under 10 minutes)

1. **0:00–1:30** — As a visitor, open Arman's public profile, choose a service/date/time, log in with a new phone, verify `123456`, create a profile, and confirm the booking.
2. **1:30–3:00** — Use the dev switcher for Arman/BARBER. Create a manual guest appointment, mark arrival, and complete it.
3. **3:00–4:30** — As نگار, cancel `apt-upcoming-booked` early; reset, advance the clock 23h30m, and show the late classification.
4. **4:30–6:00** — As بردیا, update the delay on `apt-booked-delay-remedy`; as نیلوفر, show the remedy reschedule or `BARBER_DELAY` cancellation.
5. **6:00–7:00** — After the no-show deadline, mark `apt-no-show-accepted-booked`; as مریم, dispute the report once.
6. **7:00–7:45** — As نگار, confirm the guest claim and show the preserved manual-guest origin.
7. **7:45–9:30** — Apply as a customer, approve as admin, sign in again with OTP, reauthenticate, and show the new barber dashboard, empty-service guidance, and public discovery card.
8. **9:30–10:00** — Show the historical confirmation wrong/correct/expired states and the distinct reauthentication-required guard.

Reset demo data between independent scenarios.

## Quality evidence

- `docs/SPEC_COVERAGE.md` — section/route coverage and e2e evidence.
- `docs/LIGHTHOUSE.md` and `docs/reference/lighthouse/` — mobile scores and raw reports.
- `docs/reference/screenshots/` — 20 compressed WebP screenshots at 360px and 1280px.
- `docs/PROGRESS.md` — phase history, validation, and deferred boundaries.
