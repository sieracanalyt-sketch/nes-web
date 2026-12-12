import type { ApplicationStatus } from '@/features/applications';

/**
 * Where a signed-in person is on the way in:
 * apply → 48 h entry task → Asier reads it → pay → onboarding → placed in a Núcleo → active.
 */
export type SignupStep =
  | 'apply'
  | 'entry_task'
  | 'review'
  | 'rejected'
  | 'waitlist'
  | 'pay'
  | 'payments_closed'
  | 'onboarding'
  | 'placement'
  | 'active';

export type SignupFacts = {
  application: { status: ApplicationStatus; entryTaskDone: boolean } | null;
  paid: boolean;
  isAdmin: boolean;
  onboarded: boolean;
  hasNucleo: boolean;
};

export function signupStep(f: SignupFacts, paymentsOpen: boolean): SignupStep {
  if (f.onboarded && f.hasNucleo) return 'active';
  // A payment (or being Asier, or being placed by hand) beats the application status.
  if (f.paid || f.isAdmin || f.hasNucleo) return f.onboarded ? 'placement' : 'onboarding';
  const a = f.application;
  if (!a) return 'apply';
  if (a.status === 'rejected') return 'rejected';
  if (a.status === 'waitlist') return 'waitlist';
  if (a.status === 'accepted') return paymentsOpen ? 'pay' : 'payments_closed';
  return a.entryTaskDone ? 'review' : 'entry_task';
}

/** Onboarding (WhatsApp, call slots, exams) opens after payment, and stays editable afterwards. */
export const canOnboard = (step: SignupStep) => step === 'onboarding' || step === 'placement' || step === 'active';

export const TIMELINE = ['Solicitud', 'Billete de entrada', 'Te leo', 'Pago', 'Onboarding', 'Tu Núcleo'] as const;

const POSITION: Record<SignupStep, number> = {
  apply: 0,
  entry_task: 1,
  review: 2,
  rejected: 2,
  waitlist: 2,
  pay: 3,
  payments_closed: 3,
  onboarding: 4,
  placement: 5,
  active: 6,
};

export type TimelineItem = { label: string; state: 'done' | 'current' | 'todo' };

export function timeline(step: SignupStep): TimelineItem[] {
  const at = POSITION[step];
  return TIMELINE.map((label, i) => ({ label, state: i < at ? 'done' : i === at ? 'current' : 'todo' }));
}
