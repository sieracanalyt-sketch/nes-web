import { z } from 'zod';

export const SundayCloseInput = z
  .object({
    achieved: z.enum(['si', 'no'], { message: 'Contesta sí o no.' }).transform((v) => v === 'si'),
    energy: z.coerce.number().int().min(1, 'Del 1 al 10.').max(10, 'Del 1 al 10.'),
    thanksTo: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
    thanksFor: z.string().trim().max(280, 'Máximo 280 caracteres.').optional().default(''),
    change: z.string().trim().max(280, 'Máximo 280 caracteres.').optional().default(''),
  })
  .strict()
  .refine((v) => !v.thanksTo || v.thanksFor.length > 0, {
    message: 'Di por qué le das las gracias.',
    path: ['thanksFor'],
  });
export type SundayCloseInput = z.infer<typeof SundayCloseInput>;

/** Low energy two weeks running → 1-to-1 with Asier. */
export const LOW_ENERGY = 4;
export const lowEnergyTwoWeeks = (last: number | undefined, prev: number | undefined) =>
  last !== undefined && prev !== undefined && last <= LOW_ENERGY && prev <= LOW_ENERGY;
