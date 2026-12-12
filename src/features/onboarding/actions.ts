'use server';
import { redirect } from 'next/navigation';
import { getMember, getUserId } from '@/shared/auth';
import { fail, failFromZod, SAVE_ERROR, type Result } from '@/shared/result';
import { OnboardingInput } from './domain';
import { saveOnboarding } from './repo';

export async function submitOnboarding(input: unknown): Promise<Result<null>> {
  const parsed = OnboardingInput.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const userId = await getUserId();
  if (!userId) return fail('Inicia sesión primero.');
  const existing = await getMember();
  try {
    await saveOnboarding(userId, Boolean(existing), parsed.data);
  } catch {
    return fail(SAVE_ERROR);
  }
  redirect('/semana');
}
