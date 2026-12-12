/**
 * NES counting rules. Pure functions, shared by every screen so the numbers always agree.
 * A member's week counts when they reach 3 counting check-outs (or used a wildcard).
 */
export const WEEKLY_TARGET = 3;
export const MAX_WILDCARDS = 2;
export const MAX_COMEBACKS = 2;
export const COMEBACK_WINDOW_HOURS = 48;
export const NUCLEO_FACTOR = 2.5;
export const MIN_PER_MEMBER = 2;

export type CheckoutLite = {
  id: string;
  member_id: string;
  week: number;
  created_at: string;
  minimal: boolean;
  counts_double: boolean;
};

/** Weekly count for one member: non-minimal check-outs, ×2 for a comeback one, capped at 3. */
export function memberWeekCount(checkouts: CheckoutLite[], memberId: string, week: number): number {
  const raw = checkouts
    .filter((c) => c.member_id === memberId && c.week === week && !c.minimal)
    .reduce((sum, c) => sum + (c.counts_double ? 2 : 1), 0);
  return Math.min(WEEKLY_TARGET, raw);
}

export const weekDone = (count: number, wildcard: boolean) => wildcard || count >= WEEKLY_TARGET;

/** A missed week: under 3 counting check-outs and no wildcard. Week 0 or before joining never counts as missed. */
export function isMissedWeek(count: number, wildcard: boolean, week: number, joinedWeek = 1): boolean {
  return week >= Math.max(1, joinedWeek) && !weekDone(count, wildcard);
}

/**
 * Comeback counts double: the member missed last week, this is their FIRST counting check-out
 * of the new week, it lands within 48 h of Monday 00:00, and they have bonuses left.
 */
export function qualifiesForComeback(input: {
  missedLastWeek: boolean;
  isMinimal: boolean;
  countingThisWeekSoFar: number;
  comebacksUsed: number;
  hoursSinceWeekStart: number;
}): boolean {
  return (
    input.missedLastWeek &&
    !input.isMinimal &&
    input.countingThisWeekSoFar === 0 &&
    input.comebacksUsed < MAX_COMEBACKS &&
    input.hoursSinceWeekStart >= 0 &&
    input.hoursSinceWeekStart <= COMEBACK_WINDOW_HOURS
  );
}

/** Weekly streak: consecutive done weeks ending at the last finished week (current week joins once done). */
export function weeklyStreak(
  doneByWeek: (week: number) => boolean,
  currentWeek: number,
  joinedWeek = 1,
): number {
  let streak = 0;
  let w = doneByWeek(currentWeek) ? currentWeek : currentWeek - 1;
  while (w >= Math.max(1, joinedWeek) && doneByWeek(w)) {
    streak++;
    w--;
  }
  return streak;
}

/** Núcleo weekly target: ceil(2.5 × active members not protected by a wildcard). */
export function nucleoTarget(activeMembers: number, protectedMembers: number): number {
  return Math.ceil(NUCLEO_FACTOR * Math.max(0, activeMembers - protectedMembers));
}

export type MemberScore = { id: string; name: string; count: number; wildcard: boolean; belowMin: boolean };

/**
 * Núcleo bar. Members keep the input order (alphabetical from the repo): NEVER sorted by count,
 * never ranked. Protected members' counts still add to the total.
 */
export function nucleoWeek(
  members: { id: string; name: string }[],
  checkouts: CheckoutLite[],
  wildcards: { member_id: string; week: number }[],
  week: number,
) {
  const rows: MemberScore[] = members.map((m) => {
    const count = memberWeekCount(checkouts, m.id, week);
    const wildcard = wildcards.some((w) => w.member_id === m.id && w.week === week);
    return { id: m.id, name: m.name, count, wildcard, belowMin: !wildcard && count < MIN_PER_MEMBER };
  });
  const total = rows.reduce((s, r) => s + r.count, 0);
  const target = nucleoTarget(rows.length, rows.filter((r) => r.wildcard).length);
  return { rows, total, target, pct: target === 0 ? 100 : Math.min(100, Math.round((total / target) * 100)) };
}
