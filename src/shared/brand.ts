/**
 * Product name and launch copy. The name is being changed (Dec 2026, leading candidate: Vathos):
 * change PRODUCT_NAME here and nowhere else. Every screen, title and email-facing text reads it.
 */
export const PRODUCT_NAME = 'NES';
/** Short line shown next to the name. Set to '' when the new name doesn't need it. */
export const PRODUCT_TAGLINE = 'No Emprendas Solo';

/** The cohort people apply to now ("cohorte", never "temporada"). */
export const LAUNCH = {
  cohortName: 'Cohorte 1',
  startsLabel: '11 de enero',
  paymentsOpenLabel: '7 de enero',
  weeks: 8,
} as const;

/**
 * Legal identity of whoever charges (the titular in Hacienda and Stripe: Asier's father).
 * Kept in env vars so personal data never lands in the repo. Stripe requires the website
 * to show the business registration number (NIF) before it enables Bizum.
 */
export function legalIdentity() {
  return {
    owner: process.env.LEGAL_OWNER_NAME?.trim() ?? '',
    taxId: process.env.LEGAL_TAX_ID?.trim() ?? '',
    address: process.env.LEGAL_ADDRESS?.trim() ?? '',
    email: process.env.CONTACT_EMAIL?.trim() ?? '',
  };
}
