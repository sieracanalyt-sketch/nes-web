import { describe, expect, it } from 'vitest';
import { buildPeople, countByStage, funnelStage, whatsappLink, type AdminApplication, type AdminMember, type AdminPayment } from './funnel';

const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';
const ADMIN = '99999999-9999-4999-8999-999999999999';

const application = (email: string, over: Partial<AdminApplication> = {}): AdminApplication => ({
  id: `app-${email}`,
  email,
  name: email.split('@')[0],
  age: 22,
  project: 'p',
  hours_per_week: 5,
  friend_email: null,
  status: 'applied',
  priority_one: true,
  occupation: 'student',
  source: null,
  entry_task_url: null,
  entry_task_note: null,
  entry_task_at: null,
  reviewed_at: null,
  created_at: '2027-01-07T10:00:00Z',
  ...over,
});
const payment = (over: Partial<AdminPayment>): AdminPayment => ({
  id: `pay-${Math.random()}`,
  email: 'x@test.dev',
  user_id: null,
  amount_cents: 100,
  method: 'stripe',
  refunded: false,
  created_at: '2027-01-08T10:00:00Z',
  ...over,
});
const member = (id: string, over: Partial<AdminMember> = {}): AdminMember => ({
  id,
  display_name: 'Ana',
  nucleo_id: null,
  role: 'member',
  status: 'active',
  joined_week: 1,
  onboarded_at: null,
  phone: null,
  exam_dates: null,
  slot_votes: [],
  talks_to_customers: null,
  has_something_to_show: null,
  will_sell_or_pitch: null,
  biggest_fear: null,
  ...over,
});

describe('funnel stage', () => {
  const s = (application: Pick<AdminApplication, 'status' | 'entry_task_url'> | null, paid = false, m: Partial<AdminMember> | null = null) =>
    funnelStage({ application, paid, member: m ? { onboarded_at: null, nucleo_id: null, role: 'member', ...m } : null });
  it('follows the way in', () => {
    expect(s({ status: 'applied', entry_task_url: null })).toBe('no_task');
    expect(s({ status: 'applied', entry_task_url: 'https://x.co' })).toBe('to_review');
    expect(s({ status: 'accepted', entry_task_url: 'https://x.co' })).toBe('accepted_unpaid');
    expect(s({ status: 'accepted', entry_task_url: 'https://x.co' }, true)).toBe('paid_no_onboarding');
    expect(s({ status: 'accepted', entry_task_url: 'https://x.co' }, true, { onboarded_at: '2027-01-08' })).toBe('to_place');
    expect(s({ status: 'accepted', entry_task_url: 'https://x.co' }, true, { onboarded_at: '2027-01-08', nucleo_id: 'n1' })).toBe('in_nucleo');
  });
  it('waitlist and rejected stay put unless they paid', () => {
    expect(s({ status: 'waitlist', entry_task_url: null })).toBe('waitlist');
    expect(s({ status: 'rejected', entry_task_url: 'https://x.co' })).toBe('rejected');
    expect(s({ status: 'rejected', entry_task_url: 'https://x.co' }, true)).toBe('paid_no_onboarding');
  });
});

describe('people board', () => {
  it('matches a payment by account id even if Stripe has another email', () => {
    const people = buildPeople({
      applications: [application('ana@test.dev', { status: 'accepted', entry_task_url: 'https://x.co' })],
      payments: [payment({ user_id: U1, email: 'other@pay.dev' })],
      members: [],
      users: [{ id: U1, email: 'ana@test.dev' }],
    });
    expect(people).toHaveLength(1);
    expect(people[0]).toMatchObject({ email: 'ana@test.dev', stage: 'paid_no_onboarding', userId: U1 });
  });
  it('a refunded payment does not count, and is shown as refunded', () => {
    const [p] = buildPeople({
      applications: [application('ana@test.dev', { status: 'accepted' })],
      payments: [payment({ email: 'ana@test.dev', refunded: true })],
      members: [],
      users: [],
    });
    expect(p.stage).toBe('accepted_unpaid');
    expect(p.refunded).toBe(true);
  });
  it('flags payments without application, minors and late tickets; skips the admin', () => {
    const people = buildPeople({
      applications: [
        application('teen@test.dev', { age: 16, status: 'waitlist' }),
        application('late@test.dev', { entry_task_url: 'https://x.co', entry_task_at: '2027-01-10T10:00:00Z' }),
      ],
      payments: [payment({ email: 'stranger@test.dev' })],
      members: [member(ADMIN, { role: 'admin', onboarded_at: '2027-01-01' }), member(U2, { onboarded_at: '2027-01-08', display_name: 'Bea' })],
      users: [
        { id: ADMIN, email: 'asier@test.dev' },
        { id: U2, email: 'stranger@test.dev' },
      ],
    });
    const by = Object.fromEntries(people.map((p) => [p.email, p]));
    expect(by['asier@test.dev']).toBeUndefined();
    expect(by['stranger@test.dev']).toMatchObject({ name: 'Bea', stage: 'to_place' });
    expect(by['stranger@test.dev'].flags).toContain('Pagó sin solicitud');
    expect(by['teen@test.dev'].flags).toContain('Menor de 18');
    expect(by['late@test.dev'].flags).toContain('Billete fuera de plazo');
    expect(people.map((p) => p.stage)).toEqual(['to_review', 'to_place', 'waitlist']); // FUNNEL_STAGES order
    expect(countByStage(people)).toMatchObject({ to_place: 1, to_review: 1, waitlist: 1 });
  });
});

describe('WhatsApp link', () => {
  it('turns +34… into wa.me/34…', () => {
    expect(whatsappLink('+34600112233')).toBe('https://wa.me/34600112233');
    expect(whatsappLink(null)).toBeNull();
  });
});
