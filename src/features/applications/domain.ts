import { z } from 'zod';

const TYPO_DOMAINS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'yahoo.con': 'yahoo.com',
  'icloud.con': 'icloud.com',
};

/** "¿Querías decir …@gmail.com?" — returns the fixed address or null. */
export function suggestEmail(email: string): string | null {
  const [user, domain] = email.trim().toLowerCase().split('@');
  if (!user || !domain) return null;
  const fixed = TYPO_DOMAINS[domain];
  return fixed ? `${user}@${fixed}` : null;
}

const email = z.string().trim().toLowerCase().max(254, 'Máximo 254 caracteres.').email('Revisa el email.');

export const ApplicationInput = z
  .object({
    name: z.string().trim().min(1, 'Este campo es obligatorio.').max(80, 'Máximo 80 caracteres.'),
    email,
    age: z.coerce.number().int('Pon tu edad en años.').min(14, 'Revisa tu edad.').max(99, 'Revisa tu edad.'),
    project: z.string().trim().min(1, 'Este campo es obligatorio.').max(500, 'Máximo 500 caracteres.'),
    hoursPerWeek: z.coerce.number().int().min(1, 'Mínimo 1 hora.').max(80, 'Máximo 80 horas.'),
    friendEmail: z.union([email, z.literal('')]).optional().default(''),
  })
  .strict();
export type ApplicationInput = z.infer<typeof ApplicationInput>;

/** Season 1 is 18+ only (decided Dec 11); minors go on the season-2 list. */
export const ADULT_AGE = 18;
