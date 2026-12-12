import { Suspense } from 'react';
import { LoginForm } from '@/features/auth';
import { PRODUCT_NAME } from '@/shared/brand';

async function LinkError({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { error } = await searchParams;
  if (error !== 'link') return null;
  return (
    <p role="alert" className="mb-4 rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-warn">
      Ese enlace ya se usó o ha caducado. Pide uno nuevo aquí abajo.
    </p>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5">
      <p className="text-xs font-medium tracking-wide text-ink-3">{PRODUCT_NAME}</p>
      <h1 className="mt-1 text-xl font-semibold">Entra en tu Núcleo</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">Sin contraseña: te mando un enlace al email.</p>
      <Suspense fallback={null}>
        <LinkError searchParams={searchParams} />
      </Suspense>
      <LoginForm />
    </main>
  );
}
