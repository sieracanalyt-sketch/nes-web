'use server';
import { revalidatePath } from 'next/cache';
import { sendLoginLink } from '@/features/auth';
import { getSessionUser } from '@/shared/auth';
import { fail, failFromZod, ok, SAVE_ERROR, type Result } from '@/shared/result';
import { ADULT_AGE, ApplicationInput, EntryTaskInput } from './domain';
import { getMyApplication, insertApplication, saveMyEntryTask } from './repo';

export type ApplyOutcome = { kind: 'received' | 'waitlist_minor' | 'duplicate'; linkSent: boolean; email: string };

export async function apply(_prev: Result<ApplyOutcome> | null, form: FormData): Promise<Result<ApplyOutcome>> {
  if (form.get('website')) return ok({ kind: 'received', linkSent: false, email: '' }); // honeypot: bots fill hidden fields
  const parsed = ApplicationInput.safeParse({
    name: form.get('name') ?? '',
    email: form.get('email') ?? '',
    age: form.get('age') ?? '',
    project: form.get('project') ?? '',
    occupation: form.get('occupation') ?? '',
    hoursPerWeek: form.get('hoursPerWeek') ?? '',
    priorityOne: form.get('priorityOne') ?? '',
    friendEmail: form.get('friendEmail') ?? '',
    source: form.get('source') ?? '',
  });
  if (!parsed.success) return failFromZod(parsed.error);
  let created: 'created' | 'duplicate';
  try {
    created = await insertApplication(parsed.data);
  } catch {
    return fail(SAVE_ERROR);
  }
  const minor = parsed.data.age < ADULT_AGE;
  // Adults get a sign-in link right away: the 48 h entry task lives behind it.
  const linkSent = minor ? false : (await sendLoginLink(parsed.data.email)) === 'sent';
  const kind = created === 'duplicate' ? 'duplicate' : minor ? 'waitlist_minor' : 'received';
  return ok({ kind, linkSent, email: parsed.data.email });
}

export async function submitEntryTask(_prev: Result<null> | null, form: FormData): Promise<Result<null>> {
  const parsed = EntryTaskInput.safeParse({ url: form.get('url') ?? '', note: form.get('note') ?? '' });
  if (!parsed.success) return failFromZod(parsed.error);
  const user = await getSessionUser();
  if (!user) return fail('Inicia sesión primero.');
  const mine = await getMyApplication();
  if (!mine) return fail('No encuentro tu solicitud con este email.');
  if (mine.status === 'rejected' || mine.status === 'waitlist') return fail('Tu solicitud ya no admite cambios. Escríbeme si es un error.');
  try {
    if (!(await saveMyEntryTask(mine.id, parsed.data))) return fail(SAVE_ERROR);
  } catch {
    return fail(SAVE_ERROR);
  }
  revalidatePath('/inscripcion');
  return ok(null);
}
