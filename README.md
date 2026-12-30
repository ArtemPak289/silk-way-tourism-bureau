# Silk Way Tourism Bureau

A pure frontend web application built with **Vanilla TypeScript**, **SCSS**, and **Vite** — no UI frameworks, no backend required. Users can explore curated Silk Road excursions and cultural events, browse a chronological schedule, filter and paginate the catalog, reserve or cancel seats with live availability tracking, manage bookings in a monthly calendar, view a responsive 300 × 300 px photo gallery, and locate bureau offices on an embedded OpenStreetMap map.

## Features

- **Framework-free SPA architecture** — hash-based client routing (`#about`, `#tours`, `#schedule`, `#calendar`, `#gallery`, `#contacts`) with query parameters and dynamic breadcrumbs.
- **Featured destinations hero slider** — a full-width home carousel with keyboard controls and pagination. It pauses on hover or focus and disables autoplay for reduced motion.
- **Excursions & events catalog** — real-time search, multi-criteria filtering (category, format, seat availability, max price), sorting (date, price, free seats, rating, title), and client-side pagination (up to 10 items per page).
- **Live seat tracking & booking** — interactive registration modal with validation, instant seat availability updates, booking cancellation, and `localStorage` persistence.
- **Timetable schedule view** — chronological departure list grouped by date with quick itinerary inspection and booking actions.
- **Personal monthly calendar** — Monday-first interactive grid highlighting registered tours, selected-date agenda, and cancellation controls.
- **300 × 300 px photo gallery** — uniform thumbnails with switchable `object-fit` modes (`cover`, `contain`, `fill`, `scale-down`), crop anchor selector, category/search filtering, and accessible keyboard lightbox.
- **Contacts & office map** — switchable bureau locations with embedded OpenStreetMap iframes and a validated inquiry form.
- **Centralized error handling & accessibility** — typed API client with timeout and retry support, dismissible/retryable error banners, toast notifications, semantic landmarks, and keyboard-accessible modals.

### Demo data

Departures and example reservations come from the local JSON fixtures. New registrations are saved in this browser and do not reach a tour operator. When browser storage is blocked, reservations last for the current session. The store ignores invalid records, duplicate booking IDs and reservations exceeding capacity.

## Tech Stack

- **Language:** TypeScript (strict mode)
- **Bundler & Dev Server:** Vite
- **Styling:** Modular SCSS (variables, mixins, extends, responsive breakpoints, BEM naming)
- **Data:** Static JSON mock datasets served from `public/data/` + `localStorage` persistence
- **Testing:** Vitest + jsdom (`@vitest/coverage-v8`)
- **Linting:** ESLint (`typescript-eslint`) + Stylelint (`stylelint-config-standard-scss`)
- **CI:** GitHub Actions workflow checking typecheck, lint, tests, and production build

> Zero runtime dependencies — built purely on browser APIs.

## Project Structure

```text
tourism_site/
├── .github/workflows/ci.yml   # CI checks (typecheck, lint, test, build)
├── public/
│   ├── assets/images/         # Optimized destination photography
│   └── data/                  # Static JSON datasets (bureau, tours, gallery)
├── src/
│   ├── components/            # Modal, slider, navigation, pagination, tour modals
│   ├── services/              # API client, error handler, router, reactive store
│   ├── styles/                # Modular SCSS partials + desktop/mobile entries
│   ├── types/                 # Shared TypeScript interfaces and union types
│   ├── utils/                 # Pure helpers for tours, calendar, and DOM formatting
│   ├── views/                 # Six client-routed page views
│   ├── app.ts                 # App orchestration factory (createApp)
│   └── main.ts                # Entry point importing styles and mounting the app
├── tests/                     # Unit and integration tests (Vitest + jsdom)
├── index.html                 # HTML shell loaded by Vite
├── tsconfig.json              # Strict TypeScript configuration
├── vite.config.ts             # Vite build config (relative base for static hosting)
├── vitest.config.ts           # Vitest + coverage configuration
├── eslint.config.js           # ESLint flat config for TypeScript
└── .stylelintrc.json          # Stylelint SCSS rules
```

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node.js 25)
- npm 10+

### Installation & Local Development

```bash
npm install
npm run dev
```

Vite starts a local dev server at `http://localhost:5173` with hot reload.

### Production Build

```bash
npm run build
npm run preview
```

The static bundle is generated in `dist/` with relative asset paths (`base: './'`), so it can be deployed directly to GitHub Pages, Netlify, Vercel, or any static web host.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint` | Run ESLint and Stylelint across TypeScript and SCSS |
| `npm run lint:ts` | Lint TypeScript source, tests, and config files |
| `npm run lint:css` | Lint SCSS stylesheets |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:coverage` | Run tests with V8 coverage reporting |
| `npm run check` | Run typecheck, lint, tests, and build in sequence |

## Notes

- Originally built as a frontend course project and refactored into a standalone strict TypeScript + Vite portfolio application.
- All data is mocked locally via JSON files in `public/data/`, and user reservations/gallery preferences persist in browser `localStorage`.
- Contact inquiry submission is simulated client-side with validation and toast feedback (no backend mail service).
# silk-way-tourism-bureau
