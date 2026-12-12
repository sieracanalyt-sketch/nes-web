import { describe, expect, it } from 'vitest';
import { pickWeek6Call } from './domain';

const a = (sell: boolean, show: boolean, customers = false) => ({
  will_sell_or_pitch: sell,
  has_something_to_show: show,
  talks_to_customers: customers,
});

describe('week-6 call picker', () => {
  it('setters/closers majority → tough-client rehearsal', () => {
    const r = pickWeek6Call([a(true, true), a(true, false), a(true, true), a(true, false), a(false, true), a(false, false)]);
    expect(r.call).toBe('tough_client');
  });
  it('creators with something to show → video review', () => {
    const r = pickWeek6Call([a(false, true), a(false, true), a(true, true), a(false, true), a(false, false), a(false, false)]);
    expect(r.call).toBe('video_review');
  });
  it('pre-product majority → live client', () => {
    const r = pickWeek6Call([a(false, false), a(false, false), a(false, false), a(false, false), a(true, true), a(false, true)]);
    expect(r.call).toBe('live_client');
  });
  it('no majority → video review', () => {
    const r = pickWeek6Call([a(true, false), a(true, false), a(false, true), a(false, true), a(false, false), a(true, true)]);
    expect(r.call).toBe('video_review');
  });
});
