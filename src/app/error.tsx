'use client';

import { useEffect } from 'react';
import { Button, LinkButton } from '@/shared/ui';

/** Last-resort error screen. The text the user typed is lost only on this screen, never on a normal form error. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-start gap-4 px-4 py-16">
      <p className="text-xs font-medium uppercase tracking-wider text-ink-3">Algo ha fallado</p>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">No he podido cargar esta página.</h1>
      <p className="text-sm text-ink-2">Prueba otra vez. Si se repite, escríbeme por WhatsApp y dime qué estabas haciendo.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => retry()}>Reintentar</Button>
        <LinkButton href="/" variant="ghost">Ir al inicio</LinkButton>
      </div>
    </main>
  );
}
