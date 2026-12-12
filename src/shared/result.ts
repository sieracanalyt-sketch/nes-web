export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: { field?: string; message: string } };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });

export const fail = (message: string, field?: string): Result<never> => ({
  ok: false,
  error: { message, field },
});

/** Turns a zod error into the first readable Spanish message. */
export function failFromZod(error: {
  issues: { path: PropertyKey[]; message: string }[];
}): Result<never> {
  const first = error.issues[0];
  return fail(first?.message ?? 'Revisa los campos.', first?.path.map(String).join('.'));
}

export const SAVE_ERROR = 'No se ha podido guardar. Inténtalo otra vez.';
