import 'server-only';
import { createAdminClient } from '@/shared/supabase/admin';

/** Everything Asier's Monday review needs. Service role: call ONLY after requireAdmin(). */
export async function loadAdminData() {
  const db = createAdminClient();
  const [cohorts, nucleos, members, checkouts, wildcards, closes, applications] = await Promise.all([
    db.from('cohorts').select('id, name, starts_on, weeks').order('starts_on', { ascending: false }),
    db.from('nucleos').select('id, cohort_id, name, call_weekday, call_time, week6_call').order('name'),
    db.from('members').select('id, display_name, nucleo_id, status, joined_week, slot_votes, talks_to_customers, has_something_to_show, will_sell_or_pitch, biggest_fear, consent_chat_analysis, consent_call_recording, onboarded_at').order('display_name'),
    db.from('checkouts').select('id, member_id, week, created_at, minimal, counts_double').limit(10000),
    db.from('wildcards_used').select('member_id, week'),
    db.from('sunday_closes').select('member_id, week, energy'),
    db.from('applications').select('id, name, email, age, project, hours_per_week, friend_email, created_at').order('created_at', { ascending: false }).limit(200),
  ]);
  const firstError = [cohorts, nucleos, members, checkouts, wildcards, closes, applications].find((r) => r.error)?.error;
  if (firstError) throw firstError;
  return {
    cohorts: cohorts.data ?? [],
    nucleos: nucleos.data ?? [],
    members: members.data ?? [],
    checkouts: checkouts.data ?? [],
    wildcards: wildcards.data ?? [],
    closes: closes.data ?? [],
    applications: applications.data ?? [],
  };
}
