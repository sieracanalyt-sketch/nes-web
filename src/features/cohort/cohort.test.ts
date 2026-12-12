import { describe, expect, it } from 'vitest';
import { isGoalEditable, isSundayCloseOpen, nextCall, openSundayCloseWeek, weekOf, weekStart } from './domain';

// Cohort 1 starts Monday 11 Jan 2027. Madrid is UTC+1 in winter.
const START = '2027-01-11';

describe('weekOf (Europe/Madrid)', () => {
  it('is 0 before the start and 1 on Monday 00:00 Madrid', () => {
    expect(weekOf(START, new Date('2027-01-10T22:59:00Z'))).toBe(0); // Sun 23:59 Madrid
    expect(weekOf(START, new Date('2027-01-10T23:00:00Z'))).toBe(1); // Mon 00:00 Madrid
  });
  it('changes week at Sunday→Monday midnight Madrid, not UTC', () => {
    expect(weekOf(START, new Date('2027-01-17T22:59:00Z'))).toBe(1);
    expect(weekOf(START, new Date('2027-01-17T23:00:00Z'))).toBe(2);
  });
  it('handles the March DST change', () => {
    // 29 Mar 2027 is Monday of week 12; Madrid is UTC+2 from 28 Mar.
    expect(weekOf(START, new Date('2027-03-28T21:59:00Z'))).toBe(11);
    expect(weekOf(START, new Date('2027-03-28T22:00:00Z'))).toBe(12);
  });
  it('weekStart returns Monday 00:00 Madrid', () => {
    expect(weekStart(START, 2).toISOString()).toBe('2027-01-17T23:00:00.000Z');
  });
});

describe('Monday goal window', () => {
  it('is open all of Monday and closed on Tuesday', () => {
    expect(isGoalEditable(START, 2, new Date('2027-01-18T22:30:00Z'))).toBe(true); // Mon 23:30
    expect(isGoalEditable(START, 2, new Date('2027-01-18T23:00:00Z'))).toBe(false); // Tue 00:00
  });
  it('stays open all of week 1 (goal typed during kickoff)', () => {
    expect(isGoalEditable(START, 1, new Date('2027-01-14T20:00:00Z'))).toBe(true);
  });
  it('is closed for a different week', () => {
    expect(isGoalEditable(START, 3, new Date('2027-01-18T10:00:00Z'))).toBe(false);
  });
});

describe('Sunday close window', () => {
  it('opens Sunday 18:00 and closes Monday 12:00 Madrid', () => {
    expect(isSundayCloseOpen(START, 1, new Date('2027-01-17T16:59:00Z'))).toBe(false);
    expect(isSundayCloseOpen(START, 1, new Date('2027-01-17T17:00:00Z'))).toBe(true);
    expect(isSundayCloseOpen(START, 1, new Date('2027-01-18T10:59:00Z'))).toBe(true);
    expect(isSundayCloseOpen(START, 1, new Date('2027-01-18T11:00:00Z'))).toBe(false);
  });
  it('on Monday morning the open close is last week’s', () => {
    expect(openSundayCloseWeek(START, new Date('2027-01-18T08:00:00Z'))).toBe(1);
    expect(openSundayCloseWeek(START, new Date('2027-01-20T08:00:00Z'))).toBeNull();
  });
});

describe('nextCall', () => {
  it('finds the next Monday 21:00 Madrid', () => {
    const at = new Date('2027-01-12T10:00:00Z'); // Tuesday
    expect(nextCall(1, '21:00', at).toISOString()).toBe('2027-01-18T20:00:00.000Z');
  });
  it('returns today if the call is still ahead', () => {
    const at = new Date('2027-01-11T18:00:00Z'); // Monday 19:00 Madrid
    expect(nextCall(1, '21:00:00', at).toISOString()).toBe('2027-01-11T20:00:00.000Z');
  });
});
