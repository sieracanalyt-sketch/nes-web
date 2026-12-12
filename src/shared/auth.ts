import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from '@/shared/supabase/server';

export type Member = {
  id: string;
  display_name: string;
  nucleo_id: string | null;
  role: 'member' | 'admin';
  status: 'active' | 'observer' | 'left';
  onboarded_at: string | null;
};

export type SessionUser = { id: string; email: string };

/**
 * Signed-in user (id + verified email), or null. Always read from the server session, never from the client.
 * Memoized per request: layouts, pages and actions can all call it without extra round trips to Supabase Auth.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: (data.user.email ?? '').toLowerCase() };
});

/** Signed-in user id, or null. */
export async function getUserId(): Promise<string | null> {
  return (await getSessionUser())?.id ?? null;
}

export async function getMember(): Promise<Member | null> {
  const id = await getUserId();
  if (!id) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from('members')
    .select('id, display_name, nucleo_id, role, status, onboarded_at')
    .eq('id', id)
    .maybeSingle();
  return (data as Member | null) ?? null;
}

/** For pages: sends anonymous users to /login and anyone not onboarded yet to their signup steps. */
export async function requireMemberPage(): Promise<Member> {
  const id = await getUserId();
  if (!id) redirect('/login');
  const member = await getMember();
  if (!member || !member.onboarded_at) redirect('/inscripcion');
  return member;
}

/** For pages and actions under /admin. Role lives in the DB. */
export async function requireAdmin(): Promise<Member> {
  const member = await getMember();
  if (!member || member.role !== 'admin') redirect('/login');
  return member;
}
