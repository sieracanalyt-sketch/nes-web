import { describe, expect, it } from 'vitest';
import {
  isMissedWeek,
  memberWeekCount,
  nucleoTarget,
  nucleoWeek,
  qualifiesForComeback,
  weeklyStreak,
  type CheckoutLite,
} from './domain';

const co = (member_id: string, week: number, extra: Partial<CheckoutLite> = {}): CheckoutLite => ({
  id: Math.random().toString(36),
  member_id,
  week,
  created_at: '2027-01-12T10:00:00Z',
  minimal: false,
  counts_double: false,
  ...extra,
});

describe('memberWeekCount', () => {
  it('a minimal check-out never counts', () => {
    expect(memberWeekCount([co('a', 1, { minimal: true }), co('a', 1)], 'a', 1)).toBe(1);
  });
  it('a comeback check-out counts double', () => {
    expect(memberWeekCount([co('a', 2, { counts_double: true })], 'a', 2)).toBe(2);
  });
  it('is capped at 3 even with the bonus', () => {
    const list = [co('a', 2, { counts_double: true }), co('a', 2), co('a', 2)];
    expect(memberWeekCount(list, 'a', 2)).toBe(3);
  });
  it('ignores other weeks and members', () => {
    expect(memberWeekCount([co('a', 1), co('b', 2)], 'a', 2)).toBe(0);
  });
});

describe('comeback rule', () => {
  const base = { missedLastWeek: true, isMinimal: false, countingThisWeekSoFar: 0, comebacksUsed: 0, hoursSinceWeekStart: 10 };
  it('qualifies inside 48 h after a missed week', () => expect(qualifiesForComeback(base)).toBe(true));
  it('not after 48 h', () => expect(qualifiesForComeback({ ...base, hoursSinceWeekStart: 49 })).toBe(false));
  it('not if last week was done', () => expect(qualifiesForComeback({ ...base, missedLastWeek: false })).toBe(false));
  it('only the first counting check-out', () => expect(qualifiesForComeback({ ...base, countingThisWeekSoFar: 1 })).toBe(false));
  it('max 2 per cohort', () => expect(qualifiesForComeback({ ...base, comebacksUsed: 2 })).toBe(false));
  it('never for a minimal check-out', () => expect(qualifiesForComeback({ ...base, isMinimal: true })).toBe(false));
});

describe('missed week', () => {
  it('a wildcard protects the week', () => expect(isMissedWeek(0, true, 3)).toBe(false));
  it('under 3 without a wildcard is a miss', () => expect(isMissedWeek(2, false, 3)).toBe(true));
  it('weeks before joining are not misses', () => expect(isMissedWeek(0, false, 1, 2)).toBe(false));
});

describe('weekly streak', () => {
  it('counts consecutive done weeks and includes this week once done', () => {
    const done = new Set([1, 2, 3, 4]);
    expect(weeklyStreak((w) => done.has(w), 4)).toBe(4);
  });
  it('does not break on the current unfinished week', () => {
    const done = new Set([2, 3]);
    expect(weeklyStreak((w) => done.has(w), 4)).toBe(2);
  });
  it('breaks on a missed week', () => {
    const done = new Set([1, 3]);
    expect(weeklyStreak((w) => done.has(w), 4)).toBe(1);
  });
});

describe('Núcleo bar', () => {
  it('target is 15 for 6 members and drops with a wildcard', () => {
    expect(nucleoTarget(6, 0)).toBe(15);
    expect(nucleoTarget(6, 1)).toBe(13);
  });
  it('keeps the input order (never sorted by count)', () => {
    const members = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bea' }];
    const r = nucleoWeek(members, [co('b', 1), co('b', 1), co('b', 1)], [], 1);
    expect(r.rows.map((x) => x.name)).toEqual(['Ana', 'Bea']);
    expect(r.total).toBe(3);
    expect(r.target).toBe(5);
    expect(r.rows[0].belowMin).toBe(true);
  });
});
