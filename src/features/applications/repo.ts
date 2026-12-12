import 'server-only';
import { createAdminClient } from '@/shared/supabase/admin';
import { createClient } from '@/shared/supabase/server';
import { initialStatus, type ApplicationInput, type ApplicationStatus, type EntryTaskInput, type MyApplication } from './domain';

/** Public form: written with the service role (no insert grant for anon). Unique email = 1 application per person. */
export async function insertApplication(a: ApplicationInput): Promise<'created' | 'duplicate'> {
  const supabase = createAdminClient();
  const { error } = await supabase.from('applications').insert({
    name: a.name,
    email: a.email,
    age: a.age,
    project: a.project,
    occupation: a.occupation,
    hours_per_week: a.hoursPerWeek,
    priority_one: a.priorityOne,
    friend_email: a.friendEmail || null,
    source: a.source || null,
    status: initialStatus(a.age),
  });
  if (error?.code === '23505') return 'duplicate';
  if (error) throw error;
  return 'created';
}

type Row = {
  id: string;
  name: string;
  age: number;
  status: ApplicationStatus;
  created_at: string;
  entry_task_url: string | null;
  entry_task_note: string | null;
  entry_task_at: string | null;
};

/** The signed-in person's application (RLS matches the verified email in their login token). */
export async function getMyApplication(): Promise<MyApplication | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('applications')
    .select('id, name, age, status, created_at, entry_task_url, entry_task_note, entry_task_at')
    .maybeSingle();
  if (error) throw error;
  const r = data as Row | null;
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    age: r.age,
    status: r.status,
    createdAt: r.created_at,
    entryTaskUrl: r.entry_task_url,
    entryTaskNote: r.entry_task_note,
    entryTaskAt: r.entry_task_at,
  };
}

/** Saves the entry task on the person's own application. The DB stamps the time; RLS blocks rejected/waitlisted rows. */
export async function saveMyEntryTask(applicationId: string, t: EntryTaskInput): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('applications')
    .update({ entry_task_url: t.url, entry_task_note: t.note || null })
    .eq('id', applicationId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length === 1;
}
