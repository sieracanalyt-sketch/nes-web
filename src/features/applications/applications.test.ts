import { describe, expect, it } from 'vitest';
import { suggestEmail } from '@/shared/email';
import { ApplicationInput, cleanSource, EntryTaskInput, entryTaskHoursLeft, initialStatus, isEntryTaskLate } from './domain';

const valid = {
  name: 'Ana',
  email: 'Ana@Test.dev',
  age: '20',
  project: 'App para reservar pistas de pádel',
  occupation: 'student',
  hoursPerWeek: '6',
  priorityOne: 'si',
  friendEmail: '',
  source: 'IG_reel-01',
};

describe('application form', () => {
  it('suggests a fix for email typos', () => {
    expect(suggestEmail('ana@gmial.com')).toBe('ana@gmail.com');
    expect(suggestEmail('ana@gmail.com')).toBeNull();
  });
  it('accepts a complete application and normalizes it', () => {
    const r = ApplicationInput.safeParse(valid);
    expect(r.success && r.data).toMatchObject({ email: 'ana@test.dev', age: 20, hoursPerWeek: 6, priorityOne: true, source: 'ig_reel-01' });
  });
  it('rejects a 10 000-character project with a message on that field', () => {
    const r = ApplicationInput.safeParse({ ...valid, project: 'x'.repeat(10_000) });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['project']);
    expect(r.error?.issues[0]?.message).toBe('Máximo 500 caracteres.');
  });
  it('rejects empty required fields and unknown keys', () => {
    expect(ApplicationInput.safeParse({ ...valid, name: '   ' }).success).toBe(false);
    expect(ApplicationInput.safeParse({ ...valid, priorityOne: '' }).success).toBe(false);
    expect(ApplicationInput.safeParse({ ...valid, status: 'accepted' }).success).toBe(false);
  });
  it('under 18 goes straight to the waitlist (cohort 1 is 18+)', () => {
    expect(initialStatus(17)).toBe('waitlist');
    expect(initialStatus(18)).toBe('applied');
  });
  it('cleans the traffic source', () => {
    expect(cleanSource('TikTok <script>')).toBe('tiktokscript');
    expect(cleanSource(42)).toBe('');
    expect(cleanSource('x'.repeat(300))).toHaveLength(120);
  });
});

describe('48 h entry task', () => {
  const applied = new Date('2027-01-07T10:00:00Z');
  it('counts the hours left and spots late tickets', () => {
    expect(entryTaskHoursLeft(applied, new Date('2027-01-07T12:00:00Z'))).toBe(46);
    expect(entryTaskHoursLeft(applied, new Date('2027-01-10T12:00:00Z'))).toBe(0);
    expect(isEntryTaskLate(applied, new Date('2027-01-09T09:59:00Z'))).toBe(false);
    expect(isEntryTaskLate(applied, new Date('2027-01-09T10:01:00Z'))).toBe(true);
  });
  it('needs an https link to the proof', () => {
    expect(EntryTaskInput.safeParse({ url: 'https://drive.google.com/x', note: '' }).success).toBe(true);
    expect(EntryTaskInput.safeParse({ url: 'http://example.com', note: '' }).success).toBe(false);
    expect(EntryTaskInput.safeParse({ url: 'javascript:alert(1)', note: '' }).success).toBe(false);
    expect(EntryTaskInput.safeParse({ url: 'https://x.co', note: 'n'.repeat(501) }).success).toBe(false);
  });
});
