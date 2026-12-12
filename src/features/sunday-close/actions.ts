'use server';
import { revalidatePath } from 'next/cache';
import { loadMemberContext, openSundayCloseWeek } from '@/features/cohort';
import { setAchieved } from '@/features/goals';
import { listNucleoMembers } from '@/features/members';
import { fail, failFromZod, ok, SAVE_ERROR, type Result } from '@/shared/result';
import { SundayCloseInput } from './domain';
import { upsertClose } from './repo';

export async function saveSundayClose(input: unknown): Promise<Result<null>> {
  const parsed = SundayCloseInput.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const mc = await loadMemberContext();
  if (!mc) return fail('Inicia sesión primero.');
  const week = openSundayCloseWeek(mc.ctx.cohort.starts_on, new Date());
  if (week === null) return fail('El cierre se abre el domingo a las 18:00 y se cierra el lunes a las 12:00.');
  if (parsed.data.thanksTo) {
    if (parsed.data.thanksTo === mc.member.id) return fail('Da las gracias a otra persona.', 'thanksTo');
    const members = await listNucleoMembers(mc.member.nucleo_id);
    if (!members.some((m) => m.id === parsed.data.thanksTo)) return fail('Elige a alguien de tu Núcleo.', 'thanksTo');
  }
  try {
    await upsertClose(mc.member.id, week, parsed.data);
    await setAchieved(mc.member.id, week, parsed.data.achieved);
  } catch {
    return fail(SAVE_ERROR);
  }
  revalidatePath('/semana');
  return ok(null);
}
