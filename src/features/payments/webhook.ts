import 'server-only';
import { paymentFromEvent } from './domain';
import { markRefunded, recordStripePayment } from './repo';
import { verifyStripeSignature } from './stripe-signature';

export type WebhookResult = { status: number; body: string };

/**
 * Stripe → POST /api/stripe/webhook. Verifies the signature against the RAW body, then records
 * the payment. Returns 500 only when saving failed, so Stripe retries (it retries for 3 days).
 */
export async function handleStripeWebhook(rawBody: string, signature: string | null): Promise<WebhookResult> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) return { status: 503, body: 'Stripe webhook is not configured (STRIPE_WEBHOOK_SECRET).' };
  if (!verifyStripeSignature(rawBody, signature, secret)) return { status: 400, body: 'Invalid signature.' };

  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: 'Invalid JSON.' };
  }

  const result = paymentFromEvent(event);
  if (!result) return { status: 200, body: 'Ignored.' };
  try {
    if (result.kind === 'paid') await recordStripePayment(result.payment);
    else await markRefunded(result.paymentIntent);
  } catch {
    return { status: 500, body: 'Could not save the payment. Stripe will retry.' };
  }
  return { status: 200, body: 'OK' };
}
