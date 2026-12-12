'use server';
import { headers } from 'next/headers';
import { createClient } from '@/shared/supabase/server';
import { fail, failFromZod, ok, type Result } from '@/shared/result';
import { LoginInput } from './domain';

/** Sends a magic link. Supabase rate-limits OTP emails per address (60 s by default). */
export async function sendMagicLink(_prev: Result<string> | null, form: FormData): Promise<Result<string>> {
  const parsed = LoginInput.safeParse({ email: form.get('email') });
  if (!parsed.success) return failFromZod(parsed.error);
  const origin = (await headers()).get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: `${origin}/auth/callback`, shouldCreateUser: true },
  });
  if (error) {
    return fail(
      error.status === 429 ? 'Has pedido muchos enlaces seguidos. Espera un minuto.' : 'No he podido mandar el enlace. Inténtalo otra vez.',
      'email',
    );
  }
  return ok(parsed.data.email);
}
