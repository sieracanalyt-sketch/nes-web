import { ADULT_AGE, isEntryTaskLate, type ApplicationStatus, type Occupation } from '@/features/applications';

/** Rows as Asier's back office reads them (service role). */
export type AdminApplication = {
  id: string;
  email: string;
  name: string;
  age: number;
  project: string;
  hours_per_week: number;
  friend_email: string | null;
  status: ApplicationStatus;
  priority_one: boolean | null;
  occupation: Occupation | null;
  source: string | null;
  entry_task_url: string | null;
  entry_task_note: string | null;
  entry_task_at: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type AdminPayment = {
  id: string;
  email: string;
  user_id: string | null;
  amount_cents: number;
  method: 'stripe' | 'manual';
  refunded: boolean;
  created_at: string;
};

export type AdminMember = {
  id: string;
  display_name: string;
  nucleo_id: string | null;
  role: 'member' | 'admin';
  status: 'active' | 'observer' | 'left';
  joined_week: number;
  onboarded_at: string | null;
  phone: string | null;
  exam_dates: string | null;
  slot_votes: string[] | null;
  talks_to_customers: boolean | null;
  has_something_to_show: boolean | null;
  will_sell_or_pitch: boolean | null;
  biggest_fear: string | null;
};

export type AuthUser = { id: string; email: string };

/** Where each person is on the way in. Order = what Asier should look at first. */
export const FUNNEL_STAGES = [
  'to_review',
  'to_place',
  'paid_no_onboarding',
  'accepted_unpaid',
  'no_task',
  'waitlist',
  'rejected',
  'in_nucleo',
] as const;
export type FunnelStage = (typeof FUNNEL_STAGES)[number];

export const FUNNEL_LABELS: Record<FunnelStage, { title: string; hint: string }> = {
  to_review: { title: 'Por revisar', hint: 'Han subido el billete de entrada. Acepta, rechaza o pásalos a la lista de espera.' },
  to_place: { title: 'Para colocar', hint: 'Han pagado y hecho el onboarding. Asígnales Núcleo.' },
  paid_no_onboarding: { title: 'Pagado, sin onboarding', hint: 'Escríbeles si pasan 24 h: sin onboarding no puedo colocarles.' },
  accepted_unpaid: { title: 'Aceptados, sin pagar', hint: 'Ven el botón de pago en su inscripción. Bizum fuera de Stripe: márcalo a mano.' },
  no_task: { title: 'Sin billete de entrada', hint: 'Han aplicado pero no han subido la prueba (48 h).' },
  waitlist: { title: 'Lista de espera', hint: 'Menores de 18 y gente para la siguiente ola.' },
  rejected: { title: 'Rechazados', hint: 'No ven el pago. Puedes cambiar de opinión.' },
  in_nucleo: { title: 'Dentro', hint: 'Ya están en un Núcleo.' },
};

export type Person = {
  key: string;
  email: string;
  name: string;
  stage: FunnelStage;
  application: AdminApplication | null;
  payment: AdminPayment | null; // latest one that wasn't refunded
  refunded: boolean; // had a payment that was refunded and none active
  member: AdminMember | null;
  userId: string | null;
  flags: string[];
};

export type FunnelInput = {
  applications: AdminApplication[];
  payments: AdminPayment[];
  members: AdminMember[];
  users: AuthUser[];
};

/** Pure stage rule; mirrors signup/domain.ts signupStep so Asier sees what the person sees. */
export function funnelStage(f: {
  application: Pick<AdminApplication, 'status' | 'entry_task_url'> | null;
  paid: boolean;
  member: Pick<AdminMember, 'onboarded_at' | 'nucleo_id' | 'role'> | null;
}): FunnelStage {
  const onboarded = Boolean(f.member?.onboarded_at);
  if (onboarded && f.member?.nucleo_id) return 'in_nucleo';
  if (f.paid || f.member?.role === 'admin' || f.member?.nucleo_id) return onboarded ? 'to_place' : 'paid_no_onboarding';
  const a = f.application;
  if (!a) return 'no_task';
  if (a.status === 'rejected') return 'rejected';
  if (a.status === 'waitlist') return 'waitlist';
  if (a.status === 'accepted') return 'accepted_unpaid';
  return a.entry_task_url ? 'to_review' : 'no_task';
}

/** Joins applications, payments, members and logins into one row per person (by email or account id). */
export function buildPeople({ applications, payments, members, users }: FunnelInput): Person[] {
  const emailById = new Map(users.map((u) => [u.id, u.email.toLowerCase()]));
  const idByEmail = new Map(users.map((u) => [u.email.toLowerCase(), u.id]));
  const memberById = new Map(members.map((m) => [m.id, m]));
  const appByEmail = new Map(applications.map((a) => [a.email.toLowerCase(), a]));

  const paymentKey = (p: AdminPayment) => (p.user_id && emailById.get(p.user_id)) || p.email.toLowerCase();
  const paymentsByEmail = new Map<string, AdminPayment[]>();
  for (const p of payments) {
    const k = paymentKey(p);
    paymentsByEmail.set(k, [...(paymentsByEmail.get(k) ?? []), p]);
  }

  const emails = new Set<string>([
    ...appByEmail.keys(),
    ...paymentsByEmail.keys(),
    ...members.flatMap((m) => (emailById.get(m.id) ? [emailById.get(m.id) as string] : [])),
  ]);

  const people: Person[] = [];
  for (const email of emails) {
    const application = appByEmail.get(email) ?? null;
    const userId = idByEmail.get(email) ?? null;
    const member = userId ? (memberById.get(userId) ?? null) : null;
    if (member?.role === 'admin' && !application) continue; // Asier himself
    const all = (paymentsByEmail.get(email) ?? []).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const payment = all.find((p) => !p.refunded) ?? null;
    const stage = funnelStage({ application, paid: payment !== null, member });
    const flags: string[] = [];
    if (payment && !application) flags.push('Pagó sin solicitud');
    if (payment && application?.status === 'rejected') flags.push('Pagó estando rechazado: reembolsa');
    if (application && application.age < ADULT_AGE) flags.push('Menor de 18');
    if (application?.entry_task_at && isEntryTaskLate(new Date(application.created_at), new Date(application.entry_task_at))) {
      flags.push('Billete fuera de plazo');
    }
    if (application?.priority_one === false) flags.push('No es su prioridad nº 1');
    if (member && member.status !== 'active') flags.push(member.status === 'observer' ? 'Observador' : 'Se fue');
    people.push({
      key: email,
      email,
      name: member?.display_name || application?.name || email,
      stage,
      application,
      payment,
      refunded: !payment && all.length > 0,
      member,
      userId,
      flags,
    });
  }
  // Oldest application first inside each stage: first come, first served.
  const since = (p: Person) => p.application?.created_at ?? p.payment?.created_at ?? p.member?.onboarded_at ?? '';
  return people.sort((a, b) => FUNNEL_STAGES.indexOf(a.stage) - FUNNEL_STAGES.indexOf(b.stage) || since(a).localeCompare(since(b)));
}

export function countByStage(people: Person[]): Record<FunnelStage, number> {
  const out = Object.fromEntries(FUNNEL_STAGES.map((s) => [s, 0])) as Record<FunnelStage, number>;
  people.forEach((p) => (out[p.stage] += 1));
  return out;
}

/** wa.me link for a stored E.164 number (+34600111222 → https://wa.me/34600111222). */
export const whatsappLink = (phone: string | null) => (phone ? `https://wa.me/${phone.replace(/^\+/, '')}` : null);
