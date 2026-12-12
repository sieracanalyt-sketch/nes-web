import 'server-only';
import { createClient } from '@/shared/supabase/server';
import type { Pair } from './domain';

export type Reaction = { checkout_id: string; from_member: string; body: string; created_at: string };

export async function listPairs(nucleoId: string): Promise<Pair[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('pairs').select('id, member_ids, from_week, to_week').eq('nucleo_id', nucleoId);
  if (error) throw error;
  return (data ?? []) as Pair[];
}

export async function listReactions(checkoutIds: string[]): Promise<Reaction[]> {
  if (checkoutIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from('reactions').select('checkout_id, from_member, body, created_at').in('checkout_id', checkoutIds);
  if (error) throw error;
  return (data ?? []) as Reaction[];
}

/** RLS only allows this if the author is in an active pair with you. */
export async function insertReaction(checkoutId: string, fromMember: string, body: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('reactions').insert({ checkout_id: checkoutId, from_member: fromMember, body });
  if (error) throw error;
}
