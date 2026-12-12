import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254, 'Máximo 254 caracteres.').email('Revisa el email.');
const yesNo = z.enum(['si', 'no'], { message: 'Elige sí o no.' }).transform((v) => v === 'si');

export const OCCUPATIONS = ['student', 'employed', 'both', 'full_time', 'other'] as const;
export type Occupation = (typeof OCCUPATIONS)[number];
export const OCCUPATION_LABELS: Record<Occupation, string> = {
  student: 'Estudio',
  employed: 'Trabajo por cuenta ajena',
  both: 'Estudio y trabajo',
  full_time: 'Me dedico a mi proyecto',
  other: 'Otra cosa',
};

/** Where the visit came from (utm_source / utm_campaign / ref on the landing URL): letters, digits, - _ / only. */
export function cleanSource(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toLowerCase().replace(/[^a-z0-9_\-/]/g, '').slice(0, 120);
}

/** Short YC-style application (decided Dec 11). WhatsApp, call slots and exams come after payment, in onboarding. */
export const ApplicationInput = z
  .object({
    name: z.string().trim().min(1, 'Este campo es obligatorio.').max(80, 'Máximo 80 caracteres.'),
    email,
    age: z.coerce.number().int('Pon tu edad en años.').min(14, 'Revisa tu edad.').max(99, 'Revisa tu edad.'),
    project: z.string().trim().min(1, 'Este campo es obligatorio.').max(500, 'Máximo 500 caracteres.'),
    occupation: z.enum(OCCUPATIONS, { message: 'Elige una opción.' }),
    hoursPerWeek: z.coerce.number().int().min(1, 'Mínimo 1 hora.').max(80, 'Máximo 80 horas.'),
    priorityOne: yesNo,
    friendEmail: z.union([email, z.literal('')]).optional().default(''),
    source: z.string().optional().default('').transform(cleanSource),
  })
  .strict();
export type ApplicationInput = z.infer<typeof ApplicationInput>;

/** Cohort 1 is 18+ only (decided Dec 11); 14-17 go on the waitlist for a later cohort. */
export const ADULT_AGE = 18;
export type ApplicationStatus = 'applied' | 'accepted' | 'rejected' | 'waitlist';
export const initialStatus = (age: number): ApplicationStatus => (age < ADULT_AGE ? 'waitlist' : 'applied');

/** The 48 h entry ticket: one real action with proof. No ticket, no place this cohort. Edit the text here. */
export const ENTRY_TASK_HOURS = 48;
export const ENTRY_TASK = {
  title: 'Tu billete de entrada: una acción real en 48 h',
  body: 'Haz una cosa de tu proyecto que hoy no harías y súbeme la prueba. Elige una:',
  options: [
    'Manda 5 mensajes a posibles clientes o usuarios y haz captura.',
    'Publica algo de tu proyecto (landing, post, Reel) y pega el enlace.',
    'Graba 60 segundos explicando tu proyecto y súbelo (Drive, YouTube oculto…).',
  ],
  proofHint: 'Pega un enlace: una captura en Drive, un post, tu web… Puede ser privado si me das acceso.',
} as const;

export function entryTaskDeadline(appliedAt: Date): Date {
  return new Date(appliedAt.getTime() + ENTRY_TASK_HOURS * 3_600_000);
}

/** Whole hours left until the deadline (0 when it's over). */
export function entryTaskHoursLeft(appliedAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((entryTaskDeadline(appliedAt).getTime() - now.getTime()) / 3_600_000));
}

export const isEntryTaskLate = (appliedAt: Date, doneAt: Date) => doneAt > entryTaskDeadline(appliedAt);

export const EntryTaskInput = z
  .object({
    url: z
      .string()
      .trim()
      .min(1, 'Pega el enlace a tu prueba.')
      .max(2048, 'Enlace demasiado largo.')
      .refine((v) => /^https:\/\/\S+$/.test(v), 'El enlace tiene que empezar por https://'),
    note: z.string().trim().max(500, 'Máximo 500 caracteres.').optional().default(''),
  })
  .strict();
export type EntryTaskInput = z.infer<typeof EntryTaskInput>;

/** What the applicant can see of their own application. */
export type MyApplication = {
  id: string;
  name: string;
  age: number;
  status: ApplicationStatus;
  createdAt: string;
  entryTaskUrl: string | null;
  entryTaskNote: string | null;
  entryTaskAt: string | null;
};
