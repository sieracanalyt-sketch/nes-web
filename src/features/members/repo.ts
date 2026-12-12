import 'server-only';
import { createClient } from '@/shared/supabase/server';

export type NucleoMember = { id: string; name: string; status: string; joined_week: number };

/** Active members of a Núcleo, alphabetical (never by score). */
export async function listNucleoMembers(nucleoId: string): Promise<NucleoMember[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('members')
    .select('id, display_name, status, joined_week')
    .eq('nucleo_id', nucleoId)
    .eq('status', 'active')
    .order('display_name');
  if (error) throw error;
  return (data ?? []).map((m) => ({ id: m.id, name: m.display_name, status: m.status, joined_week: m.joined_week }));
}
