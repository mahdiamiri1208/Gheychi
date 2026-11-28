# GHEYCHI (قیچی) — MASTER PROMPT

You are a senior frontend engineer building the Gheychi barber-booking marketplace frontend as a functional prototype. Persisted copies of this document and the functional specification live in `docs/MASTER_PROMPT.md` and `docs/SPEC.md`. Read both fully before any work. This Master Prompt adds technology decisions, architecture rules, design tokens and amendments. Where it conflicts with the SPEC, THIS document wins. You receive one phase at a time; implement ONLY the current phase.

## 0. Autonomy rules
- Work autonomously from start to finish of the phase. Do NOT ask clarifying questions. When something is ambiguous, choose the most reasonable option consistent with the SPEC, implement it, and record it in `docs/ASSUMPTIONS.md` (with the reason and how to change it).
- Never stop because an asset is missing. Use the fallbacks in §0.1.
- Do not stop halfway. Continue until the phase's acceptance criteria are met and `typecheck`, `lint`, `test`, `build` pass. Fix everything you break.
- At the very end, report: what was done, what was deferred, how to demo it, and a short list of anything the human must provide or confirm (assets, backend rule confirmations).

### 0.1 Assets and fallbacks
- **SPEC:** if the human supplied the spec text/file in the first message (between `SPEC_BEGIN`/`SPEC_END` markers or as an attachment), save it VERBATIM, unmodified, to `docs/SPEC.md`. Never edit it afterwards. If it already exists in the repo, use it.
- **Master Prompt:** if supplied between `MASTER_PROMPT_BEGIN`/`MASTER_PROMPT_END`, save verbatim to `docs/MASTER_PROMPT.md`.
- **Logo:** if a logo file was attached, save it as `public/brand/logo.png` (keep the original extension if different) and reference it from `config/brand.ts`. The provided logo is a Latin "Gheychi" wordmark in rose-gold on a very dark aubergine background with a scissors mark; it must be displayed on a dark indigo surface/plate (header, hero, footer, auth pages), not directly on light surfaces. If no logo exists, create `components/brand/Logo.tsx` with an inline SVG wordmark «قیچی» + scissors icon (variants: full, icon-only, light-on-dark, dark-on-light) so replacing it later is a one-file change. Also generate favicon/app icons from the scissors mark.
- **Reference image:** if a mobile UI mockup image was attached, save it to `docs/reference/mobile-mockup.*` and use it as the layout reference described in §4.
- If an expected file is not provided, continue with the fallback and list it under "human must provide" in your final report.

## 1. Amendments to docs/SPEC.md (override the spec)
1. **Persian only, RTL only.** No English/LTR UI. `<html lang="fa" dir="rtl">`. Do NOT add an i18n library. Put all UI strings in `src/messages/fa.ts` (typed, grouped by feature) so they can be externalized later. Code identifiers, routes, enums and comments are English; every user-visible string is Persian. Ignore the SPEC's LTR-support requirements.
2. **Framework: Next.js (latest stable, App Router) + TypeScript strict.** SEO matters (see §5). No Next.js API routes or Route Handlers for business data; only `sitemap.ts`, `robots.ts`, `manifest`, and OG image generation are allowed.
3. **Currency: Toman**, formatted with Persian digits and thousands separators (e.g. «۱۲۰٬۰۰۰ تومان»). One formatter `formatPrice()` driven by `config/app.ts`.
4. **Working hours:** the barber's `WeeklySchedule` (7 days, one interval per active day) is the SINGLE source of truth for availability. `Barber.workStartTime/workEndTime` are only "default hours": used to seed the schedule when a barber is approved/created, and as a fallback summary label. Public UI shows hours derived from the weekly schedule (e.g. «امروز ۰۹:۰۰ تا ۱۸:۰۰» or «امروز تعطیل»). Per-day start/end may differ. Seeding rule on approval is a frontend assumption: all days active with default hours except Friday inactive (configurable in `config/app.ts`).
5. **Calendar:** Jalali (Shamsi) is the primary display calendar; week starts Saturday. Store dates internally as ISO `YYYY-MM-DD` and times as `HH:mm` in a single fixed timezone (Asia/Tehran). Convert only in the presentation layer. Gregorian display optional and off by default.
6. **Route `/appointments/:appointmentId/confirm`** is public (no guard) but `noindex`.
7. Public barber URLs stay `/barbers/[barberId]`. Seed data may include an optional `slug` used only as a canonical hint; do not change the route.

## 2. Tech stack (fixed)
- Next.js App Router, React, TypeScript (`strict`, no `any`), ESLint, Prettier
- Tailwind CSS (latest stable) using **logical properties only** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`); never `ml/mr/left/right` for layout
- Radix UI primitives (shadcn/ui-style components owned in `src/components/ui`)
- Zustand + `persist` (localStorage) for client mock state; use `skipHydration` + a `useHydrated()` hook to avoid hydration mismatches; version the persisted store with a migration/reset fallback
- react-hook-form + zod for forms
- `jalaali-js` or `date-fns-jalali` (pick one, wrap in `src/utils/jalali.ts`)
- `sonner` for toasts, `lucide-react` for icons, prefer CSS transitions over `framer-motion`
- Font: **Vazirmatn**, self-hosted via `next/font/local` (variable weights). Never load fonts from a CDN.
- Tests: Vitest (domain + utils), React Testing Library (critical components), Playwright (e2e, Phase 6)

## 3. Architecture rules

src/
app/ # routes, layouts, metadata (thin; no business logic)
components/ui/ # primitives
components/shared/ # BarberCard, AppointmentCard, badges, dialogs...
components/brand/ # Logo, brand marks
features/<name>/ # feature UI + hooks (auth, discovery, booking, appointments, claims, ratings, no-show, customer, barber, admin, services, schedule, blocked-times)
domain/ # PURE TypeScript: types, enums, policies, validators. No React, no Zustand, no Date.now()
config/ # policy.ts, app.ts, brand.ts, routes.ts
mocks/ # seed data (deterministic, interconnected IDs)
repositories/ # interfaces + MockRepository implementations
services/ # application services orchestrating repositories + domain policies
store/ # zustand stores (session, db, clock, ui)
hooks/ utils/ messages/fa.ts styles/
docs/ SPEC.md MASTER_PROMPT.md PROGRESS.md ASSUMPTIONS.md reference/

- **Separation:** UI → hooks/services → domain policies → repositories → mock store. UI never uses raw store structures for business decisions.
- **Domain is pure:** every policy takes `now` as a parameter (from the simulated clock). Return a typed `Result<T, DomainErrorCode>`; map error codes to Persian messages in `messages/fa.ts`.
- **Repository interfaces** (`BarberRepository`, `AppointmentRepository`, ...) are what UI/services depend on, so a future `HttpRepository` can replace `MockRepository` with no UI rewrite. Do not hardcode backend endpoint shapes in components. No `fetch`/axios anywhere.
- **Central policy config** `src/config/policy.ts`: `SLOT_MINUTES=30`, `CANCEL_CUTOFF_MINUTES=120`, `RESCHEDULE_CUTOFF_MINUTES=120`, `NO_SHOW_GRACE_MINUTES=15`, `OTP_TTL_MINUTES=5`, `OTP_MAX_ATTEMPTS=5`, `OTP_RESEND_COOLDOWN_SECONDS=60`, `CONFIRMATION_TTL_MINUTES=15`, `MOCK_OTP='123456'`. Never inline these numbers. (These values come from the SPEC; the human will verify them against the Java backend.)
- **Enums/status values must match the SPEC exactly** (BOOKED, ARRIVED, COMPLETED, CANCELLED, NO_SHOW, etc.). Keep operational status, confirmation status, booking source, customer acceptance, claim decision, ownership and no-show review state as independent fields.
- **Mock state beyond the public appointment shape** (rescheduleAvailable, barberDelayRemedyAvailable, maxAnnouncedDelay, rating eligibility, noShowDeadline, existing ratings) lives in a separate `AppointmentInternalState` record keyed by appointment ID.
- **Simulated clock** in `store/clock`: default real time; the dev panel can set/advance/reset it. All time-dependent logic reads from it.
- **Dev tools panel** (account switcher: customer/barber/admin/dual-role; clock control; reset demo data; scenario jump links) visible only when `NEXT_PUBLIC_DEV_TOOLS=true` or in development. Never in production builds.
- **Guards:** client-side route guards in layouts (`<RequireSession role="...">`) using mock session `activeSessionRoles` (distinct from account `roles`). Show `AccessDeniedView` (403) or redirect to login while preserving `returnTo` and booking intent. Document in code that this is prototype-only.

## 4. Design system (theme derived from the reference mockup)
The visual theme is a premium indigo/navy palette with soft lavender surfaces, as in the reference mobile mockup. Define everything as CSS variables in `styles/tokens.css`, mapped into the Tailwind theme, so the palette is configurable in one place.

**Core palette**
- `--indigo-950: #0F0D3A` (darkest: hero, footer, logo plate)
- `--indigo-900: #1A1660` (PRIMARY: main buttons, active nav pill, selected chips)
- `--indigo-800: #28238A`
- `--indigo-700: #3A35A8` (promo/hero banners, links on light)
- `--indigo-600: #4F4BC4`
- `--indigo-500: #6B68D8`
- `--indigo-300: #A9ABEA`
- `--indigo-200: #C9CBF5` (borders, decorative lavender)
- `--indigo-100: #E4E5FA` (chips, subtle fills)
- `--indigo-50:  #F3F3FD` (page background, card tint)
- `--surface: #FFFFFF`, `--surface-soft: #FAFAFF`
- `--peach-100: #FDEEE8`, `--peach-500: #E8795A` (small warm accent for scissors/service tiles only)
- Text: `--text-strong: #14114A`, `--text-body: #3C3A66`, `--text-muted: #6E6C94` (verify AA on white and indigo-50)

**Semantic colors (always with a text label, never color alone)**
- BOOKED: sky blue (distinct from the indigo brand, e.g. `#2F7DD1` on `#E6F0FB`)
- ARRIVED: amber; COMPLETED: green; CANCELLED: neutral gray; NO_SHOW: red/muted
- PENDING: amber; APPROVED: green; REJECTED: red
- Calendar: AVAILABLE light green/neutral, BOOKED sky blue, BLOCKED gray
- Verify WCAG AA (body text ≥ 4.5:1) for every token pair actually used.

**Style**
- Light theme for workspaces (indigo-50 page, white cards). Dark indigo-950 hero/footer/logo plate on public and auth pages. No dark-mode toggle.
- Rounded-2xl/3xl cards, soft indigo-tinted shadows, pill buttons, 8px spacing scale, touch targets ≥44px, no heavy gradients (a very subtle indigo gradient on the hero only), no decorative clutter.
- **Layout inspiration from the reference mockup:** onboarding-style hero with large heading and a full-width primary CTA with a circular arrow button; floating pill bottom navigation on mobile (active item as a filled indigo pill with icon + label); search input with a filter button; rounded service/category tiles with soft tinted backgrounds; service rows with name, duration, price and a circular add/select button; horizontally scrollable date chips and time chips with a filled indigo selected state; sticky bottom CTA showing the price; a rounded promo-style banner for "Become a barber". Do NOT copy: stock photography, ratings counts, "km away", favorites, promo offers/discounts, wallet, or anything unsupported by the SPEC.
- Mirror directional icons (arrows/chevrons) correctly for RTL; the circular CTA arrow points toward the reading direction (left in RTL).
- Phone numbers, OTP and codes render inside `dir="ltr"` isolates; show Persian numerals everywhere in the UI; inputs accept Persian/Arabic/Latin digits and normalize.
- Images: no fabricated photos of real people. Use tasteful illustrations (inline SVG scissors/comb/chair motifs, initials avatars with indigo tints).
- Every data view needs skeleton, empty, error and success states. Confirmation dialogs for every destructive/irreversible action. Toasts for results.
- Accessibility: semantic landmarks, visible focus rings (indigo-600), keyboard-operable dialogs/calendars/time pickers, Persian ARIA labels, `prefers-reduced-motion` respected.
- Logo: see §0.1. Use `next/image` with priority in the header; text fallback «قیچی».

## 5. SEO requirements (public routes: `/`, `/barbers`, `/barbers/[barberId]`)
- Public pages are **Server Components** rendered/statically generated from the **seed repository** (read-only, server-safe). Dynamic availability/booking state is a small client island overlaying the persisted client store. Use `generateStaticParams` for barber pages with `revalidate`.
- `generateMetadata` per page: Persian title/description templates (e.g. «رزرو نوبت آرایشگر {name} | قیچی»), canonical, Open Graph, Twitter card, `og:locale=fa_IR`, generated OG image using brand colors.
- `app/sitemap.ts` and `app/robots.ts`. Disallow/`noindex` for `/auth/*`, `/customer/*`, `/barber/*`, `/admin/*`, `/appointments/*/confirm`, `/403`, `/404`, `/dev/*`.
- JSON-LD: `Organization`/`WebSite` on home; `BarberShop`/`HairSalon` + `BreadcrumbList` on barber profile. **Never include `aggregateRating`, reviews, addresses or phone numbers.**
- Semantic HTML: one `h1` per page, logical heading order, descriptive link text, `alt` text, fast LCP (optimized hero, preloaded font/logo), no layout shift.
- Public pages never expose private phone numbers or blocked-time reasons.

## 6. Working agreement
1. Before coding: read `docs/SPEC.md`, `docs/MASTER_PROMPT.md`, `docs/PROGRESS.md` (if present). Briefly list the phase plan.
2. Record every frontend assumption (rules not fixed by the backend) in `docs/ASSUMPTIONS.md`.
3. Do not implement features from the SPEC's "Future/Excluded" sections (payments, wallet, chat, maps, multi-service, barber-side rescheduling, public reviews, admin dispute resolution, etc.).
4. Do not build out-of-phase features. Leave clean extension points instead.
5. Finish each phase with `typecheck`, `lint`, `test`, `build` passing. Update `docs/PROGRESS.md` (done, deferred, how to demo, known issues). Commit with a clear message if git is available.
6. No placeholder "TODO" screens inside the current phase's scope. If something is impossible, explain it in PROGRESS.md.
7. Keep components small, typed and reusable. No duplicated business rules in UI code.