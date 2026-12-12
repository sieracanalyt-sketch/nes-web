import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { loadSignup, StepCard, timeline, Timeline } from '@/features/signup';
import { PRODUCT_NAME } from '@/shared/brand';
import { PublicFooter, PublicHeader } from '@/shared/ui/PublicChrome';
import { PageSkeleton } from '@/shared/ui/Skeleton';

type Props = { searchParams: Promise<{ pago?: string }> };

async function Inscripcion({ searchParams }: Props) {
  const view = await loadSignup();
  if (!view) redirect('/login');
  if (view.step === 'active') redirect('/semana');
  const { pago } = await searchParams;
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-8">
      <div>
        <p className="text-xs text-ink-3">{PRODUCT_NAME} · Tu inscripción</p>
        <h1 className="mt-1 text-xl font-semibold">{view.application?.name ? `Hola, ${view.application.name}` : 'Tu inscripción'}</h1>
        <p className="mt-1 text-sm text-ink-2">Entras en un Núcleo cuando completas estos pasos.</p>
      </div>
      <Timeline items={timeline(view.step)} />
      <StepCard view={view} now={new Date()} paymentReturned={pago === 'ok' && view.payment === null} />
    </main>
  );
}

export default function InscripcionPage(props: Props) {
  return (
    <>
      <PublicHeader
        right={
          <form action="/auth/signout" method="post">
            <button className="text-sm text-ink-3 hover:text-ink">Salir</button>
          </form>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <Inscripcion {...props} />
      </Suspense>
      <PublicFooter />
    </>
  );
}
