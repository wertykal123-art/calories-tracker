# Macros — Meal & Nutrition Tracker 💪

A mobile-first **PWA** for planning weekly meals, hitting your calorie & protein
goals, and tracking body metrics over time. Built for muscle gain + staying
healthy. The UX is the priority: a calm dark theme, a calories-remaining ring
that *encourages you to eat enough*, protein as the hero metric, a weekly
roll-up so you can see if you're eating enough across the whole week, and a
protein streak to keep you consistent.

> Next phase (not built yet): training plans & progressive overload.

## Features

- **Weekly meal planner** — 7 days × breakfast/lunch/dinner/snack. Drag a meal
  to another day; copy a day or a whole week to next week.
- **Per-meal nutrition** — kcal, protein, carbs, fat (+ fiber/sugar). Search the
  free **Open Food Facts** database to auto-fill macros, or add custom foods &
  favorites you reuse.
- **Daily targets that roll up weekly** — set a daily kcal/protein target; the
  dashboard shows today's progress *and* the weekly total ("14.2k / 21k kcal —
  6.8k to go over 4 days").
- **Body metrics** — weight, body fat %, height, waist… tracked over time with a
  weight trend chart + 7-day moving average and lean-bulk rate guidance.
- **Installable PWA** — add to home screen, works offline (app shell).
- **Single-user login** — your data stays private.
- **Czech UI** — the whole interface is in Czech (čeština).
- **Czech-store products** — food search is biased to products sold in Czech stores
  (Open Food Facts `countries_tags:"en:czech-republic"`), with global fallback.
- **Barcode scanning** — scan a product's barcode with the camera (ZXing) to pull its
  nutrition from Open Food Facts. Requires HTTPS (Railway provides it; `localhost` is exempt).

## Tech stack

- **Frontend:** Vite + React + TypeScript, TanStack Query, Tailwind CSS,
  Recharts, @dnd-kit, vite-plugin-pwa, React Router.
- **Backend:** Node + Express + TypeScript, Prisma, PostgreSQL, JWT auth
  (httpOnly cookie). Serves the built SPA in production.
- **Monorepo:** npm workspaces — `shared/` (zod schemas + types), `server/`,
  `client/`.

## Local development

**Prereqs:** Node 20+, a PostgreSQL database.

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example server/.env        # edit DATABASE_URL, JWT_SECRET, ADMIN_*

# 3. Set up the database
npm -w server run db:migrate:dev   # create & apply migrations
npm run db:seed                    # seed admin user + sample data

# 4. Run (client on :5173, server on :3000, /api proxied)
npm run dev
```

Then open http://localhost:5173 and log in with the `ADMIN_EMAIL` /
`ADMIN_PASSWORD` you set (the seed prints them).

### Useful scripts

| Command | What |
|---|---|
| `npm run dev` | Run client + server (+ shared watch) |
| `npm run build` | Build shared → client → server for production |
| `npm start` | Start the production server (serves the built SPA) |
| `npm run db:migrate` | Apply migrations (production) |
| `npm run db:seed` | Seed admin user + sample data |
| `npm test` | Server unit tests (nutrition math) |

## Deploying to Railway

1. **Create a project** from this repo and add the **PostgreSQL** plugin
   (provides `DATABASE_URL` automatically).
2. **Set environment variables** on the service:
   - `JWT_SECRET` — a long random string (`openssl rand -base64 48`)
   - `NODE_ENV=production`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` — your login (used by the seed)
   - `OFF_USER_AGENT` — e.g. `Macros/1.0 (you@example.com)`
3. Railway uses `railway.json`:
   - **Build:** `npm run build`
   - **Start:** `npx prisma migrate deploy && node server/dist/index.js`
     (migrations run idempotently on every deploy)
4. After the first deploy, **seed your user once** from the Railway shell:
   ```bash
   npm run db:seed
   ```

The Express server serves the API under `/api` and the built React app for
everything else, so it's a single service. `PORT` is injected by Railway.

## Project layout

```
shared/   zod schemas + shared TS types (nutrition, meals, metrics, targets)
server/   Express API, Prisma schema/seed, auth, Open Food Facts proxy
client/   React PWA (pages, hooks, components, charts)
```
