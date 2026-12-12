import 'server-only';
import { createClient } from '@/shared/supabase/server';

export type WildcardUse = { member_id: string; week: number };

export async function listWildcards(memberIds: string[]): Promise<WildcardUse[]> {
  if (memberIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from('wildcards_used').select('member_id, week').in('member_id', memberIds);
  if (error) throw error;
  return (data ?? []) as WildcardUse[];
}

/** DB trigger refuses a third wildcard. */
export async function insertWildcard(memberId: string, week: number): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('wildcards_used').insert({ member_id: memberId, week });
  if (error) throw error;
}
