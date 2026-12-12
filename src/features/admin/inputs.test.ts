import { describe, expect, it } from 'vitest';
import { CohortInput, cohortPhase, endPairPlan, joinedWeekFor, ManualPayment, NucleoUpdate, validatePair } from './inputs';

const N = '11111111-1111-4111-8111-111111111111';
const [A, B, C, D] = ['a', 'b', 'c', 'd'].map((x) => `${x.repeat(8)}-aaaa-4aaa-8aaa-${x.repeat(12)}`);
const members = [A, B, C, D].map((id) => ({ id, nucleo_id: N, status: 'active' }));

describe('cohort form', () => {
  it('starts on a Monday', () => {
    expect(CohortInput.safeParse({ name: 'Cohorte 1', startsOn: '2027-01-11', weeks: '8' }).success).toBe(true);
    const sunday = CohortInput.safeParse({ name: 'Cohorte 1', startsOn: '2027-01-10', weeks: '8' });
    expect(sunday.error?.issues[0]?.message).toBe('La cohorte empieza en lunes.');
  });
  it('knows if a cohort is upcoming, running or finished', () => {
    expect(cohortPhase('2027-01-11', 8, new Date('2027-01-10T12:00:00Z'))).toBe('upcoming');
    expect(cohortPhase('2027-01-11', 8, new Date('2027-01-11T00:30:00+01:00'))).toBe('running');
    expect(cohortPhase('2027-01-11', 8, new Date('2027-03-08T12:00:00Z'))).toBe('finished');
  });
});

describe('placing members', () => {
  it('counts from the current week, week 1 before the start, never past the end', () => {
    expect(joinedWeekFor('2027-01-11', 8, new Date('2027-01-05T12:00:00Z'))).toBe(1);
    expect(joinedWeekFor('2027-01-11', 8, new Date('2027-01-27T12:00:00Z'))).toBe(3);
    expect(joinedWeekFor('2027-01-11', 8, new Date('2027-06-01T12:00:00Z'))).toBe(8);
  });
});

describe('pairs', () => {
  it('makes a pair or a trio from free active members of the Núcleo', () => {
    expect(validatePair({ nucleoId: N, memberIds: [A, B], fromWeek: 1 }, members, [])).toBeNull();
    expect(validatePair({ nucleoId: N, memberIds: [A, B, C], fromWeek: 1 }, members, [])).toBeNull();
  });
  it('refuses duplicates, outsiders, observers and people already paired that week', () => {
    expect(validatePair({ nucleoId: N, memberIds: [A, A], fromWeek: 1 }, members, [])).toMatch(/dos veces/);
    expect(validatePair({ nucleoId: N, memberIds: [A, B], fromWeek: 1 }, [members[0], { ...members[1], nucleo_id: 'other' }], [])).toMatch(/este Núcleo/);
    expect(validatePair({ nucleoId: N, memberIds: [A, B], fromWeek: 1 }, [members[0], { ...members[1], status: 'observer' }], [])).toMatch(/activos/);
    const open = [{ id: 'p1', member_ids: [B, C], from_week: 1, to_week: null }];
    expect(validatePair({ nucleoId: N, memberIds: [A, B], fromWeek: 3 }, members, open)).toMatch(/ya tiene binomio/);
    const closed = [{ id: 'p1', member_ids: [B, C], from_week: 1, to_week: 4 }];
    expect(validatePair({ nucleoId: N, memberIds: [A, B], fromWeek: 5 }, members, closed)).toBeNull();
  });
  it('ending a pair keeps the weeks it lived; a pair that never ran is deleted', () => {
    expect(endPairPlan({ from_week: 1 }, 5)).toEqual({ kind: 'close', toWeek: 4 });
    expect(endPairPlan({ from_week: 5 }, 5)).toEqual({ kind: 'delete' });
    expect(endPairPlan({ from_week: 1 }, 1)).toEqual({ kind: 'delete' });
  });
});

describe('other admin forms', () => {
  it('stores manual payments in cents', () => {
    const r = ManualPayment.safeParse({ email: 'Ana@Test.dev', userId: '', amountEur: '1' });
    expect(r.success && r.data).toEqual({ email: 'ana@test.dev', userId: null, amountCents: 100 });
  });
  it('Núcleo links must be https; empty clears them', () => {
    const base = { nucleoId: N, name: 'Núcleo Lunes', callWeekday: '1', callTime: '21:00', week6Call: '' };
    const ok = NucleoUpdate.safeParse({ ...base, meetUrl: 'https://meet.google.com/abc', whatsappUrl: '' });
    expect(ok.success && ok.data).toMatchObject({ meetUrl: 'https://meet.google.com/abc', whatsappUrl: null, week6Call: null });
    expect(NucleoUpdate.safeParse({ ...base, meetUrl: 'http://meet.google.com/abc', whatsappUrl: '' }).success).toBe(false);
    expect(NucleoUpdate.safeParse({ ...base, meetUrl: '', whatsappUrl: '', callTime: '25:00' }).success).toBe(false);
  });
});
