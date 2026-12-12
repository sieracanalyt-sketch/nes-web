import { describe, expect, it } from 'vitest';
import { ApplicationInput } from './domain';
import { suggestEmail } from '@/shared/email';

describe('application form', () => {
  it('suggests a fix for email typos', () => {
    expect(suggestEmail('ana@gmial.com')).toBe('ana@gmail.com');
    expect(suggestEmail('ana@gmail.com')).toBeNull();
  });
  it('rejects a 10 000-character project', () => {
    const r = ApplicationInput.safeParse({ name: 'A', email: 'a@b.co', age: 20, project: 'x'.repeat(10_000), hoursPerWeek: 5 });
    expect(r.success).toBe(false);
  });
});
