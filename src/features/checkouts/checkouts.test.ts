import { describe, expect, it } from 'vitest';
import { CheckoutInput, fileError, proofError } from './domain';

describe('check-out', () => {
  it('cannot be saved without proof', () => {
    expect(proofError(false, '')).not.toBeNull();
    expect(proofError(true, '')).toBeNull();
    expect(proofError(false, 'https://x.com/a')).toBeNull();
  });
  it('link must be https', () => {
    expect(CheckoutInput.safeParse({ did: 'x', proofUrl: 'javascript:alert(1)', minimal: false }).success).toBe(false);
  });
  it('rejects a 10 000-character text', () => {
    expect(CheckoutInput.safeParse({ did: 'x'.repeat(10_000), minimal: false }).success).toBe(false);
  });
  it('rejects big or non-image files', () => {
    expect(fileError({ size: 11 * 1024 * 1024, type: 'image/png' })).not.toBeNull();
    expect(fileError({ size: 100, type: 'application/pdf' })).not.toBeNull();
    expect(fileError({ size: 100, type: 'image/jpeg' })).toBeNull();
  });
});
