import { z } from 'zod';

export const IfThen = z
  .object({
    if: z.string().trim().min(1, 'Completa el «si…».').max(140, 'Máximo 140 caracteres.'),
    then: z.string().trim().min(1, 'Completa el «entonces…».').max(140, 'Máximo 140 caracteres.'),
  })
  .strict();

export const GoalInput = z
  .object({
    action: z
      .string()
      .trim()
      .min(1, 'Este campo es obligatorio.')
      .max(140, 'Máximo 140 caracteres.')
      .regex(/\d/, 'Pon un número: «mandar 15 DMs», no «mandar DMs».'),
    doneIf: z.string().trim().min(1, 'Este campo es obligatorio.').max(280, 'Máximo 280 caracteres.'),
    confidence: z.coerce
      .number()
      .int()
      .min(0)
      .max(100)
      .refine((n) => n % 10 === 0, 'Elige un valor de 10 en 10.'),
    ifThen: z.array(IfThen).max(3, 'Máximo 3 planes «si… entonces…».'),
  })
  .strict();
export type GoalInput = z.infer<typeof GoalInput>;

export type WeeklyGoal = {
  member_id: string;
  week: number;
  action: string;
  done_if: string;
  confidence: number;
  if_then: { if: string; then: string }[];
  achieved: boolean | null;
};

/** Words the captain cuts: a goal built on them can't be checked yes/no. */
const VAGUE = ['bastante', 'mucho', 'algo', 'pronto', 'intentar', 'algunos', 'algunas', 'más o menos'];
export function vagueWords(text: string): string[] {
  const lower = text.toLowerCase();
  return VAGUE.filter((w) => new RegExp(`(^|\\s)${w}(\\s|$|[.,])`).test(lower));
}

/** Double goal rule: 2 weeks failing the same goal → next week is a learning goal. */
export function needsLearningGoal(lastTwo: (WeeklyGoal | undefined)[]): boolean {
  return lastTwo.length === 2 && lastTwo.every((g) => g?.achieved === false);
}
