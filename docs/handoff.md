# Handoff (2026-12-12, branch feat/mvp-launch-path)
- Goal: NES web for the Jan 7 2027 launch (payments open), cohort 1 starts Jan 11.
- Done: full way in (apply → email link on any device → 48 h ticket → accept → Stripe Payment Link + signed webhook → onboarding with WhatsApp → placement), back office (signup board, cohorts/Núcleos/pairs, Monday review), legal pages, Monday-goal lock in the DB. Verified: 99 unit, 32 smoke, RLS harness, local advisors clean, full @flow test on a local Supabase.
- Next (Asier): docs/SETUP.md — Supabase prod (free plan already has 2 active projects), email templates + Resend SMTP, Stripe in the account holder's name (test then live), Vercel Pro before the first charge, make himself admin.
- Risks: Resend free = 100 emails/day; free Supabase pauses after 7 idle days; product name not decided (src/shared/brand.ts + 2 email templates); refunds are manual in Stripe.
