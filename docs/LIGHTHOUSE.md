# Lighthouse Mobile Audit

Run date: 2026-11-29. Command: `npm run lighthouse`. The script performs a normal production build, starts an isolated server on port 3101 with dev tools disabled, and audits the three public routes in mobile mode.

| Route | Performance | Accessibility | Best Practices | SEO |
|---|---:|---:|---:|---:|
| `/` | 100 | 100 | 100 | 100 |
| `/barbers` | 99 | 100 | 100 | 100 |
| `/barbers/barber-arman` | 91 | 100 | 100 | 100 |

All categories meet the Phase 6B target of **90 or higher**. No target is unmet.

## Fixes made during the audit

- Added the Next.js app icon so `/favicon.ico` no longer returns 404 and console errors do not reduce Best Practices.
- Added explicit logo `sizes` and high fetch priority to reduce responsive image selection and LCP discovery cost.
- Corrected discovery-card heading order by using barber names as `h2` headings under the page `h1`.
- Increased public header/footer touch targets to 48px for Lighthouse's mobile target-size audit.
- Kept Persian/RTL content, semantic labels, and the 6A WCAG AA token adjustments intact.

Raw Lighthouse JSON reports are stored in `docs/reference/lighthouse/`.
