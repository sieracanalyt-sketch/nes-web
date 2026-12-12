import 'server-only';
import { parsePriceEur, personalPaymentLink, priceView, type PriceView } from './domain';

/**
 * Payment settings from env vars (Vercel → Settings → Environment Variables):
 * - STRIPE_PAYMENT_LINK_URL: the Payment Link (card + Bizum). Empty = payments closed.
 * - PRICE_EUR: what that link charges, for display (cohort 1: 1; later 15).
 */
export function currentPrice(): PriceView {
  return priceView(parsePriceEur(process.env.PRICE_EUR));
}

export function paymentsOpen(): boolean {
  return Boolean(process.env.STRIPE_PAYMENT_LINK_URL?.trim());
}

/** The signed-in person's own link, or null while payments are closed. */
export function paymentLinkFor(user: { id: string; email: string }): string | null {
  const base = process.env.STRIPE_PAYMENT_LINK_URL?.trim();
  return base ? personalPaymentLink(base, user) : null;
}
