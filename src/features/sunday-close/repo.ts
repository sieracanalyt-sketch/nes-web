import 'server-only';
import { createClient } from '@/shared/supabase/server';
import type { SundayCloseInput } from './domain';

export type SundayClose = { member_id: string; week: number; achieved: boolean; energy: number; thanks_to: string | null; thanks_for: string | null; change: string | null };

export async function listCloses(memberIds: string[]): Promise<SundayClose[]> {
  if (memberIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('sunday_closes')
    .select('member_id, week, achieved, energy, thanks_to, thanks_for, change')
    .in('member_id', memberIds);
  if (error) throw error;
  return (data ?? []) as SundayClose[];
}

export async function upsertClose(memberId: string, week: number, c: SundayCloseInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('sunday_closes').upsert({
    member_id: memberId,
    week,
    achieved: c.achieved,
    energy: c.energy,
    thanks_to: c.thanksTo ?? null,
    thanks_for: c.thanksFor || null,
    change: c.change || null,
  });
  if (error) throw error;
}
