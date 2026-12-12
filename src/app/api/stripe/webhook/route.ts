import { handleStripeWebhook } from '@/features/payments';

/** Stripe sends paid Payment Link sessions here. Set it in Stripe → Developers → Webhooks. */
export async function POST(request: Request) {
  const rawBody = await request.text(); // raw text: the signature covers the exact bytes
  const result = await handleStripeWebhook(rawBody, request.headers.get('stripe-signature'));
  return new Response(result.body, { status: result.status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
