# NES web

The app for NES Núcleos: Monday goal, check-outs with proof, pairs, Núcleo goal, wildcards and streak, Sunday close, the 8-week call program and Asier's Monday review.

## Set it up (about 20 minutes, once)

1. **Supabase**: create a project (region EU, Frankfurt). In *SQL Editor*, paste and run `supabase/migrations/20261212000000_nes_core.sql`.
   (With the Supabase CLI instead: `supabase link` then `supabase db push`.)
2. **Auth**: Supabase → Authentication → URL Configuration: Site URL = your domain; Redirect URLs = `http://localhost:3000/**`, `https://*.vercel.app/**`, `https://YOUR-DOMAIN/**`.
3. **Emails**: Supabase's built-in email sends only 2 per hour. Before inviting members, set Resend as custom SMTP (Authentication → Emails → SMTP Settings).
4. **Vercel**: import this GitHub repo. Add env vars from `.env.example` (Production and Preview get different Supabase projects).
5. **You as admin**: sign in once on the site, then in Supabase → Table Editor → `members`, set your `role` to `admin`.

## Run a cohort

1. Create the cohort (`cohorts`, `starts_on` must be a Monday) and the Núcleos (`nucleos`: fixed call day/time from the slot votes on `/admin`, Meet link, week-6 call recommended on `/admin`).
2. Members sign up, do `/onboarding`, and you set their `nucleo_id`.
3. Create the pairs in `pairs` (`member_ids` = 2 ids, or 3 for a trio). In week 5, set `to_week = 4` on the old pairs and insert the new ones with `from_week = 5`.
4. Every Monday open `/admin`: risks (2 missed weeks, low energy, Núcleo under 60%) with what to do.

Weekly WhatsApp analysis stays outside the app: export each group's chat and run `python3 -I tools/whatsapp_metrics.py chat.txt`.

## For developers
See `CLAUDE.md`. `npm run verify` before every push.
