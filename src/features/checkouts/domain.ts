import { z } from 'zod';

/** Rate limit on uploads (storage costs money). Only 3 a week count anyway. */
export const MAX_CHECKOUTS_PER_DAY = 10;
export const MAX_PROOF_BYTES = 10 * 1024 * 1024;
export const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

export const CheckoutInput = z
  .object({
    did: z.string().trim().min(1, 'Cuenta qué has hecho.').max(500, 'Máximo 500 caracteres.'),
    next: z.string().trim().max(500, 'Máximo 500 caracteres.').optional().default(''),
    proofUrl: z
      .string()
      .trim()
      .max(2048, 'Enlace demasiado largo.')
      .optional()
      .default('')
      .refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'El enlace tiene que empezar por https://'),
    minimal: z.boolean(),
  })
  .strict();
export type CheckoutInput = z.infer<typeof CheckoutInput>;

/** A check-out needs proof: a photo or a link (one of them). */
export function proofError(hasFile: boolean, proofUrl: string): string | null {
  if (!hasFile && proofUrl === '') return 'Sube una foto o pega un enlace: sin prueba no cuenta.';
  return null;
}

export function fileError(file: { size: number; type: string }): string | null {
  if (file.size > MAX_PROOF_BYTES) return 'La foto pesa más de 10 MB.';
  if (!PROOF_TYPES.includes(file.type)) return 'Sube una imagen JPG, PNG, WEBP o HEIC.';
  return null;
}

export type Checkout = {
  id: string;
  member_id: string;
  week: number;
  created_at: string;
  did: string;
  next: string | null;
  proof_url: string;
  minimal: boolean;
  counts_double: boolean;
};

export const isStoragePath = (proof: string) => !/^https?:\/\//.test(proof);
