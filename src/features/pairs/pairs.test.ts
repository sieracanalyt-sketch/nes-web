import { describe, expect, it } from 'vitest';
import { activePairFor, hoursLeftToReact, isLateReaction, pairWeekCounts, ReactionInput, shouldNudge } from './domain';

describe('pairs', () => {
  const pairs = [
    { id: 'p1', member_ids: ['a', 'b'], from_week: 1, to_week: 4 },
    { id: 'p2', member_ids: ['a', 'c'], from_week: 5, to_week: null },
  ];
  it('rotates in week 5', () => {
    expect(activePairFor(pairs, 'a', 4)?.id).toBe('p1');
    expect(activePairFor(pairs, 'a', 5)?.id).toBe('p2');
  });
  it('24 h reaction window', () => {
    const at = new Date('2027-01-12T10:00:00Z');
    expect(hoursLeftToReact(at, new Date("2027-01-12T23:00:00Z"))).toBe(11);
    expect(hoursLeftToReact(at, new Date('2027-01-13T11:00:00Z'))).toBe(0);
    expect(isLateReaction(at, new Date('2027-01-13T10:30:00Z'))).toBe(true);
  });
  it('nudges after 48 h without a counting check-out', () => {
    const last = new Date('2027-01-12T10:00:00Z');
    expect(shouldNudge(last, last, new Date('2027-01-14T09:00:00Z'))).toBe(false);
    expect(shouldNudge(last, last, new Date('2027-01-14T10:00:00Z'))).toBe(true);
  });
  it('pair week counts only if both reach 3', () => {
    expect(pairWeekCounts([3, 3])).toBe(true);
    expect(pairWeekCounts([3, 2])).toBe(false);
  });
  it('reaction needs a real sentence', () => {
    expect(ReactionInput.safeParse({ checkoutId: crypto.randomUUID(), body: 'crack' }).success).toBe(false);
    expect(ReactionInput.safeParse({ checkoutId: crypto.randomUUID(), body: 'x'.repeat(10_000) }).success).toBe(false);
  });
});
