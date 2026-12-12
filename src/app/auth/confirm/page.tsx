import { Suspense } from 'react';
import { confirmEmailLink } from '@/features/auth';
import { PRODUCT_NAME } from '@/shared/brand';
import { Button, LinkButton } from '@/shared/ui';

type Search = Promise<Record<string, string | string[] | undefined>>;

async function ConfirmForm({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const tokenHash = typeof sp.token_hash === 'string' ? sp.token_hash : '';
  const type = typeof sp.type === 'string' ? sp.type : 'email';
  if (!tokenHash) {
    return (
      <>
        <p className="mb-4 text-sm text-ink-2">Este enlace está incompleto. Pide uno nuevo.</p>
        <LinkButton href="/login">Pedir otro enlace</LinkButton>
      </>
    );
  }
  return (
    <form action={confirmEmailLink}>
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <Button type="submit" className="w-full">Entrar</Button>
    </form>
  );
}

/** Landing page of the email link. One press signs you in on this device. */
export default function ConfirmPage({ searchParams }: { searchParams: Search }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5">
      <p className="text-xs font-medium tracking-wide text-ink-3">{PRODUCT_NAME}</p>
      <h1 className="mt-1 text-xl font-semibold">Último paso</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">Pulsa para entrar en este dispositivo. El enlace sirve una vez y caduca en 1 hora.</p>
      <Suspense fallback={<div className="h-9 rounded-md border border-line bg-panel" />}>
        <ConfirmForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
