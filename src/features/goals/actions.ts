'use server';
import { revalidatePath } from 'next/cache';
import { isGoalEditable, loadMemberContext } from '@/features/cohort';
import { fail, failFromZod, ok, SAVE_ERROR, type Result } from '@/shared/result';
import { GoalInput } from './domain';
import { upsertGoal } from './repo';

export async function saveGoal(input: unknown): Promise<Result<null>> {
  const parsed = GoalInput.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const mc = await loadMemberContext();
  if (!mc) return fail('Inicia sesión y espera a que te asigne Núcleo.');
  if (mc.week < 1) return fail('La temporada todavía no ha empezado.');
  if (!isGoalEditable(mc.ctx.cohort.starts_on, mc.week, new Date())) {
    return fail('El objetivo se cierra el lunes a las 23:59. Esta semana ya está fijado.');
  }
  try {
    await upsertGoal(mc.member.id, mc.week, parsed.data);
  } catch {
    return fail(SAVE_ERROR);
  }
  revalidatePath('/semana');
  return ok(null);
}
