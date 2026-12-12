import 'server-only';
import { createClient } from '@/shared/supabase/server';
import { isStoragePath, type Checkout } from './domain';

const COLS = 'id, member_id, week, created_at, did, next, proof_url, minimal, counts_double';

export async function listCheckouts(memberIds: string[]): Promise<Checkout[]> {
  if (memberIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('checkouts')
    .select(COLS)
    .in('member_id', memberIds)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []) as Checkout[];
}

/** Uploads a proof photo into <nucleo>/<member>/ (storage RLS enforces the folder). Returns the storage path. */
export async function uploadProof(nucleoId: string, memberId: string, file: File): Promise<string> {
  const supabase = await createClient();
  const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
  const path = `${nucleoId}/${memberId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('proofs').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

/** Inserts a check-out. The DB trigger stamps the week and decides the comeback bonus. */
export async function insertCheckout(row: { member_id: string; did: string; next: string; proof_url: string; minimal: boolean }): Promise<Checkout> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('checkouts').insert(row).select(COLS).single();
  if (error) throw error;
  return data as Checkout;
}

/** Short-lived signed URLs for proof photos (bucket is private). */
export async function proofLinks(checkouts: Checkout[]): Promise<Record<string, string>> {
  const paths = checkouts.map((c) => c.proof_url).filter(isStoragePath);
  const out: Record<string, string> = {};
  checkouts.filter((c) => !isStoragePath(c.proof_url)).forEach((c) => (out[c.proof_url] = c.proof_url));
  if (paths.length === 0) return out;
  const supabase = await createClient();
  const { data } = await supabase.storage.from('proofs').createSignedUrls(paths, 3600);
  (data ?? []).forEach((d) => {
    if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  });
  return out;
}

/** For the rate limit: how many check-outs this member posted in the last 24 h. */
export async function countRecentCheckouts(memberId: string): Promise<number> {
  const supabase = await createClient();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error } = await supabase
    .from('checkouts')
    .select('id', { count: 'exact', head: true })
    .eq('member_id', memberId)
    .gte('created_at', since);
  if (error) throw error;
  return count ?? 0;
}
