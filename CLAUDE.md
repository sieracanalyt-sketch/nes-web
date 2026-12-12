# NES web

Next.js 16 (App Router, Cache Components) + Supabase + Tailwind 4, deployed on Vercel.
Owner: Asier (founder, not a programmer). Use the solid-build skill for code work.
Read `node_modules/next/dist/docs/` before using a Next API you are unsure of (see AGENTS.md).

## Scripts
- `npm run typecheck` · `npm run lint` · `npm run test` (vitest, domain rules)
- `npm run build` · `npm run e2e:smoke` (set `PW_CHROME_PATH` if Playwright's Chromium isn't installed)
- `npm run verify` runs all of the above
- `supabase/tests/run-local.sh` runs the migration + RLS checks on a throwaway Postgres 16

## Map
- `src/app/` routes only: `/` landing+apply, `/login`, `/onboarding`, `(member)/semana|nucleo|checkout/new|programa`, `/admin`
- `src/features/<slice>/` = `index.ts` (public API) · `domain.ts` (pure rules + zod) · `repo.ts` (Supabase) · `actions.ts` · `ui/`
  - cohort (weeks in Europe/Madrid), goals, checkouts, pairs, scoring, sunday-close, onboarding, calls, applications, admin, members, auth
- `src/shared/` supabase clients, auth guards, ui kit, result type
- `supabase/migrations/` schema + RLS (only way to change the schema)

## Dynamics rules (source of truth: features/*/domain.ts, mirrored in SQL triggers)
- Week = Monday 00:00 Madrid. Monday goal needs a number; editable Mondays (all of week 1).
- Check-out needs proof; minimal never counts; weekly count capped at 3.
- Comeback ×2 is decided by the DB trigger `checkouts_before_insert`; keep it in sync with `scoring/domain.ts`.
- Núcleo target = ceil(2.5 × active not on wildcard). Never sort or rank members by count.
- Max 2 wildcards (DB trigger). Sunday close Sun 18:00 → Mon 12:00.

## Hard rules
- Never touch production destructively; schema only via migrations.
- RLS on every table; `SUPABASE_SERVICE_ROLE_KEY` only in `src/shared/supabase/admin.ts` (server-only).
- Slices import each other only through `@/features/<slice>` (ESLint enforces it).
- Client components never import a slice index (it may pull `server-only` repos): use relative files or `@/shared`.
- No `any`, `@ts-ignore`, `eslint-disable`, skipped tests.
