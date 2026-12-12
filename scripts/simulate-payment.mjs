#!/usr/bin/env node
// Fakes a paid Stripe Checkout Session against YOUR LOCAL app, to test the pay step without Stripe.
// Usage: node scripts/simulate-payment.mjs <email> [account-id] [amount-cents] [base-url]
//   e.g. node scripts/simulate-payment.mjs ana@test.dev
// Reads STRIPE_WEBHOOK_SECRET from the environment or from .env.local. Refuses non-local URLs.
import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const [email, userId = '', amount = '100', base = 'http://localhost:3000'] = process.argv.slice(2);
if (!email) {
  console.error('Usage: node scripts/simulate-payment.mjs <email> [account-id] [amount-cents] [base-url]');
  process.exit(1);
}
const host = new URL(base).hostname;
if (!['localhost', '127.0.0.1'].includes(host)) {
  console.error('Only for your local app (localhost). Real payments come from Stripe.');
  process.exit(1);
}

let secret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
if (!secret && existsSync('.env.local')) {
  const line = readFileSync('.env.local', 'utf8').split('\n').find((l) => l.startsWith('STRIPE_WEBHOOK_SECRET='));
  secret = line ? line.slice('STRIPE_WEBHOOK_SECRET='.length).trim() : '';
}
if (!secret) {
  console.error('Set STRIPE_WEBHOOK_SECRET (any value, e.g. whsec_local) in .env.local and restart the app.');
  process.exit(1);
}

const body = JSON.stringify({
  id: `evt_local_${randomUUID()}`,
  type: 'checkout.session.completed',
  data: {
    object: {
      object: 'checkout.session',
      id: `cs_local_${randomUUID()}`,
      payment_status: 'paid',
      payment_intent: `pi_local_${randomUUID()}`,
      client_reference_id: userId || null,
      customer_details: { email },
      amount_total: Number(amount),
      currency: 'eur',
    },
  },
});
const t = Math.floor(Date.now() / 1000);
const v1 = createHmac('sha256', secret).update(`${t}.${body}`, 'utf8').digest('hex');

const res = await fetch(new URL('/api/stripe/webhook', base), {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'stripe-signature': `t=${t},v1=${v1}` },
  body,
});
console.log(res.status, await res.text());
process.exit(res.ok ? 0 : 1);
