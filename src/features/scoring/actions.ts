'use server';
import { revalidatePath } from 'next/cache';
import { loadMemberContext } from '@/features/cohort';
import { fail, ok, type Result } from '@/shared/result';
import { MAX_WILDCARDS } from './domain';
import { insertWildcard, listWildcards } from './repo';

/** Protects the current week: not a miss, streak continues, Núcleo target drops by your share. */
export async function spendWildcard(): Promise<Result<null>> {
  const mc = await loadMemberContext();
  if (!mc) return fail('Inicia sesión primero.');
  if (mc.week < 1) return fail('La temporada todavía no ha empezado.');
  const used = await listWildcards([mc.member.id]);
  if (used.some((w) => w.week === mc.week)) return fail('Ya usaste un comodín esta semana.');
  if (used.length >= MAX_WILDCARDS) return fail('Ya has usado tus 2 comodines de la temporada.');
  try {
    await insertWildcard(mc.member.id, mc.week);
  } catch {
    return fail('No se ha podido guardar. Inténtalo otra vez.');
  }
  revalidatePath('/nucleo');
  revalidatePath('/semana');
  return ok(null);
}
