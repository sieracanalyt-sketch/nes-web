'use server';
import { fail, failFromZod, ok, SAVE_ERROR, type Result } from '@/shared/result';
import { ADULT_AGE, ApplicationInput } from './domain';
import { insertApplication } from './repo';

export type ApplyOutcome = 'accepted' | 'waitlist_minor' | 'duplicate';

export async function apply(_prev: Result<ApplyOutcome> | null, form: FormData): Promise<Result<ApplyOutcome>> {
  if (form.get('website')) return ok('accepted'); // honeypot: bots fill hidden fields
  const parsed = ApplicationInput.safeParse({
    name: form.get('name') ?? '',
    email: form.get('email') ?? '',
    age: form.get('age') ?? '',
    project: form.get('project') ?? '',
    hoursPerWeek: form.get('hoursPerWeek') ?? '',
    friendEmail: form.get('friendEmail') ?? '',
  });
  if (!parsed.success) return failFromZod(parsed.error);
  try {
    const r = await insertApplication(parsed.data);
    if (r === 'duplicate') return ok('duplicate');
  } catch {
    return fail(SAVE_ERROR);
  }
  return ok(parsed.data.age < ADULT_AGE ? 'waitlist_minor' : 'accepted');
}
