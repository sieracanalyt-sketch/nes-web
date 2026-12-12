import { createHmac, timingSafeEqual } from 'node:crypto';

/** Stripe's own libraries reject events signed more than 5 minutes ago (replay protection). */
export const SIGNATURE_TOLERANCE_SECONDS = 300;

/**
 * Verifies the `Stripe-Signature` header (`t=<unix>,v1=<hex>[,v1=...]`) of a webhook:
 * HMAC-SHA256 of `${t}.${rawBody}` keyed with the endpoint secret (`whsec_...`, used whole).
 * Same algorithm as Stripe's manual verification guide; no Stripe SDK needed.
 */
export function verifyStripeSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!header || !secret) return false;
  let timestamp: string | null = null;
  const signatures: string[] = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('=');
    if (i <= 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === 't') timestamp = value;
    if (key === 'v1') signatures.push(value);
  }
  if (!timestamp || !/^\d{1,12}$/.test(timestamp) || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > SIGNATURE_TOLERANCE_SECONDS) return false;

  const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex'), 'hex');
  return signatures.some((sig) => /^[0-9a-f]{64}$/i.test(sig) && timingSafeEqual(Buffer.from(sig, 'hex'), expected));
}

/** Builds a valid header (tests; scripts/simulate-payment.mjs does the same to fake a payment locally). */
export function signStripePayload(rawBody: string, secret: string, timestamp: number = Math.floor(Date.now() / 1000)): string {
  const sig = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex');
  return `t=${timestamp},v1=${sig}`;
}
