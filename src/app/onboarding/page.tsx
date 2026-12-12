import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { OnboardingForm } from '@/features/onboarding';
import { getMember, getUserId } from '@/shared/auth';

async function Onboarding() {
  if (!(await getUserId())) redirect('/login');
  const member = await getMember();
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <p className="text-xs text-ink-3">NES · Antes de empezar</p>
      <h1 className="mt-1 text-xl font-semibold">3 minutos y estás dentro</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">Con esto fijo la llamada de tu Núcleo y elijo vuestra llamada grande de la semana 6.</p>
      <OnboardingForm defaultName={member?.display_name ?? ''} />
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
