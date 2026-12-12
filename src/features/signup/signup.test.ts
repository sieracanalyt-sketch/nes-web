import { describe, expect, it } from 'vitest';
import { canOnboard, signupStep, timeline, type SignupFacts } from './domain';

const base: SignupFacts = { application: null, paid: false, isAdmin: false, onboarded: false, hasNucleo: false };
const app = (status: 'applied' | 'accepted' | 'rejected' | 'waitlist', entryTaskDone = false) => ({ ...base, application: { status, entryTaskDone } });

describe('signup steps', () => {
  it('walks apply → entry task → review → pay → onboarding → placement → active', () => {
    expect(signupStep(base, true)).toBe('apply');
    expect(signupStep(app('applied'), true)).toBe('entry_task');
    expect(signupStep(app('applied', true), true)).toBe('review');
    expect(signupStep(app('accepted', true), true)).toBe('pay');
    expect(signupStep({ ...app('accepted', true), paid: true }, true)).toBe('onboarding');
    expect(signupStep({ ...app('accepted', true), paid: true, onboarded: true }, true)).toBe('placement');
    expect(signupStep({ ...app('accepted', true), paid: true, onboarded: true, hasNucleo: true }, true)).toBe('active');
  });
  it('accepted but payments closed waits for Jan 7', () => {
    expect(signupStep(app('accepted', true), false)).toBe('payments_closed');
  });
  it('rejected and waitlisted people never see the pay button', () => {
    expect(signupStep(app('rejected', true), true)).toBe('rejected');
    expect(signupStep(app('waitlist'), true)).toBe('waitlist');
  });
  it('onboarding opens only after paying (or for the admin)', () => {
    expect(canOnboard(signupStep(app('accepted', true), true))).toBe(false);
    expect(canOnboard(signupStep({ ...base, isAdmin: true }, true))).toBe(true);
    expect(canOnboard(signupStep({ ...app('accepted'), paid: true }, true))).toBe(true);
  });
  it('timeline marks earlier steps done and the current one', () => {
    const t = timeline('pay');
    expect(t.filter((i) => i.state === 'done')).toHaveLength(3);
    expect(t.find((i) => i.state === 'current')?.label).toBe('Pago');
  });
});
