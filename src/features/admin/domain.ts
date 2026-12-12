import { isMissedWeek, memberWeekCount, nucleoWeek, type CheckoutLite } from '@/features/scoring';
import { lowEnergyTwoWeeks } from '@/features/sunday-close';

export type RiskMember = { id: string; name: string; nucleo_id: string | null; joined_week: number; status: string };
export type RiskInput = {
  week: number; // current week: risks look at the last 2 FINISHED weeks
  members: RiskMember[];
  checkouts: CheckoutLite[];
  wildcards: { member_id: string; week: number }[];
  energy: { member_id: string; week: number; energy: number }[];
};

export type Risk = { kind: 'two_misses' | 'low_energy' | 'nucleo_low'; who: string; detail: string; action: string };

/** Monday risk list (spec item 10). One reminder, never more; 2 misses → 1-to-1; no answer → observer. */
export function mondayRisks({ week, members, checkouts, wildcards, energy }: RiskInput): Risk[] {
  const out: Risk[] = [];
  const w1 = week - 1;
  const w2 = week - 2;
  if (w2 < 1) return out;
  const active = members.filter((m) => m.status === 'active');
  for (const m of active) {
    const missed = [w2, w1].every((w) =>
      isMissedWeek(memberWeekCount(checkouts, m.id, w), wildcards.some((x) => x.member_id === m.id && x.week === w), w, m.joined_week),
    );
    if (missed) out.push({ kind: 'two_misses', who: m.name, detail: `Semanas ${w2} y ${w1} por debajo de 3 sin comodín.`, action: 'Llamada 1 a 1. Si no contesta: observador.' });
    const e = (w: number) => energy.find((x) => x.member_id === m.id && x.week === w)?.energy;
    if (lowEnergyTwoWeeks(e(w1), e(w2))) out.push({ kind: 'low_energy', who: m.name, detail: `Energía ${e(w2)} y ${e(w1)}.`, action: 'Llamada 1 a 1 (temas del proyecto; si está mal de verdad: 024).' });
  }
  const byNucleo = new Map<string, RiskMember[]>();
  active.forEach((m) => m.nucleo_id && byNucleo.set(m.nucleo_id, [...(byNucleo.get(m.nucleo_id) ?? []), m]));
  for (const [nid, ms] of byNucleo) {
    const pct = (w: number) => nucleoWeek(ms, checkouts, wildcards, w).pct;
    if (pct(w2) < 60 && pct(w1) < 60) out.push({ kind: 'nucleo_low', who: nid, detail: `${pct(w2)}% y ${pct(w1)}% de la meta.`, action: 'Alarma: revisa la llamada y los binomios de este Núcleo.' });
  }
  return out;
}

/** Tally of slot votes to fix one weekly call per Núcleo before kickoff. */
export function tallySlots(votes: string[][]): { slot: string; votes: number }[] {
  const c = new Map<string, number>();
  votes.flat().forEach((s) => c.set(s, (c.get(s) ?? 0) + 1));
  return [...c.entries()].map(([slot, n]) => ({ slot, votes: n })).sort((a, b) => b.votes - a.votes);
}
