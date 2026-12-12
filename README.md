# NES web

The app for NES Núcleos, from the first visit to week 8:

- **Way in**: landing + application (18+ for cohort 1, minors go to the waitlist) → email link → 48 h entry ticket → Asier accepts → payment (Stripe Payment Link, card + Bizum) → onboarding (WhatsApp, call slots, 4 questions) → placed in a Núcleo.
- **During the cohort**: Monday goal, check-outs with proof, pairs and reactions, comeback ×2, Núcleo goal, wildcards and streak, Sunday close, the 8-week call program, WhatsApp + Meet links.
- **Back office** (`/admin`): signup board (review, accept, mark paid by hand, place), cohorts/Núcleos/pairs, Monday risk review.

Chat stays in WhatsApp and calls in Google Meet; the app holds the numbers.

## Put it online
Follow [`docs/SETUP.md`](docs/SETUP.md) (about 2 hours), or paste [`docs/CLAUDE-CODE-SETUP-PROMPT.md`](docs/CLAUDE-CODE-SETUP-PROMPT.md) into Claude Code and it walks you through.

## Run it on your computer
Needs Node 20+ and Docker Desktop.

```bash
npm ci
npx supabase start            # local Supabase: database, auth, email inbox at http://127.0.0.1:54324
cp .env.example .env.local    # fill with the values `npx supabase status` prints
npm run dev                   # http://localhost:3000
```

Sign-in emails land in the local inbox (Mailpit). To fake a payment locally:
`node scripts/simulate-payment.mjs you@example.com`.

## Checks
- `npm run verify`: types, lint, unit tests, build, smoke tests.
- `supabase/tests/run-local.sh`: migration + row-level security checks on a throwaway Postgres.
- Full flow on the local stack (app running on :3000): `E2E_FLOW=1 E2E_BASE_URL=http://localhost:3000 npx playwright test --grep @flow --project=desktop`.

Weekly WhatsApp analysis stays outside the app: export each group's chat and run `python3 -I tools/whatsapp_metrics.py chat.txt`.

Developers and agents: read `CLAUDE.md` first.
