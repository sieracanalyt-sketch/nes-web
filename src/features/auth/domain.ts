import { z } from 'zod';

export const LoginInput = z
  .object({ email: z.string().trim().toLowerCase().max(254, 'Máximo 254 caracteres.').email('Revisa el email.') })
  .strict();

/** Email link landing (/auth/confirm): the one-time token hash from the email template and its type. */
export const EmailLinkInput = z
  .object({
    tokenHash: z.string().min(1).max(512).regex(/^[A-Za-z0-9_-]+$/),
    type: z.enum(['email', 'magiclink', 'signup']),
  })
  .strict();
