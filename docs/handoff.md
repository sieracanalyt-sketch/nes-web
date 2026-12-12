# Handoff (2026-12-12)
- Goal: NES web for the Jan 7 2027 launch, cohort 1 starts Jan 11.
- Done: schema + RLS (tested locally), all 11 core rules, landing/apply, onboarding, Mi semana, Núcleo, check-out, program, admin.
- Next: create Supabase prod + staging, Resend SMTP, Vercel project, test with 2 real accounts; Stripe Payment Link on the landing.
- Risks: magic-link emails need custom SMTP; comeback rule lives in SQL and TS (keep in sync); no push notifications (reminders by WhatsApp).
