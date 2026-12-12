'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/shared/supabase/server';
import { fail, failFromZod, ok, type Result } from '@/shared/result';
import { EmailLinkInput, LoginInput } from './domain';
import { sendLoginLink } from './magic-link';

/** Sends a magic link. Supabase rate-limits OTP emails per address (60 s by default). */
export async function sendMagicLink(_prev: Result<string> | null, form: FormData): Promise<Result<string>> {
  const parsed = LoginInput.safeParse({ email: form.get('email') });
  if (!parsed.success) return failFromZod(parsed.error);
  const sent = await sendLoginLink(parsed.data.email);
  if (sent === 'rate_limited') return fail('Has pedido muchos enlaces seguidos. Espera un minuto.', 'email');
  if (sent === 'failed') return fail('No he podido mandar el enlace. Inténtalo otra vez.', 'email');
  return ok(parsed.data.email);
}

/**
 * Second half of the email link: the person pressed "Entrar" on /auth/confirm. Verifying here (a POST)
 * instead of on page load means mail scanners that open links can't burn the one-time token, and the
 * link works on any device, unlike the code flow that needs the same browser that asked for it.
 */
export async function confirmEmailLink(form: FormData): Promise<void> {
  const parsed = EmailLinkInput.safeParse({ tokenHash: form.get('tokenHash'), type: form.get('type') });
  if (!parsed.success) redirect('/login?error=link');
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: parsed.data.tokenHash, type: parsed.data.type });
  redirect(error ? '/login?error=link' : '/semana');
}
