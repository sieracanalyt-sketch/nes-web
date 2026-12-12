import 'server-only';
import { createAdminClient } from '@/shared/supabase/admin';
import { createClient } from '@/shared/supabase/server';
import type { StripePayment } from './domain';

/** Webhook only (service role). Idempotent: Stripe retries the same session id. */
export async function recordStripePayment(p: StripePayment): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('payments').upsert(
    {
      stripe_session_id: p.sessionId,
      stripe_payment_intent: p.paymentIntent,
      email: p.email,
      user_id: p.userId,
      amount_cents: p.amountCents,
      currency: p.currency,
      method: 'stripe',
    },
    { onConflict: 'stripe_session_id', ignoreDuplicates: true },
  );
  if (error) throw error;
}

/** Webhook only (service role): a full refund frees the place. */
export async function markRefunded(paymentIntent: string): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('payments').update({ refunded: true }).eq('stripe_payment_intent', paymentIntent);
  if (error) throw error;
}

export type MyPayment = { paidAt: string; amountCents: number } | null;

/**
 * The signed-in person's latest payment that wasn't refunded, matched by account id (client_reference_id)
 * or by their verified email. Filters explicitly: RLS also lets an admin read everyone's payments.
 */
export async function getMyPayment(user: { id: string; email: string }): Promise<MyPayment> {
  const supabase = await createClient();
  const base = () => supabase.from('payments').select('created_at, amount_cents').eq('refunded', false);
  const [byId, byEmail] = await Promise.all([base().eq('user_id', user.id), base().eq('email', user.email)]);
  if (byId.error) throw byId.error;
  if (byEmail.error) throw byEmail.error;
  const rows = [...(byId.data ?? []), ...(byEmail.data ?? [])] as { created_at: string; amount_cents: number }[];
  const latest = rows.sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return latest ? { paidAt: latest.created_at, amountCents: latest.amount_cents } : null;
}
