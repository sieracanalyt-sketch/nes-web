'use server';
import { redirect } from 'next/navigation';
import { canOnboard, loadSignup } from '@/features/signup';
import { fail, failFromZod, SAVE_ERROR, type Result } from '@/shared/result';
import { OnboardingInput } from './domain';
import { saveOnboarding } from './repo';

export async function submitOnboarding(input: unknown): Promise<Result<null>> {
  const parsed = OnboardingInput.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const signup = await loadSignup();
  if (!signup) return fail('Inicia sesión primero.');
  // Onboarding opens after payment (or when Asier places someone by hand).
  if (!canOnboard(signup.step)) return fail('El onboarding se abre cuando pagas tu plaza.');
  try {
    await saveOnboarding(signup.user.id, Boolean(signup.member), parsed.data);
  } catch {
    return fail(SAVE_ERROR);
  }
  redirect(signup.member?.nucleo_id ? '/semana' : '/inscripcion');
}
