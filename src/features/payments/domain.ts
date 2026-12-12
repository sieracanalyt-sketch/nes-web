import { z } from 'zod';

/** Regular price of an 8-week cohort. The price charged now comes from the PRICE_EUR env var (cohort 1: €1 founder price). */
export const REGULAR_PRICE_EUR = 15;
export const COHORT_WEEKS = 8;

const eurFmt = (fractions: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: fractions, maximumFractionDigits: 2 });

/** "1 €", "15 €", "1,88 €". */
export function formatEur(amount: number): string {
  return eurFmt(Number.isInteger(amount) ? 0 : 2).format(amount);
}

export type PriceView = { eur: number; price: string; perWeek: string; founder: boolean; regular: string };

/** What the landing and the pay step show. Founder price = anything below the regular €15. */
export function priceView(priceEur: number): PriceView {
  return {
    eur: priceEur,
    price: formatEur(priceEur),
    perWeek: formatEur(Math.round((priceEur / COHORT_WEEKS) * 100) / 100),
    founder: priceEur < REGULAR_PRICE_EUR,
    regular: formatEur(REGULAR_PRICE_EUR),
  };
}

/** Reads PRICE_EUR safely: a positive number up to €1000, else the regular price. */
export function parsePriceEur(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n <= 1000 ? n : REGULAR_PRICE_EUR;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The Stripe Payment Link for one person: their account id travels as client_reference_id
 * (comes back in the webhook) and their login email is locked on the payment page, so the
 * payment always matches the account. Returns null if the configured link isn't a valid https URL.
 */
export function personalPaymentLink(baseUrl: string, user: { id: string; email: string }): string | null {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (UUID.test(user.id)) url.searchParams.set('client_reference_id', user.id);
  if (user.email) url.searchParams.set('locked_prefilled_email', user.email);
  url.searchParams.set('locale', 'es');
  return url.toString();
}

export type StripePayment = {
  sessionId: string;
  paymentIntent: string | null;
  email: string;
  userId: string | null;
  amountCents: number;
  currency: string;
};

export type PaymentEvent = { kind: 'paid'; payment: StripePayment } | { kind: 'refunded'; paymentIntent: string } | null;

const CheckoutSession = z.object({
  object: z.literal('checkout.session'),
  id: z.string().min(1).max(255),
  payment_status: z.string(),
  payment_intent: z.string().max(255).nullish(),
  client_reference_id: z.string().nullish(),
  customer_email: z.string().nullish(),
  customer_details: z.object({ email: z.string().nullish() }).nullish(),
  amount_total: z.number().int().nonnegative().nullish(),
  currency: z.string().nullish(),
});

const Charge = z.object({
  object: z.literal('charge'),
  refunded: z.boolean(),
  payment_intent: z.string().max(255).nullish(),
});

const StripeEvent = z.object({ type: z.string(), data: z.object({ object: z.unknown() }) });

/**
 * Turns a verified Stripe event into what the app stores. Cards and Bizum confirm at once
 * (checkout.session.completed with payment_status "paid"); async methods arrive later as
 * checkout.session.async_payment_succeeded. A 100 % promo code gives "no_payment_required".
 * A full refund (charge.refunded) frees the place. Everything else is ignored.
 */
export function paymentFromEvent(raw: unknown): PaymentEvent {
  const event = StripeEvent.safeParse(raw);
  if (!event.success) return null;
  const { type } = event.data;

  if (type === 'charge.refunded') {
    const charge = Charge.safeParse(event.data.data.object);
    if (!charge.success || !charge.data.refunded || !charge.data.payment_intent) return null;
    return { kind: 'refunded', paymentIntent: charge.data.payment_intent };
  }

  if (type !== 'checkout.session.completed' && type !== 'checkout.session.async_payment_succeeded') return null;
  const s = CheckoutSession.safeParse(event.data.data.object);
  if (!s.success) return null;
  if (s.data.payment_status !== 'paid' && s.data.payment_status !== 'no_payment_required') return null;

  const email = (s.data.customer_details?.email ?? s.data.customer_email ?? '').trim().toLowerCase().slice(0, 254);
  const ref = s.data.client_reference_id ?? '';
  const currency = (s.data.currency ?? 'eur').toLowerCase();
  return {
    kind: 'paid',
    payment: {
      sessionId: s.data.id,
      paymentIntent: s.data.payment_intent ?? null,
      email,
      userId: UUID.test(ref) ? ref.toLowerCase() : null,
      amountCents: s.data.amount_total ?? 0,
      currency: /^[a-z]{3}$/.test(currency) ? currency : 'eur',
    },
  };
}
