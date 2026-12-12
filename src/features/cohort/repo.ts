import 'server-only';
import { createClient } from '@/shared/supabase/server';
import type { Cohort } from './domain';

export type Nucleo = {
  id: string;
  name: string;
  call_weekday: number;
  call_time: string;
  meet_url: string | null;
  whatsapp_url: string | null;
  week6_call: 'video_review' | 'tough_client' | 'live_client' | null;
};

export type CohortContext = { cohort: Cohort; nucleo: Nucleo };

/** The signed-in member's Núcleo and cohort (RLS limits it to their own). */
export async function getCohortContext(nucleoId: string): Promise<CohortContext | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('nucleos')
    .select('id, name, call_weekday, call_time, meet_url, whatsapp_url, week6_call, cohorts(id, name, starts_on, weeks)')
    .eq('id', nucleoId)
    .maybeSingle();
  if (!data) return null;
  const { cohorts, ...nucleo } = data as unknown as Nucleo & { cohorts: Cohort };
  return { cohort: cohorts, nucleo };
}
