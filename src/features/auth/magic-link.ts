import 'server-only';
import { headers } from 'next/headers';
import { createClient } from '@/shared/supabase/server';

export type LinkResult = 'sent' | 'rate_limited' | 'failed';

/**
 * Emails a sign-in link. Supabase only redirects to URLs in its allow-list
 * (Authentication → URL Configuration), so a forged Origin header can't send people elsewhere.
 * Supabase also rate-limits: one link per address every 60 s by default.
 */
export async function sendLoginLink(email: string): Promise<LinkResult> {
  const origin = (await headers()).get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback`, shouldCreateUser: true },
  });
  if (!error) return 'sent';
  return error.status === 429 ? 'rate_limited' : 'failed';
}
