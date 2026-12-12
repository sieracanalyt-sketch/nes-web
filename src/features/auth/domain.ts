import { z } from 'zod';

export const LoginInput = z
  .object({ email: z.string().trim().toLowerCase().max(254, 'Máximo 254 caracteres.').email('Revisa el email.') })
  .strict();
