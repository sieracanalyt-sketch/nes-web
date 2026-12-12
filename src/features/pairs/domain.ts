import { z } from 'zod';

export const REACTION_WINDOW_HOURS = 24;
export const NUDGE_AFTER_HOURS = 48;

export const ReactionInput = z
  .object({
    checkoutId: z.string().uuid(),
    body: z
      .string()
      .trim()
      .min(15, 'Una frase concreta: mínimo 15 caracteres.')
      .max(280, 'Máximo 280 caracteres.'),
  })
  .strict();

export type Pair = { id: string; member_ids: string[]; from_week: number; to_week: number | null };

export function activePairFor(pairs: Pair[], memberId: string, week: number): Pair | null {
  return (
    pairs.find(
      (p) =>
        p.member_ids.includes(memberId) && week >= p.from_week && (p.to_week === null || week <= p.to_week),
    ) ?? null
  );
}

/** Hours left to react (0 when the window is over). */
export function hoursLeftToReact(checkoutCreatedAt: Date, now: Date): number {
  const left = REACTION_WINDOW_HOURS - (now.getTime() - checkoutCreatedAt.getTime()) / 3_600_000;
  return Math.max(0, Math.ceil(left));
}

export const isLateReaction = (checkoutCreatedAt: Date, reactedAt: Date) =>
  reactedAt.getTime() - checkoutCreatedAt.getTime() > REACTION_WINDOW_HOURS * 3_600_000;

/** "Write to them first": partner has had no counting check-out for 48 h (measured from their last one, or the cohort start). */
export function shouldNudge(lastCountingCheckout: Date | null, since: Date, now: Date): boolean {
  const ref = lastCountingCheckout ?? since;
  return now.getTime() - ref.getTime() >= NUDGE_AFTER_HOURS * 3_600_000;
}

/** Pair week counts only if every member of the pair reached 3. */
export const pairWeekCounts = (counts: number[]) => counts.length > 0 && counts.every((c) => c >= 3);
