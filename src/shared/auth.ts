import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/shared/supabase/server';

export type Member = {
  id: string;
  display_name: string;
  nucleo_id: string | null;
  role: 'member' | 'admin';
  status: 'active' | 'observer' | 'left';
  onboarded_at: string | null;
};

/** Signed-in user id, or null. Always read from the server session, never from the client. */
export async function getUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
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

/** For pages: sends anonymous users to /login and new users to /onboarding. */
export async function requireMemberPage(): Promise<Member> {
  const id = await getUserId();
  if (!id) redirect('/login');
  const member = await getMember();
  if (!member || !member.onboarded_at) redirect('/onboarding');
  return member;
}

/** For pages and actions under /admin. Role lives in the DB. */
export async function requireAdmin(): Promise<Member> {
  const member = await getMember();
  if (!member || member.role !== 'admin') redirect('/login');
  return member;
}
