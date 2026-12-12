import { z } from 'zod';
import { weekOf } from '@/features/cohort';
import { activePairFor, type Pair } from '@/features/pairs';

const id = z.string().uuid('Falta elegir a quién.');
const optionalHttps = z
  .string()
  .trim()
  .max(2048, 'Enlace demasiado largo.')
  .refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'El enlace tiene que empezar por https://')
  .transform((v) => (v === '' ? null : v));

export const ApplicationDecision = z
  .object({ applicationId: id, status: z.enum(['accepted', 'rejected', 'waitlist', 'applied'], { message: 'Decisión no válida.' }) })
  .strict();

export const ManualPayment = z
  .object({
    email: z.string().trim().toLowerCase().max(254).email('Email no válido.'),
    userId: z.union([z.string().uuid(), z.literal('')]).optional().default('').transform((v) => v || null),
    amountEur: z.coerce.number().min(0, 'Importe no válido.').max(10000, 'Importe no válido.'),
  })
  .strict()
  .transform(({ amountEur, ...rest }) => ({ ...rest, amountCents: Math.round(amountEur * 100) }));

export const MemberPlacement = z.object({ memberId: id, nucleoId: z.string().uuid('Elige un Núcleo.') }).strict();

export const MemberStatus = z
  .object({ memberId: id, status: z.enum(['active', 'observer', 'left'], { message: 'Estado no válido.' }) })
  .strict();

/** ISO date (yyyy-mm-dd) that falls on a Monday: weeks run Monday to Sunday. */
const monday = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha.')
  .refine((v) => new Date(`${v}T12:00:00Z`).getUTCDay() === 1, 'La cohorte empieza en lunes.');

export const CohortInput = z
  .object({
    name: z.string().trim().min(1, 'Ponle nombre.').max(80, 'Máximo 80 caracteres.'),
    startsOn: monday,
    weeks: z.coerce.number().int().min(1).max(16, 'Máximo 16 semanas.'),
  })
  .strict();

const nucleoFields = {
  name: z.string().trim().min(1, 'Ponle nombre.').max(80, 'Máximo 80 caracteres.'),
  callWeekday: z.coerce.number().int().min(1).max(7, 'Día no válido.'),
  callTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora no válida (HH:MM).'),
  meetUrl: optionalHttps,
  whatsappUrl: optionalHttps,
};

export const NucleoInput = z.object({ cohortId: z.string().uuid('Elige la cohorte.'), ...nucleoFields }).strict();

export const NucleoUpdate = z
  .object({
    nucleoId: z.string().uuid(),
    ...nucleoFields,
    week6Call: z
      .enum(['', 'tough_client', 'video_review', 'live_client'], { message: 'Llamada no válida.' })
      .transform((v) => (v === '' ? null : v)),
  })
  .strict();

export const PairInput = z
  .object({
    nucleoId: z.string().uuid(),
    memberIds: z.array(z.string().uuid()).min(2, 'Elige 2 personas (3 si hace falta un trío).').max(3, 'Máximo 3 personas.'),
  })
  .strict();

export const PairEnd = z.object({ pairId: z.string().uuid() }).strict();

/** Week a member starts counting when placed: the cohort's current week (1 before it starts). */
export function joinedWeekFor(startsOn: string, weeks: number, at: Date): number {
  return Math.min(Math.max(1, weekOf(startsOn, at)), weeks);
}

export type PairMember = { id: string; nucleo_id: string | null; status: string };

/** Pairs are made inside one Núcleo, from active members who aren't in a pair that week. */
export function validatePair(
  input: { nucleoId: string; memberIds: string[]; fromWeek: number },
  members: PairMember[],
  pairs: Pair[],
): string | null {
  const ids = new Set(input.memberIds);
  if (ids.size !== input.memberIds.length) return 'Has elegido a la misma persona dos veces.';
  for (const mid of ids) {
    const m = members.find((x) => x.id === mid);
    if (!m || m.nucleo_id !== input.nucleoId) return 'Todas las personas tienen que ser de este Núcleo.';
    if (m.status !== 'active') return 'Solo se emparejan miembros activos.';
    if (activePairFor(pairs, mid, input.fromWeek)) return 'Alguien ya tiene binomio esa semana: cierra el suyo primero.';
  }
  return null;
}

/** Ending a pair: it counts up to last week. A pair that hasn't lived a full week is simply deleted. */
export function endPairPlan(pair: Pick<Pair, 'from_week'>, currentWeek: number): { kind: 'delete' } | { kind: 'close'; toWeek: number } {
  const toWeek = currentWeek - 1;
  return toWeek < pair.from_week ? { kind: 'delete' } : { kind: 'close', toWeek };
}

/** Which phase a cohort is in, for the back office. */
export function cohortPhase(startsOn: string, weeks: number, at: Date): 'upcoming' | 'running' | 'finished' {
  const w = weekOf(startsOn, at);
  if (w === 0) return 'upcoming';
  return w <= weeks ? 'running' : 'finished';
}
