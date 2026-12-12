# Put NES online (about 2 hours, once)

Do the steps in order. Each one says where to click. Anything marked **secret** goes only into Vercel or `.env.local`, never into a chat, a screenshot or GitHub.

Easiest way: open Claude Code on your computer and paste `docs/CLAUDE-CODE-SETUP-PROMPT.md`. It runs the commands and asks you for each value.

---

## 1. Supabase: the production database (20 min)

The free plan allows **2 active projects** and you already have 2 (*No Emprendas Solo* and *nes-v2-dev*).

1. Do **not** touch *No Emprendas Solo*: it holds the pilot data.
2. Pause *nes-v2-dev* if you don't need it: Supabase → that project → Project Settings → General → **Pause project**. (You can restore it later.)
3. New project: name `nes-prod`, region **EU (Frankfurt)**, strong database password saved in your password manager (**secret**).
4. Free projects **pause after 7 days without visits**. Until launch, open the site at least once a week, or move to Pro ($25/month) when the first cohort pays.

Apply the schema (from the repo folder on your computer):

```bash
npx supabase login
npx supabase link --project-ref YOUR_NEW_PROJECT_REF   # Project Settings → General → Project ID
npx supabase db push                                    # applies supabase/migrations/*, nothing else
```

Never run `supabase db reset` against this project: it deletes everything.

## 2. Supabase: sign-in emails (25 min)

1. **Authentication → URL Configuration**
   - Site URL: `https://YOUR-DOMAIN` (or the `https://….vercel.app` address until you have a domain)
   - Redirect URLs: `https://YOUR-DOMAIN/**` and `http://localhost:3000/**`
2. **Authentication → Emails → Templates**: these make the link work on any phone or laptop and survive mail scanners.
   - *Confirm sign up*: subject `Confirma tu email y entra`, body = contents of `supabase/templates/confirmation.html`
   - *Magic link*: subject `Tu enlace para entrar`, body = contents of `supabase/templates/magic_link.html`
3. **Resend** (custom SMTP, required: Supabase's own sender only reaches your team, 2 emails/hour)
   - Resend → Domains → add and verify your domain (DNS records).
   - Resend → API Keys → create one (**secret**).
   - Supabase → Authentication → Emails → **SMTP Settings**: host `smtp.resend.com`, port `465`, user `resend`, password = the API key, sender `hola@YOUR-DOMAIN`, name `NES`.
   - Supabase → Authentication → **Rate Limits** → raise *emails per hour* to about 100.
   - Resend free plan = **100 emails/day**, 3,000/month. If you expect more than ~80 applications on launch day, take Resend Pro for January.

## 3. Stripe: the payment (30 min, in the account holder's name)

Start in **test mode** (toggle top right), repeat in live mode at the end.

1. Settings → Payment methods → turn on **Cards** and **Bizum**. Stripe asks for the business tax ID (NIF) to be visible on the website: the site footer shows it from `LEGAL_TAX_ID`.
2. Settings → Business → Public details: add `https://YOUR-DOMAIN/legal/condiciones` (terms) and `https://YOUR-DOMAIN/legal/privacidad` (privacy).
3. Product catalog → add product *Cohorte 1 · plaza*, one-off price **€1** (later cohorts: €15, see step 7).
4. Payment Links → New → that product, quantity fixed at 1. After payment → **Don't show confirmation page → redirect** to `https://YOUR-DOMAIN/inscripcion?pago=ok`. Copy the link (`https://buy.stripe.com/…`).
5. Developers → Webhooks → Add endpoint `https://YOUR-DOMAIN/api/stripe/webhook`, events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`.
   Copy the **Signing secret** (`whsec_…`, **secret**).
6. Test with card `4242 4242 4242 4242`, any future date, any CVC. The person's signup page should jump to "Pago recibido".

## 4. Vercel: the website (20 min)

1. Vercel → Add New → Project → import `nes-web` from the GitHub account that holds it.
2. Settings → Environment Variables (Production), names exactly as in `.env.example`:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page → anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | same page → service_role key (**secret**) |
| `NEXT_PUBLIC_SITE_URL` | `https://YOUR-DOMAIN` |
| `STRIPE_PAYMENT_LINK_URL` | the Payment Link. Leave empty to keep payments closed until Jan 7 |
| `PRICE_EUR` | `1` (must match the Payment Link) |
| `STRIPE_WEBHOOK_SECRET` | the `whsec_…` signing secret (**secret**) |
| `LEGAL_OWNER_NAME`, `LEGAL_TAX_ID`, `LEGAL_ADDRESS`, `CONTACT_EMAIL` | account holder's name, NIF, address, contact email |

3. Deploy. After changing any variable, **redeploy** (Deployments → ⋯ → Redeploy): pages read them at build time.
4. Vercel Hobby is non-commercial: switch to **Pro ($20/month) before the first real charge**.
5. Domain: Settings → Domains. When it changes, update the Supabase URLs (step 2), the Stripe redirect and webhook (step 3) and `NEXT_PUBLIC_SITE_URL`.

## 5. Make yourself admin (2 min)

1. Open the site, go to *Entrar*, sign in with your email.
2. Supabase → SQL Editor → run (with your email):

```sql
insert into public.members (id, display_name, role, onboarded_at)
select id, 'Asier', 'admin', now() from auth.users where email = 'YOUR-EMAIL'
on conflict (id) do update set role = 'admin';
```

3. Reload: you now see **Admin** in the top bar.

## 6. Check it before telling anyone (20 min)

- [ ] Apply with your email and a friend's: both get the email and land on "Tu billete de entrada".
- [ ] Upload the ticket, accept it in Admin → Inscripciones, pay in test mode, do the onboarding.
- [ ] Admin → Núcleos: create the cohort (starts on a **Monday**), a Núcleo with Meet + WhatsApp links, place both, create their pair.
- [ ] Both see their Núcleo; one uploads a check-out, the other reacts.
- [ ] Refund the test payments in Stripe: Admin → Inscripciones shows them as *Reembolsado* (someone refunded before being placed goes back to "Pagar").
- [ ] From your computer: `E2E_BASE_URL=https://YOUR-DOMAIN npm run e2e:smoke` (read-only checks).
- [ ] Switch Stripe to live mode, create the live Payment Link and webhook, update the two Stripe variables, redeploy.

If something breaks after a deploy: Vercel → Deployments → previous one → **Promote to Production**.

## 7. Running a cohort

- **Every day during signups**: Admin → Inscripciones. Accept or reject the tickets, place people who paid and did the onboarding.
- **Before kickoff**: Admin → Núcleos: one Núcleo per fixed call slot (the most-voted slots are shown), Meet + WhatsApp links, then the pairs.
- **Every Monday**: Admin → Revisión del lunes: risks and what to do with each.
- **Week 5**: close the pairs and create the new ones, on Monday.
- **Week 6**: set each Núcleo's big call (the recommended one is shown).
- **New price (€15)**: new Payment Link at €15, update `STRIPE_PAYMENT_LINK_URL` and `PRICE_EUR=15`, redeploy.
- **New name**: change `PRODUCT_NAME` in `src/shared/brand.ts` and the word "NES" in the two email templates.
