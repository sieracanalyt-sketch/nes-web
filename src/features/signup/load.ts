import 'server-only';
import { getMyApplication, type MyApplication } from '@/features/applications';
import { getMyPayment, paymentsOpen, type MyPayment } from '@/features/payments';
import { getMember, getSessionUser, type Member, type SessionUser } from '@/shared/auth';
import { signupStep, type SignupStep } from './domain';

export type SignupView = {
  user: SessionUser;
  application: MyApplication | null;
  payment: MyPayment;
  member: Member | null;
  step: SignupStep;
};

/** Everything the signup page needs, read as the signed-in person (RLS), or null if nobody is signed in. */
export async function loadSignup(): Promise<SignupView | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const [application, payment, member] = await Promise.all([getMyApplication(), getMyPayment(user), getMember()]);
  const step = signupStep(
    {
      application: application ? { status: application.status, entryTaskDone: Boolean(application.entryTaskUrl) } : null,
      paid: payment !== null,
      isAdmin: member?.role === 'admin',
      onboarded: Boolean(member?.onboarded_at),
      hasNucleo: Boolean(member?.nucleo_id),
    },
    paymentsOpen(),
  );
  return { user, application, payment, member, step };
}
