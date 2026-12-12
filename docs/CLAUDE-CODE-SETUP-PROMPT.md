# Prompt for Claude Code: put NES online with me

Open Claude Code on your computer (Opus, high effort), in an empty folder or the `nes-web` folder, and paste everything below the line.

---

You are helping me (Asier, founder, not a programmer) put the NES web app online for the January 7 launch. Talk to me in plain English, one step at a time, and wait for me when a step needs me to click something or give you a value. The repo is the private GitHub repo `nes-web` (branch `feat/mvp-launch-path` until it is merged, then `main`). Follow `CLAUDE.md` in the repo and `docs/SETUP.md`, which is the checklist we are executing.

Hard rules:
- Never print, repeat or commit a secret (service_role key, Stripe signing secret, Resend API key, database password). Ask me to paste secrets straight into `.env.local` or into Vercel, not into the chat.
- Never run `supabase db reset`, `DROP`, `TRUNCATE` or any destructive command against a remote project. The only remote schema change allowed is `npx supabase db push` to the NEW production project, after I confirm its project ref.
- Never touch the Supabase project called "No Emprendas Solo": it holds real pilot data. If a project ref you are about to use belongs to it, stop.
- Don't create paid plans or buy anything; tell me when a step costs money and let me do it.
- "Done" means checked: run the checks and show me which ones passed.

Steps:
1. Check my machine: Node 20+, Git, Docker Desktop (only for the local run). Clone the repo if needed, `npm ci`.
2. Local run first: `npx supabase start`, write `.env.local` from `.env.example` with the local values that `npx supabase status` prints (set `STRIPE_WEBHOOK_SECRET=whsec_local`, `STRIPE_PAYMENT_LINK_URL=https://buy.stripe.com/test_local`, `PRICE_EUR=1`), then `npm run verify`. Then `npm run build && npm run start` and run the full flow test in a second terminal: `E2E_FLOW=1 E2E_BASE_URL=http://localhost:3000 npx playwright test --grep @flow --project=desktop` (load `.env.local` into that shell first). Show me the result.
3. Walk me through `docs/SETUP.md` sections 1 to 6 in order. For Supabase use the CLI (`npx supabase login`, `link`, `db push`), then run `npx supabase db advisors --remote` and tell me about any WARN or ERROR. For Vercel, either guide me in the dashboard or use the `vercel` CLI (`vercel link`, `vercel env add … production`) if I have it.
4. After the first production deploy, run the read-only smoke tests against the live URL: `E2E_BASE_URL=https://OUR-URL npm run e2e:smoke`, and do the manual checklist of `docs/SETUP.md` section 6 with me (two real emails, a test-mode payment, a refund).
5. At the end, give me a short list: what is live, what is still in test mode, and anything that will cost money and when.
