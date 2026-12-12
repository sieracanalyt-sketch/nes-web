import { describe, expect, it } from 'vitest';
import { parsePriceEur, paymentFromEvent, personalPaymentLink, priceView } from './domain';
import { signStripePayload, verifyStripeSignature } from './stripe-signature';

const SECRET = 'whsec_test_secret';
const NOW = 1_800_000_000;
const UID = '7b1c1e8a-3f0e-4c55-9d6e-0a1b2c3d4e5f';

describe('Stripe webhook signature', () => {
  const body = JSON.stringify({ type: 'checkout.session.completed' });
  it('accepts a correctly signed body', () => {
    expect(verifyStripeSignature(body, signStripePayload(body, SECRET, NOW), SECRET, NOW)).toBe(true);
  });
  it('rejects a body changed after signing', () => {
    const header = signStripePayload(body, SECRET, NOW);
    expect(verifyStripeSignature(body.replace('completed', 'expired'), header, SECRET, NOW)).toBe(false);
  });
  it('rejects the wrong secret, a missing header and junk', () => {
    expect(verifyStripeSignature(body, signStripePayload(body, 'whsec_other', NOW), SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, null, SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, 't=abc,v1=zz', SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, signStripePayload(body, SECRET, NOW), '', NOW)).toBe(false);
  });
  it('rejects replays older than 5 minutes', () => {
    const header = signStripePayload(body, SECRET, NOW - 301);
    expect(verifyStripeSignature(body, header, SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, signStripePayload(body, SECRET, NOW - 299), SECRET, NOW)).toBe(true);
  });
  it('accepts any of several v1 signatures (secret rotation)', () => {
    const good = signStripePayload(body, SECRET, NOW).split(',')[1];
    expect(verifyStripeSignature(body, `t=${NOW},v1=${'0'.repeat(64)},${good}`, SECRET, NOW)).toBe(true);
  });
});

const session = (over: Record<string, unknown> = {}, type = 'checkout.session.completed') => ({
  type,
  data: {
    object: {
      object: 'checkout.session',
      id: 'cs_test_123',
      payment_status: 'paid',
      payment_intent: 'pi_123',
      client_reference_id: UID,
      customer_details: { email: 'Ana@Test.dev ' },
      amount_total: 100,
      currency: 'EUR',
      ...over,
    },
  },
});

describe('Stripe events → payments', () => {
  it('a paid Checkout Session becomes a payment for that account', () => {
    expect(paymentFromEvent(session())).toEqual({
      kind: 'paid',
      payment: { sessionId: 'cs_test_123', paymentIntent: 'pi_123', email: 'ana@test.dev', userId: UID, amountCents: 100, currency: 'eur' },
    });
  });
  it('async methods count when they succeed; unpaid sessions do not', () => {
    expect(paymentFromEvent(session({}, 'checkout.session.async_payment_succeeded'))?.kind).toBe('paid');
    expect(paymentFromEvent(session({ payment_status: 'unpaid' }))).toBeNull();
    expect(paymentFromEvent(session({ payment_status: 'no_payment_required', amount_total: 0 }))?.kind).toBe('paid');
  });
  it('a tampered client_reference_id is dropped, the email still matches', () => {
    const r = paymentFromEvent(session({ client_reference_id: "x' or 1=1" }));
    expect(r?.kind === 'paid' && r.payment.userId).toBeNull();
    expect(r?.kind === 'paid' && r.payment.email).toBe('ana@test.dev');
  });
  it('only a full refund frees the place', () => {
    const charge = (refunded: boolean) => ({ type: 'charge.refunded', data: { object: { object: 'charge', refunded, payment_intent: 'pi_123' } } });
    expect(paymentFromEvent(charge(true))).toEqual({ kind: 'refunded', paymentIntent: 'pi_123' });
    expect(paymentFromEvent(charge(false))).toBeNull();
  });
  it('ignores other events and malformed payloads', () => {
    expect(paymentFromEvent({ type: 'customer.created', data: { object: {} } })).toBeNull();
    expect(paymentFromEvent(session({ object: 'invoice' }))).toBeNull();
    expect(paymentFromEvent('nope')).toBeNull();
  });
});

describe('personal Payment Link', () => {
  it('carries the account id, locks the email and sets Spanish', () => {
    const url = new URL(personalPaymentLink('https://buy.stripe.com/test_abc', { id: UID, email: 'ana@test.dev' }) ?? '');
    expect(url.origin + url.pathname).toBe('https://buy.stripe.com/test_abc');
    expect(url.searchParams.get('client_reference_id')).toBe(UID);
    expect(url.searchParams.get('locked_prefilled_email')).toBe('ana@test.dev');
    expect(url.searchParams.get('locale')).toBe('es');
  });
  it('refuses links that are not https', () => {
    expect(personalPaymentLink('http://buy.stripe.com/x', { id: UID, email: 'a@b.co' })).toBeNull();
    expect(personalPaymentLink('not a url', { id: UID, email: 'a@b.co' })).toBeNull();
  });
});

describe('price', () => {
  it('reads PRICE_EUR safely and falls back to the regular €15', () => {
    expect(parsePriceEur('1')).toBe(1);
    expect(parsePriceEur(undefined)).toBe(15);
    expect(parsePriceEur('-3')).toBe(15);
    expect(parsePriceEur('abc')).toBe(15);
  });
  it('shows the founder price and the per-week equivalent', () => {
    expect(priceView(1)).toMatchObject({ eur: 1, founder: true });
    const regular = priceView(15);
    expect(regular.founder).toBe(false);
    expect(regular.perWeek.replace(/\s/g, ' ')).toBe('1,88 €');
  });
});
