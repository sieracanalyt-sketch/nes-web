import { describe, expect, it } from 'vitest';
import { mondayRisks, tallySlots } from './domain';

const m = (id: string, nucleo = 'n1') => ({ id, name: id.toUpperCase(), nucleo_id: nucleo, joined_week: 1, status: 'active' });
const co = (member_id: string, week: number) => ({ id: `${member_id}${week}${Math.random()}`, member_id, week, created_at: '', minimal: false, counts_double: false });

describe('Monday risks', () => {
  it('flags 2 missed weeks and the Núcleo under 60%', () => {
    const r = mondayRisks({ week: 3, members: [m('a'), m('b')], checkouts: [co('b', 1), co('b', 1), co('b', 1), co('b', 2), co('b', 2), co('b', 2)], wildcards: [], energy: [] });
    expect(r.filter((x) => x.kind === 'two_misses').map((x) => x.who)).toEqual(['A']);
    expect(r.some((x) => x.kind === 'nucleo_low')).toBe(false); // 3 of 5 = 60%: not under 60
  });
  it('alarms a Núcleo under 60% two weeks running', () => {
    const r = mondayRisks({ week: 3, members: [m('a'), m('b')], checkouts: [co('b', 1), co('b', 2)], wildcards: [], energy: [] });
    expect(r.some((x) => x.kind === 'nucleo_low')).toBe(true);
  });
  it('a wildcard protects a week', () => {
    const r = mondayRisks({ week: 3, members: [m('a')], checkouts: [], wildcards: [{ member_id: 'a', week: 1 }], energy: [] });
    expect(r.some((x) => x.kind === 'two_misses')).toBe(false);
  });
  it('flags low energy two weeks running', () => {
    const r = mondayRisks({ week: 3, members: [m('a')], checkouts: [], wildcards: [], energy: [{ member_id: 'a', week: 1, energy: 3 }, { member_id: 'a', week: 2, energy: 4 }] });
    expect(r.some((x) => x.kind === 'low_energy')).toBe(true);
  });
  it('nothing before week 3', () => expect(mondayRisks({ week: 2, members: [m('a')], checkouts: [], wildcards: [], energy: [] })).toEqual([]));
});

describe('slot tally', () => {
  it('orders by votes', () => expect(tallySlots([['lun-21', 'mar-21'], ['lun-21']])[0]).toEqual({ slot: 'lun-21', votes: 2 }));
});
