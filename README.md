# Lawn & Landscape Calculator Platform — Next.js 16 (App Router, TypeScript, Tailwind CSS v4)

A production-ready **calculator platform** for the Lawn & Landscape Toolbox: 13
calculators (12 new + the preserved Sod Calculator), a directory, five category
pages, a combined project shopping list, full SEO infrastructure, and
AdSense-ready ad slots — all server-rendered, unit-tested, and built on one
shared engine architecture.

## Quick start

```bash
cp .env.example .env.local   # then fill in your real values
npm install
npm run db:setup   # create tables and seed books + the first admin
npm run dev        # http://localhost:3000 → guide book storefront
npm test           # unit tests: sod engine + all 12 new engines + conversions + validation
npm run build      # production build (Turbopack) — also type-checks
npm run start      # serve the production build
```

## Routes

| Route | Purpose |
| --- | --- |
| `/calculators` | **All Calculators** — clean one-page list of all 13 tools + project chains |
| `/calculators/lawn-and-grass` | Category: sod, grass seed, fertilizer |
| `/calculators/garden-and-soil` | Category: mulch, topsoil, compost, raised bed soil |
| `/calculators/hardscaping` | Category: gravel, pavers |
| `/calculators/construction` | Category: concrete, fence, deck boards |
| `/calculators/irrigation` | Category: irrigation |
| `/calculators/{tool}-calculator` × 12 | Calculator landing pages (SEO content + widget) |
| `/calculators/project-summary` | Combined, printable shopping list (`noindex`) |
| `/`, `/pricing` | **Public storefront** — published books from Postgres with Buy buttons that open each book's Gumroad link |
| `/admin/books` | Admin catalog manager — edit book details and Gumroad links |
| `/toolbox/lawn-landscape/sod-calculator` | **Preserved original** — untouched design, related links repointed to the new tools |
| `/sitemap.xml`, `/robots.txt` | Generated (`app/sitemap.ts`, `app/robots.ts`) — includes `/pricing` |

The 12 calculators: **gravel, mulch, topsoil, raised-bed-soil, grass-seed,
concrete, paver, compost, fence, deck-board, fertilizer, irrigation**.

## Guide books & pricing

Published books come from the `books` table, editable at `/admin/books`. Each
book stores its own Gumroad product URL, used by the public Buy button. The
Settings page stores one optional fallback URL in `site_settings` for books
without their own link. No PDF or EPUB files are stored or served by this
site — Gumroad hosts the files and handles checkout. `lib/books.ts` provides
the initial seed catalog.

## Architecture

```
lib/
  calculator-types.ts     # Field/CalcOutput/CalcEngine contracts
  conversions.ts          # Exact US ↔ metric factors (ft, in, lb, yd³, gal…)
  validation.ts           # parseNumber + default validation messages
  format.ts               # fmtNum/fmtUSD/ceilQty (epsilon-safe purchase rounding)
  project-list.ts         # localStorage-backed combined shopping list
  ads.ts                  # AdSense config via env vars (nothing renders until set)
  sod.ts                  # Preserved sod engine (original page)
  calculators/*.ts        # 12 engines: fields config + pure compute + exampleSteps
  calculators/registry.ts # Plain-data registry (routes, categories, tags)
components/calculators/
  calculator-widget.tsx        # Generic client widget: any engine → form + results
  calculator-page-template.tsx # Server page shell: hero, inputs, formulas, example,
                               #   buying advice, mistakes/limitations, FAQ, related,
                               #   author, sources, ads, JSON-LD
  calculator-card.tsx / category-page.tsx / ad-slot.tsx
  clients/*.tsx                # 12 tiny wrappers (one engine each — code-split)
  project-summary-view.tsx / project-list-link.tsx
```

Key properties:

- **Server Components by default.** Only the widget, its 12 wrappers, and the
  project-list islands are client components. All article content is SSR.
- **One engine per calculator**, pure and framework-free — every formula is
  unit-tested (`scripts/calculators.test.ts` covers defaults, zero/negative,
  decimals, large values, both unit systems, waste, rounding, costs, and the
  summary payload; `scripts/sod.test.ts` keeps the original regression green).
- **Purchase quantities round up** with an epsilon guard (`ceilQty`), so
  floating-point noise can never produce 3.0000000001 → 4 bags.
- **Uncertain industry values are editable inputs**, never hardcoded silently:
  densities (gravel/soil/compost), concrete bag yield, seeding rate,
  fertilizer N rate, pallet coverage, prices. Assumption sources are explained
  on-page in "Limitations & assumptions" and "Sources & references".
- **Worked examples are generated from the engines** (`exampleSteps()`), so the
  tables on each page can never drift from the code.

## Shared UX (every calculator)

US/metric toggle · shape selectors (rect/circle/custom) · editable prices,
densities, yields · example defaults · Calculate/Reset · inline validation with
focus + `aria-invalid` · prominent headline result · stat cards · shopping-list
breakdown · cost block · caveat notes · **Print results** (print CSS hides
nav/forms/ads) · **Copy summary** · **Add to project list** → combined printable
list at `/calculators/project-summary` (localStorage, no accounts).

## SEO (per page)

Unique title + meta description · one H1 · intent-focused intro · H2/H3
structure · canonical (via `metadataBase` in `lib/site.ts`) · Open Graph +
Twitter · visible breadcrumb + BreadcrumbList JSON-LD · WebApplication JSON-LD
· FAQPage JSON-LD mirroring the visible FAQs exactly · internal links
(project-path chains + related cards + directory) · `sitemap.xml` listing all
19 routes · `robots.txt` · descriptive alt/aria text throughout.

## AdSense readiness

`lib/ads.ts` + `components/calculators/ad-slot.tsx`. Four configurable slots
(`afterIntro`, `belowResults`, `midArticle`, `endOfGuide`) render as clearly
labeled, honest placeholders until configured:

```
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-…
NEXT_PUBLIC_AD_SLOT_AFTER_INTRO=1234567890
NEXT_PUBLIC_AD_SLOT_BELOW_RESULTS=…
NEXT_PUBLIC_AD_SLOT_MID_ARTICLE=…
NEXT_PUBLIC_AD_SLOT_END_OF_GUIDE=…
```

Slots are never inside forms or adjacent to Calculate/Reset. No fake ads, no
approval claims.

## Before deploying

1. **Set environment variables** — copy `.env.example` values into your host's
   environment: `DATABASE_URL`, `DATABASE_SSL`, `NEXT_PUBLIC_SITE_URL`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a random `ADMIN_SESSION_SECRET` of at
   least 16 characters. The placeholder `example.com` site URL keeps robots.txt
   and the sitemap blocked until you set the real domain.
2. **Run migrations** — `npm run db:setup` on the production database before
   serving traffic. It creates the tables, seeds the catalog, and creates the
   first admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
3. **Sign in** — `/admin/login` uses the seeded admin credentials. Admin pages
   and server actions require the session cookie; there is no environment-only
   admin bypass.
4. **Gumroad product links** — set a product URL on each book at `/admin/books`,
   or save a fallback on `/admin/settings`. Public Buy buttons open these links.
5. **Author byline** — the template uses a generic "Editorial Team" byline;
   swap in real authors and review dates.
6. **AdSense env vars** — see below; obtain approval before enabling units.
7. Optional: add OG images, cover images for the books, and analytics.

## Known limitations (intentional)

- Rectangular/single-level assumption in deck & fence engines; multi-shape
  projects = run per section.
- No lint config installed (Next 16 removed built-in lint); `next build` runs
  the full TypeScript check instead.
- Localized currencies are USD everywhere; metric countries still see $.
- Content cites university-extension sources where they genuinely apply;
  construction pages document engineering assumptions instead of weak citations.
