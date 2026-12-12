import { z } from 'zod';

export const WEEK6_CALLS = ['tough_client', 'video_review', 'live_client'] as const;
export type Week6Call = (typeof WEEK6_CALLS)[number];

export type Week6Answers = {
  talks_to_customers: boolean | null;
  has_something_to_show: boolean | null;
  will_sell_or_pitch: boolean | null;
};

/**
 * Picks the Núcleo's week-6 big call from the onboarding answers.
 * Majority = at least 2/3 of the members who answered (4 of 6).
 * Order: sell/pitch → Tough-client rehearsal; something to show → Video review;
 * pre-product → Live client; no majority → Video review.
 */
export function pickWeek6Call(answers: Week6Answers[]): { call: Week6Call; reason: string } {
  const n = answers.length;
  if (n === 0) return { call: 'video_review', reason: 'Sin respuestas todavía.' };
  const need = Math.ceil((2 * n) / 3);
  const sell = answers.filter((a) => a.will_sell_or_pitch).length;
  const show = answers.filter((a) => a.has_something_to_show).length;
  const preProduct = answers.filter((a) => a.has_something_to_show === false).length;
  if (sell >= need) return { call: 'tough_client', reason: `${sell} de ${n} van a vender o presentar.` };
  if (show >= need) return { call: 'video_review', reason: `${show} de ${n} tienen algo que enseñar.` };
  if (preProduct >= need) return { call: 'live_client', reason: `${preProduct} de ${n} están antes del producto.` };
  return { call: 'video_review', reason: 'No hay mayoría: Revisión de vídeo por defecto.' };
}

export const SLOT_OPTIONS = [
  'lun-21', 'mar-21', 'mie-21', 'jue-21', 'dom-19', 'dom-21',
] as const;

export const SLOT_LABELS: Record<(typeof SLOT_OPTIONS)[number], string> = {
  'lun-21': 'Lunes 21:00',
  'mar-21': 'Martes 21:00',
  'mie-21': 'Miércoles 21:00',
  'jue-21': 'Jueves 21:00',
  'dom-19': 'Domingo 19:00',
  'dom-21': 'Domingo 21:00',
};

const yesNo = z.enum(['si', 'no'], { message: 'Elige sí o no.' }).transform((v) => v === 'si');

export const OnboardingInput = z
  .object({
    displayName: z.string().trim().min(1, 'Este campo es obligatorio.').max(80, 'Máximo 80 caracteres.'),
    slots: z
      .array(z.enum(SLOT_OPTIONS))
      .min(2, 'Marca al menos 2 huecos: así es más fácil encontrar uno fijo para todos.')
      .max(6),
    talksToCustomers: yesNo,
    hasSomethingToShow: yesNo,
    willSellOrPitch: yesNo,
    biggestFear: z.enum(['selling', 'showing', 'deciding'], { message: 'Elige una opción.' }),
    consentChatAnalysis: z.boolean(),
    consentCallRecording: z.boolean(),
  })
  .strict();
export type OnboardingInput = z.infer<typeof OnboardingInput>;
