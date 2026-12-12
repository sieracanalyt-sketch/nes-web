import 'server-only';
import { createAdminClient } from '@/shared/supabase/admin';
import type { ApplicationInput } from './domain';

/** Public form: written with the service role (no anon policy on the table). Unique email = 1 application per person. */
export async function insertApplication(a: ApplicationInput): Promise<'created' | 'duplicate'> {
  const supabase = createAdminClient();
  const { error } = await supabase.from('applications').insert({
    name: a.name,
    email: a.email,
    age: a.age,
    project: a.project,
    hours_per_week: a.hoursPerWeek,
    friend_email: a.friendEmail || null,
  });
  if (error?.code === '23505') return 'duplicate';
  if (error) throw error;
  return 'created';
}
