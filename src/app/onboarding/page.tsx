import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { OnboardingForm } from '@/features/onboarding';
import { canOnboard, loadSignup } from '@/features/signup';
import { PRODUCT_NAME } from '@/shared/brand';

async function Onboarding() {
  const signup = await loadSignup();
  if (!signup) redirect('/login');
  if (!canOnboard(signup.step)) redirect('/inscripcion');
  const name = signup.member?.display_name ?? signup.application?.name ?? '';
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <p className="text-xs text-ink-3">{PRODUCT_NAME} · Antes de empezar</p>
      <h1 className="mt-1 text-xl font-semibold">3 minutos y estás dentro</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">Con esto te meto en el grupo de WhatsApp, fijo la llamada de tu Núcleo y elijo vuestra llamada grande de la semana 6.</p>
      <OnboardingForm defaultName={name} />
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={null}>
      <Onboarding />
    </Suspense>
  );
}
