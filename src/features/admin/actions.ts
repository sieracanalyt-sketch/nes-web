'use server';
import { revalidatePath } from 'next/cache';
import { weekOf } from '@/features/cohort';
import { requireAdmin } from '@/shared/auth';
import { fail, failFromZod, ok, SAVE_ERROR, type Result } from '@/shared/result';
import {
  ApplicationDecision,
  CohortInput,
  endPairPlan,
  joinedWeekFor,
  ManualPayment,
  MemberPlacement,
  MemberStatus,
  NucleoInput,
  NucleoUpdate,
  PairEnd,
  PairInput,
  validatePair,
} from './inputs';
import * as repo from './repo';

// Every function here is a public POST endpoint: each one checks the admin role itself.
// Shape: (previous state, form) → Result with a short Spanish confirmation.

export type AdminState = Result<string> | null;

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === 'string' ? v : '';
};

async function run(work: () => Promise<Result<string>>): Promise<Result<string>> {
  try {
    const result = await work();
    if (result.ok) revalidatePath('/admin', 'layout');
    return result;
  } catch (e) {
    console.error('[admin]', e);
    return fail(SAVE_ERROR);
  }
}

const DECISION_DONE: Record<string, string> = {
  accepted: 'Aceptado: ya ve el botón de pago.',
  rejected: 'Rechazado.',
  waitlist: 'Pasado a la lista de espera.',
  applied: 'Vuelto a "por revisar".',
};

export async function decideApplication(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = ApplicationDecision.safeParse({ applicationId: field(form, 'applicationId'), status: field(form, 'status') });
  if (!parsed.success) return failFromZod(parsed.error);
  return run(async () =>
    (await repo.setApplicationStatus(parsed.data.applicationId, parsed.data.status))
      ? ok(DECISION_DONE[parsed.data.status])
      : fail('No encuentro esa solicitud.'),
  );
}

export async function markPaidByHand(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = ManualPayment.safeParse({ email: field(form, 'email'), userId: field(form, 'userId'), amountEur: field(form, 'amountEur') });
  if (!parsed.success) return failFromZod(parsed.error);
  return run(async () => {
    await repo.insertManualPayment(parsed.data);
    return ok('Pago apuntado: ya puede hacer el onboarding.');
  });
}

export async function placeInNucleo(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = MemberPlacement.safeParse({ memberId: field(form, 'memberId'), nucleoId: field(form, 'nucleoId') });
  if (!parsed.success) return failFromZod(parsed.error);
  const { memberId, nucleoId } = parsed.data;
  return run(async () => {
    const [target, member, pairs] = await Promise.all([repo.getNucleoCohort(nucleoId), repo.getMemberRow(memberId), repo.activePairsOf(memberId)]);
    if (!target) return fail('Ese Núcleo no existe.');
    if (!member?.onboarded_at) return fail('Primero tiene que terminar el onboarding.');
    if (pairs.some((p) => p.nucleo_id !== nucleoId)) return fail('Tiene un binomio abierto en otro Núcleo: ciérralo primero.');
    const joined = joinedWeekFor(target.cohort.starts_on, target.cohort.weeks, new Date());
    if (!(await repo.placeMember(memberId, nucleoId, joined))) return fail('No encuentro a esa persona.');
    return ok(`Colocado en ${target.nucleo.name} (cuenta desde la semana ${joined}).`);
  });
}

const STATUS_DONE = { active: 'Activo.', observer: 'Pasado a observador.', left: 'Marcado como fuera.' } as const;

export async function changeMemberStatus(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = MemberStatus.safeParse({ memberId: field(form, 'memberId'), status: field(form, 'status') });
  if (!parsed.success) return failFromZod(parsed.error);
  return run(async () =>
    (await repo.setMemberStatus(parsed.data.memberId, parsed.data.status)) ? ok(STATUS_DONE[parsed.data.status]) : fail('No encuentro a esa persona.'),
  );
}

export async function createCohort(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = CohortInput.safeParse({ name: field(form, 'name'), startsOn: field(form, 'startsOn'), weeks: field(form, 'weeks') || '8' });
  if (!parsed.success) return failFromZod(parsed.error);
  return run(async () => {
    await repo.insertCohort(parsed.data);
    return ok(`Cohorte "${parsed.data.name}" creada.`);
  });
}

const nucleoFields = (form: FormData) => ({
  name: field(form, 'name'),
  callWeekday: field(form, 'callWeekday'),
  callTime: field(form, 'callTime'),
  meetUrl: field(form, 'meetUrl'),
  whatsappUrl: field(form, 'whatsappUrl'),
});

export async function createNucleo(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = NucleoInput.safeParse({ cohortId: field(form, 'cohortId'), ...nucleoFields(form) });
  if (!parsed.success) return failFromZod(parsed.error);
  const { cohortId, ...n } = parsed.data;
  return run(async () => {
    await repo.insertNucleo(cohortId, n);
    return ok(`Núcleo "${n.name}" creado.`);
  });
}

export async function editNucleo(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = NucleoUpdate.safeParse({ nucleoId: field(form, 'nucleoId'), week6Call: field(form, 'week6Call'), ...nucleoFields(form) });
  if (!parsed.success) return failFromZod(parsed.error);
  const { nucleoId, ...n } = parsed.data;
  return run(async () => ((await repo.updateNucleo(nucleoId, n)) ? ok('Guardado.') : fail('Ese Núcleo no existe.')));
}

export async function createPair(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const memberIds = form.getAll('memberIds').filter((v): v is string => typeof v === 'string');
  const parsed = PairInput.safeParse({ nucleoId: field(form, 'nucleoId'), memberIds });
  if (!parsed.success) return failFromZod(parsed.error);
  return run(async () => {
    const target = await repo.getNucleoCohort(parsed.data.nucleoId);
    if (!target) return fail('Ese Núcleo no existe.');
    const fromWeek = joinedWeekFor(target.cohort.starts_on, target.cohort.weeks, new Date());
    const ctx = await repo.loadPairContext(parsed.data.nucleoId);
    const problem = validatePair({ ...parsed.data, fromWeek }, ctx.members, ctx.pairs);
    if (problem) return fail(problem);
    await repo.insertPair(parsed.data.nucleoId, parsed.data.memberIds, fromWeek);
    return ok(parsed.data.memberIds.length === 3 ? `Trío creado desde la semana ${fromWeek}.` : `Binomio creado desde la semana ${fromWeek}.`);
  });
}

export async function endPair(_prev: AdminState, form: FormData): Promise<Result<string>> {
  await requireAdmin();
  const parsed = PairEnd.safeParse({ pairId: field(form, 'pairId') });
  if (!parsed.success) return failFromZod(parsed.error);
  return run(async () => {
    const pair = await repo.getPair(parsed.data.pairId);
    if (!pair) return fail('Ese binomio ya no existe.');
    const target = await repo.getNucleoCohort(pair.nucleo_id);
    if (!target) return fail('Ese Núcleo no existe.');
    const plan = endPairPlan(pair, Math.max(1, weekOf(target.cohort.starts_on, new Date())));
    if (plan.kind === 'delete') {
      await repo.deletePair(pair.id);
      return ok('Binomio borrado (no había empezado).');
    }
    await repo.closePair(pair.id, plan.toWeek);
    return ok(`Binomio cerrado: cuenta hasta la semana ${plan.toWeek}.`);
  });
}
