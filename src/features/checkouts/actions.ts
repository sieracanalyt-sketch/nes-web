'use server';
import { revalidatePath } from 'next/cache';
import { loadMemberContext } from '@/features/cohort';
import { fail, failFromZod, ok, SAVE_ERROR, type Result } from '@/shared/result';
import { CheckoutInput, fileError, MAX_CHECKOUTS_PER_DAY, proofError } from './domain';
import { countRecentCheckouts, insertCheckout, uploadProof } from './repo';

export async function createCheckout(_prev: Result<{ double: boolean }> | null, form: FormData): Promise<Result<{ double: boolean }>> {
  const parsed = CheckoutInput.safeParse({
    did: form.get('did') ?? '',
    next: form.get('next') ?? '',
    proofUrl: form.get('proofUrl') ?? '',
    minimal: form.get('minimal') === 'on',
  });
  if (!parsed.success) return failFromZod(parsed.error);

  const raw = form.get('proof');
  const file = raw instanceof File && raw.size > 0 ? raw : null;
  const missing = proofError(Boolean(file), parsed.data.proofUrl);
  if (missing) return fail(missing, 'proof');
  if (file) {
    const bad = fileError(file);
    if (bad) return fail(bad, 'proof');
  }

  const mc = await loadMemberContext();
  if (!mc) return fail('Inicia sesión y espera a que te asigne Núcleo.');
  if (mc.week < 1) return fail('La temporada todavía no ha empezado.');
  if ((await countRecentCheckouts(mc.member.id)) >= MAX_CHECKOUTS_PER_DAY) {
    return fail(`Máximo ${MAX_CHECKOUTS_PER_DAY} check-outs en 24 h. Sube el siguiente mañana.`);
  }

  try {
    const proof = file ? await uploadProof(mc.member.nucleo_id, mc.member.id, file) : parsed.data.proofUrl;
    const saved = await insertCheckout({
      member_id: mc.member.id,
      did: parsed.data.did,
      next: parsed.data.next,
      proof_url: proof,
      minimal: parsed.data.minimal,
    });
    revalidatePath('/semana');
    revalidatePath('/nucleo');
    return ok({ double: saved.counts_double });
  } catch {
    return fail(SAVE_ERROR);
  }
}
