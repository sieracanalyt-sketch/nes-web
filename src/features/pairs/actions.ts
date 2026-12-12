'use server';
import { revalidatePath } from 'next/cache';
import { loadMemberContext } from '@/features/cohort';
import { fail, failFromZod, ok, type Result } from '@/shared/result';
import { ReactionInput } from './domain';
import { insertReaction } from './repo';

export async function react(input: unknown): Promise<Result<null>> {
  const parsed = ReactionInput.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const mc = await loadMemberContext();
  if (!mc) return fail('Inicia sesión primero.');
  try {
    await insertReaction(parsed.data.checkoutId, mc.member.id, parsed.data.body);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === '23505') return fail('Ya hay una reacción a esta prueba.');
    if (code === '42501') return fail('Solo tu binomio puede reaccionar a esta prueba.');
    return fail('No se ha podido guardar. Inténtalo otra vez.');
  }
  revalidatePath('/nucleo');
  return ok(null);
}
