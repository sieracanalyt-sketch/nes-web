import 'server-only';
import { createAdminClient } from '@/shared/supabase/admin';
import type { AdminApplication, AdminMember, AdminPayment, AuthUser } from './funnel';

// Everything here uses the service role (bypasses RLS): call it ONLY after requireAdmin().

const MEMBER_COLUMNS =
  'id, display_name, nucleo_id, role, status, joined_week, onboarded_at, phone, exam_dates, slot_votes, talks_to_customers, has_something_to_show, will_sell_or_pitch, biggest_fear, consent_chat_analysis, consent_call_recording';

export type AdminCohort = { id: string; name: string; starts_on: string; weeks: number };
export type AdminNucleo = {
  id: string;
  cohort_id: string;
  name: string;
  call_weekday: number;
  call_time: string;
  meet_url: string | null;
  whatsapp_url: string | null;
  week6_call: 'tough_client' | 'video_review' | 'live_client' | null;
};
export type AdminPair = { id: string; nucleo_id: string; member_ids: string[]; from_week: number; to_week: number | null };
export type AdminMemberFull = AdminMember & { consent_chat_analysis: boolean; consent_call_recording: boolean };

function check<T>(r: { data: T | null; error: unknown }): T {
  if (r.error) throw r.error;
  return r.data as T;
}

/** Monday review and Núcleos page: cohorts, Núcleos, members, pairs and the weekly numbers. */
export async function loadAdminData() {
  const db = createAdminClient();
  const [cohorts, nucleos, members, pairs, checkouts, wildcards, closes] = await Promise.all([
    db.from('cohorts').select('id, name, starts_on, weeks').order('starts_on', { ascending: false }),
    db.from('nucleos').select('id, cohort_id, name, call_weekday, call_time, meet_url, whatsapp_url, week6_call').order('name'),
    db.from('members').select(MEMBER_COLUMNS).order('display_name'),
    db.from('pairs').select('id, nucleo_id, member_ids, from_week, to_week').order('from_week'),
    db.from('checkouts').select('id, member_id, week, created_at, minimal, counts_double').limit(10000),
    db.from('wildcards_used').select('member_id, week'),
    db.from('sunday_closes').select('member_id, week, energy'),
  ]);
  return {
    cohorts: check(cohorts) as AdminCohort[],
    nucleos: check(nucleos) as AdminNucleo[],
    members: check(members) as AdminMemberFull[],
    pairs: check(pairs) as AdminPair[],
    checkouts: check(checkouts) as { id: string; member_id: string; week: number; created_at: string; minimal: boolean; counts_double: boolean }[],
    wildcards: check(wildcards) as { member_id: string; week: number }[],
    closes: check(closes) as { member_id: string; week: number; energy: number }[],
  };
}

/** Every login (id + email), to match members with their application and payment. */
async function listAuthUsers(): Promise<AuthUser[]> {
  const db = createAdminClient();
  const out: AuthUser[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    out.push(...data.users.map((u) => ({ id: u.id, email: (u.email ?? '').toLowerCase() })));
    if (data.users.length < 1000) break;
  }
  return out;
}

/** Signup board: applications, payments, members and logins. */
export async function loadFunnelData() {
  const db = createAdminClient();
  const [applications, payments, members, users, cohorts, nucleos] = await Promise.all([
    db
      .from('applications')
      .select('id, email, name, age, project, hours_per_week, friend_email, status, priority_one, occupation, source, entry_task_url, entry_task_note, entry_task_at, reviewed_at, created_at')
      .order('created_at')
      .limit(2000),
    db.from('payments').select('id, email, user_id, amount_cents, method, refunded, created_at').order('created_at').limit(5000),
    db.from('members').select(MEMBER_COLUMNS),
    listAuthUsers(),
    db.from('cohorts').select('id, name, starts_on, weeks').order('starts_on', { ascending: false }),
    db.from('nucleos').select('id, cohort_id, name, call_weekday, call_time, meet_url, whatsapp_url, week6_call').order('name'),
  ]);
  return {
    applications: check(applications) as AdminApplication[],
    payments: check(payments) as AdminPayment[],
    members: check(members) as AdminMember[],
    users,
    cohorts: check(cohorts) as AdminCohort[],
    nucleos: check(nucleos) as AdminNucleo[],
  };
}

// ───────────── Writes ─────────────

export async function setApplicationStatus(applicationId: string, status: AdminApplication['status']): Promise<boolean> {
  const db = createAdminClient();
  const r = await db.from('applications').update({ status }).eq('id', applicationId).select('id');
  return check(r).length === 1;
}

export async function insertManualPayment(p: { email: string; userId: string | null; amountCents: number }): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('payments').insert({ email: p.email, user_id: p.userId, amount_cents: p.amountCents, method: 'manual' });
  if (error) throw error;
}

export async function getNucleoCohort(nucleoId: string): Promise<{ nucleo: AdminNucleo; cohort: AdminCohort } | null> {
  const db = createAdminClient();
  const n = await db.from('nucleos').select('id, cohort_id, name, call_weekday, call_time, meet_url, whatsapp_url, week6_call').eq('id', nucleoId).maybeSingle();
  const nucleo = check(n) as AdminNucleo | null;
  if (!nucleo) return null;
  const c = await db.from('cohorts').select('id, name, starts_on, weeks').eq('id', nucleo.cohort_id).single();
  return { nucleo, cohort: check(c) as AdminCohort };
}

export async function getMemberRow(memberId: string): Promise<AdminMember | null> {
  const db = createAdminClient();
  return check(await db.from('members').select(MEMBER_COLUMNS).eq('id', memberId).maybeSingle()) as AdminMember | null;
}

export async function placeMember(memberId: string, nucleoId: string, joinedWeek: number): Promise<boolean> {
  const db = createAdminClient();
  const r = await db.from('members').update({ nucleo_id: nucleoId, joined_week: joinedWeek, status: 'active' }).eq('id', memberId).select('id');
  return check(r).length === 1;
}

export async function setMemberStatus(memberId: string, status: AdminMember['status']): Promise<boolean> {
  const db = createAdminClient();
  const r = await db.from('members').update({ status }).eq('id', memberId).select('id');
  return check(r).length === 1;
}

export async function insertCohort(c: { name: string; startsOn: string; weeks: number }): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('cohorts').insert({ name: c.name, starts_on: c.startsOn, weeks: c.weeks });
  if (error) throw error;
}

type NucleoFields = { name: string; callWeekday: number; callTime: string; meetUrl: string | null; whatsappUrl: string | null };
const nucleoRow = (n: NucleoFields) => ({
  name: n.name,
  call_weekday: n.callWeekday,
  call_time: n.callTime,
  meet_url: n.meetUrl,
  whatsapp_url: n.whatsappUrl,
});

export async function insertNucleo(cohortId: string, n: NucleoFields): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('nucleos').insert({ cohort_id: cohortId, ...nucleoRow(n) });
  if (error) throw error;
}

export async function updateNucleo(nucleoId: string, n: NucleoFields & { week6Call: AdminNucleo['week6_call'] }): Promise<boolean> {
  const db = createAdminClient();
  const r = await db.from('nucleos').update({ ...nucleoRow(n), week6_call: n.week6Call }).eq('id', nucleoId).select('id');
  return check(r).length === 1;
}

/** Members and pairs of one Núcleo plus pairs elsewhere of the same people (to stop double pairing). */
export async function loadPairContext(nucleoId: string) {
  const db = createAdminClient();
  const [members, pairs] = await Promise.all([
    db.from('members').select('id, nucleo_id, status').eq('nucleo_id', nucleoId),
    db.from('pairs').select('id, nucleo_id, member_ids, from_week, to_week').eq('nucleo_id', nucleoId),
  ]);
  return {
    members: check(members) as { id: string; nucleo_id: string | null; status: string }[],
    pairs: check(pairs) as AdminPair[],
  };
}

export async function activePairsOf(memberId: string): Promise<AdminPair[]> {
  const db = createAdminClient();
  const r = await db.from('pairs').select('id, nucleo_id, member_ids, from_week, to_week').contains('member_ids', [memberId]).is('to_week', null);
  return check(r) as AdminPair[];
}

export async function insertPair(nucleoId: string, memberIds: string[], fromWeek: number): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('pairs').insert({ nucleo_id: nucleoId, member_ids: memberIds, from_week: fromWeek });
  if (error) throw error;
}

export async function getPair(pairId: string): Promise<AdminPair | null> {
  const db = createAdminClient();
  return check(await db.from('pairs').select('id, nucleo_id, member_ids, from_week, to_week').eq('id', pairId).maybeSingle()) as AdminPair | null;
}

export async function closePair(pairId: string, toWeek: number): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('pairs').update({ to_week: toWeek }).eq('id', pairId);
  if (error) throw error;
}

export async function deletePair(pairId: string): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('pairs').delete().eq('id', pairId);
  if (error) throw error;
}
