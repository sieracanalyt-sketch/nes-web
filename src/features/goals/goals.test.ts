import { describe, expect, it } from 'vitest';
import { GoalInput, needsLearningGoal, vagueWords } from './domain';

const valid = { action: 'Mandar 15 DMs a gimnasios', doneIf: 'Me responden 3', confidence: 60, ifThen: [] };

describe('Monday goal', () => {
  it('needs a number in the action', () => {
    const r = GoalInput.safeParse({ ...valid, action: 'Mandar DMs' });
    expect(r.success).toBe(false);
  });
  it('accepts a valid goal', () => expect(GoalInput.safeParse(valid).success).toBe(true));
  it('rejects 10 000 characters', () => {
    expect(GoalInput.safeParse({ ...valid, action: '1' + 'x'.repeat(10_000) }).success).toBe(false);
  });
  it('max 3 if-then plans and rejects unknown keys', () => {
    const plan = { if: 'a', then: 'b' };
    expect(GoalInput.safeParse({ ...valid, ifThen: [plan, plan, plan, plan] }).success).toBe(false);
    expect(GoalInput.safeParse({ ...valid, memberId: 'x' }).success).toBe(false);
  });
  it('confidence in steps of 10', () => expect(GoalInput.safeParse({ ...valid, confidence: 65 }).success).toBe(false));
  it('flags vague words', () => expect(vagueWords('Subir algo más pronto')).toEqual(['algo', 'pronto']));
  it('two failed weeks → learning goal', () => {
    const g = (achieved: boolean | null) => ({ member_id: 'a', week: 1, action: '1', done_if: '', confidence: 50, if_then: [], achieved });
    expect(needsLearningGoal([g(false), g(false)])).toBe(true);
    expect(needsLearningGoal([g(false), g(true)])).toBe(false);
  });
});
