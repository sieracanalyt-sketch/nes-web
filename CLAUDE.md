# NES web

Next.js 16 (App Router, Cache Components, Partial Prefetching) + Supabase + Tailwind 4, deployed on Vercel.
Owner: Asier (founder, not a programmer). Use the solid-build skill for code work.
Read `node_modules/next/dist/docs/` before using a Next API you are unsure of (see AGENTS.md).

## Scripts
- `npm run typecheck` · `npm run lint` · `npm run test` (vitest, domain rules)
- `npm run build` · `npm run e2e:smoke` (set `PW_CHROME_PATH` if Playwright's Chromium isn't installed)
- `npm run verify` runs all of the above
- `supabase/tests/run-local.sh` runs the migrations + RLS checks on a throwaway Postgres 16 (run as a non-root user)
- Local stack: `npx supabase start`; full flow test `@flow` in `e2e/flow.spec.ts` (local only, see README)

## Map
- `src/app/` routes only: `/` landing+apply, `/login`, `/auth/confirm` (email link), `/inscripcion` (signup steps), `/onboarding`,
  `(member)/semana|nucleo|checkout/new|programa`, `/admin` + `/admin/inscripciones` + `/admin/nucleos`, `/legal/*`, `/api/stripe/webhook`
- `src/features/<slice>/` = `index.ts` (public API) · `domain.ts` (pure rules + zod) · `repo.ts` (Supabase) · `actions.ts` · `ui/`
  - cohort (weeks in Europe/Madrid), goals, checkouts, pairs, scoring, sunday-close, onboarding, calls, members, auth
  - applications (form, 48 h ticket), payments (Stripe link, webhook, signature), signup (step machine), admin (funnel, back office), legal
- `src/shared/` supabase clients, auth guards, ui kit, result type, `brand.ts` (product name: the ONE place to rename)
- `supabase/migrations/` schema + RLS (only way to change the schema) · `supabase/templates/` auth emails (also pasted in the dashboard)

## Dynamics rules (source of truth: features/*/domain.ts, mirrored in SQL triggers)
- Week = Monday 00:00 Madrid. Monday goal needs a number; editable Mondays (all of week 1); the DB trigger `weekly_goals_guard` enforces it.
- Check-out needs proof; minimal never counts; weekly count capped at 3.
- Comeback ×2 is decided by the DB trigger `checkouts_before_insert`; keep it in sync with `scoring/domain.ts`.
- Núcleo target = ceil(2.5 × active not on wildcard). Never sort or rank members by count.
- Max 2 wildcards (DB trigger). Sunday close Sun 18:00 → Mon 12:00.
- Signup: `signup/domain.ts` signupStep and `admin/funnel.ts` funnelStage must agree. Payment beats application status.

## Hard rules
- Never touch production destructively; schema only via migrations.
- RLS on every table; `SUPABASE_SERVICE_ROLE_KEY` only in `src/shared/supabase/admin.ts` (server-only), used only in `admin/repo.ts` (after `requireAdmin()`), the Stripe webhook (`payments/repo.ts`) and the public application insert.
- Every admin action calls `requireAdmin()` itself; the Stripe webhook verifies the signature on the raw body.
- Slices import each other only through `@/features/<slice>` (ESLint enforces it).
- Client components never import a slice index (it may pull `server-only` repos): use relative files or `@/shared`.
- `createClient()` awaits `io()` before Supabase reads the clock: keep it, or Partial Prefetching logs prerender errors.
- No `any`, `@ts-ignore`, `eslint-disable`, skipped tests.
