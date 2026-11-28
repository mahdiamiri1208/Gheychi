# Phase 1 Progress

## Completed

- Bootstrapped Next.js 16 App Router with strict TypeScript, Tailwind CSS 4, ESLint, Prettier, Vitest, React Testing Library, Zustand persistence, Radix primitives, Sonner, Lucide, and self-hosted Vazirmatn.
- Preserved the supplied master prompt and functional specification verbatim.
- Added the premium indigo/RTL design system, logical-property lint gate, brand logo, generated app icons, and Open Graph image.
- Implemented the UI primitive library and the lightweight shared components required by SPEC §45.
- Implemented Persian digit/price/phone formatting, Jalali dates with Saturday-first weeks, and 30-minute time-grid helpers.
- Implemented all Phase 1 pure domain policies with injected clocks and typed `Result` returns.
- Added deterministic, interconnected mock data with 3 barbers, 6 customer profiles, 1 admin, 12 services, all appointment statuses, claims, ratings, no-show states, applications, blocked times, and historical confirmations.
- Added server-safe public seed reads, persistence-neutral repositories, application services, a versioned client store, simulated session/clock, reset support, and dev tools.
- Added public/auth/customer/barber/admin layouts, client route guards, return-to preservation, booking-intent storage, workspace switching, and all 32 routes from the SPEC route map.
- Added Persian SEO metadata, canonical URLs, Open Graph/Twitter metadata, JSON-LD, sitemap, robots rules, and noindex handling.
- Added styled `/403`, `/404`, loading, error, and not-found views.
- Added the dev-only `/dev/design-system` showcase.

## Phase 1 fix pass

### Changed files

- Canonical weekday/model/config: `src/domain/weekday.ts` (new), `src/domain/types.ts`, `src/config/app.ts`, `src/utils/jalali.ts`.
- Calendar/localization: `src/components/ui/calendar/CalendarGrid.tsx`, `src/messages/fa.ts`.
- Seed and persistence: `src/mocks/seed.ts`, `src/store/database.ts`.
- Repositories: `src/repositories/schedule-access.ts`, `src/repositories/mock.ts`.
- Services/policies: `src/services/repository-bundle.ts`, `src/services/barber-application.service.ts`, `src/services/schedule.service.ts`, `src/domain/policies/availability.ts`, `src/domain/policies/schedulePolicy.ts`, `src/domain/policies/shared.ts`.
- Tests/fixtures: `src/domain/policies/test-fixtures.ts`, `src/utils/time-grid.test.ts`, `src/mocks/seed.test.ts`, `src/repositories/mock.test.ts`, `src/services/orchestration.test.ts`, `src/domain/policies/schedule-blocked-service-application.test.ts`, `src/domain/policies/availability-lifecycle.test.ts`, `src/components/brand/Logo.test.tsx` (new).
- Production check/tooling: `scripts/check-production-dev-tools.mjs` (new), `package.json`.
- Documentation: `docs/PROGRESS.md`, `docs/ASSUMPTIONS.md`.

### New tests

- Canonical Saturday/Sunday/Friday Jalali weekday mapping and labels.
- Specific Jalali dates resolving to the correct barber schedule entries, including Friday and Saturday.
- Complete-week validation, shuffled-week normalization, invalid weekdays, duplicate/missing days, and mixed barber ownership.
- Friday-closed availability and rejection of another barber's schedule.
- Barber approval seeding every day except Friday while leaving existing barber schedules unchanged.
- Schedule ownership surviving barber array reordering and write operations.
- All four `Logo` variants retaining a dark indigo plate.
- Built production HTML contains neither the dev tools panel nor an accessible dev design-system page.

### Cleanup confirmed

- `src/domain/types.ts` has valid value/type enum patterns and no namespace-style workaround.
- No `docs/*.md` file contains a machine-specific filesystem path or URI-based local file link.
- Every rendered `Logo` variant owns a dark indigo plate, including workspace headers/sidebars on light surfaces.
- Persisted demo data moved to version `2`; legacy positional schedules reset to the owned model.

## Validation

- `npm run typecheck` — passed.
- `npm run lint` — passed, including the physical-property grep gate.
- `npm test` — passed: 11 test files, 112 tests.
- `npm run build` — passed.
- Local route smoke test — all 31 Phase 1 product routes returned HTTP 200; `/404` intentionally returns HTTP 404.
- Browser checks — unauthenticated redirect with `returnTo`, customer access to barber route denied, customer/barber/admin personas, dual-role workspace switching, public SEO/JSON-LD, private phone exclusion, clean console, and 390px/1024px responsive layouts.
- Production checks — `/dev/design-system` renders the styled not-found state, dev tools are absent, metadata remains noindex, and the console is clean. `npm run check:production` also verifies the built HTML.
- Validation screenshots are stored under `docs/reference/`.

## Deferred

- Product feature screens and interactions intentionally remain placeholders until Phases 2–5.
- Real backend/API integration, SMS delivery, payments, and other excluded/future features are not implemented.
- Playwright end-to-end automation is deferred to Phase 6; Phase 1 used unit tests plus manual browser validation.

## How to demo

1. Run `npm install` and `npm run dev`.
2. Open `/dev/design-system` to inspect tokens, primitives, badges, states, dialogs, calendars, and responsive navigation.
3. Open the «ابزارهای نمونه» panel to switch customer, barber, admin, or dual-role accounts.
4. Use «رفتن به زمان نمونه» for deterministic appointment scenarios, then open the scenario links.
5. Visit `/customer/dashboard`, `/barber/dashboard`, and `/admin/dashboard`; try a role mismatch to see the styled access-denied state.
6. Use «بازنشانی داده‌های نمونه» to restore the seed data.

## Assets

- Found and preserved: supplied rose-gold «Gheychi» logo at `public/brand/logo.png`.
- Not supplied: separate mobile UI mockup. The written layout guidance in Master §4 was used instead.
- Generated: scissors SVG favicon/source mark, 192px and 512px PNG app icons, and a 1200×630 Open Graph image.

## Known issues

- No blocking issues. The default canonical origin is `http://localhost:3000`; set `NEXT_PUBLIC_SITE_URL` before deployment.
- Demo data is fixed around 2026-11-28. Use the demo-clock jump for stable scenario timing.
