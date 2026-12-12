import 'server-only';
import { createClient } from '@/shared/supabase/server';
import type { GoalInput, WeeklyGoal } from './domain';

const COLS = 'member_id, week, action, done_if, confidence, if_then, achieved';

export async function listGoals(memberIds: string[], weeks: number[]): Promise<WeeklyGoal[]> {
  if (memberIds.length === 0 || weeks.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from('weekly_goals').select(COLS).in('member_id', memberIds).in('week', weeks);
  if (error) throw error;
  return (data ?? []) as WeeklyGoal[];
}

export async function upsertGoal(memberId: string, week: number, g: GoalInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('weekly_goals').upsert({
    member_id: memberId,
    week,
    action: g.action,
    done_if: g.doneIf,
    confidence: g.confidence,
    if_then: g.ifThen,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function setAchieved(memberId: string, week: number, achieved: boolean): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('weekly_goals').update({ achieved }).eq('member_id', memberId).eq('week', week);
  if (error) throw error;
}
