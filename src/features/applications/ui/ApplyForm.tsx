'use client';
import Link from 'next/link';
import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { suggestEmail } from '@/shared/email';
import { Button, CharCount, FieldError, inputClass, Label, Success } from '@/shared/ui';
import { apply, type ApplyOutcome } from '../actions';
import { OCCUPATION_LABELS, OCCUPATIONS } from '../domain';

function outcomeMessage(o: ApplyOutcome): string {
  if (o.kind === 'waitlist_minor') {
    return 'Recibido. La cohorte 1 es para mayores de 18: te apunto a la lista de la siguiente y te escribo antes que a nadie.';
  }
  if (o.kind === 'duplicate') {
    return o.linkSent
      ? `Ya tenía tu solicitud. Te he mandado un enlace a ${o.email} para que veas en qué punto estás.`
      : 'Ya tenía tu solicitud con ese email. Entra con tu email para ver en qué punto estás.';
  }
  return o.linkSent
    ? `Recibido. Te acabo de mandar un enlace a ${o.email}: ábrelo y verás tu billete de entrada, una acción real en 48 h.`
    : 'Recibido. Entra con tu email para ver tu billete de entrada: una acción real en 48 h.';
}

/** utm_source/utm_campaign (or ref) from the landing URL, so Asier knows which Reel brought each person. */
function sourceFromUrl(): string {
  const q = new URLSearchParams(window.location.search);
  return [q.get('utm_source') ?? q.get('ref'), q.get('utm_campaign')].filter(Boolean).join('/');
}

export function ApplyForm() {
  const [state, dispatch, pending] = useActionState(apply, null);
  const [email, setEmail] = useState('');
  const [project, setProject] = useState('');
  const source = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (source.current) source.current.value = sourceFromUrl();
  }, []);
  const hint = suggestEmail(email);
  const err = (f: string) => (state && !state.ok && state.error.field === f ? state.error.message : undefined);

  if (state?.ok) {
    return (
      <div className="space-y-3">
        <Success>{outcomeMessage(state.data)}</Success>
        {!state.data.linkSent && state.data.kind !== 'waitlist_minor' && (
          <Link href="/login" className="inline-flex text-sm text-ink-2 underline hover:text-ink">Entrar con mi email</Link>
        )}
      </div>
    );
  }

  return (
    // onSubmit + dispatch (not <form action>) so React doesn't clear the fields when the server says "revisa la edad".
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="source" ref={source} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Nombre</Label>
          <input id="name" name="name" required maxLength={80} autoComplete="given-name" className={inputClass} />
          <FieldError message={err('name')} />
        </div>
        <div>
          <Label htmlFor="age">Edad</Label>
          <input id="age" name="age" type="number" required min={14} max={99} inputMode="numeric" className={inputClass} />
          <FieldError message={err('age')} />
        </div>
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        {hint && (
          <button type="button" onClick={() => setEmail(hint)} className="mt-1 text-xs text-ink-2 underline">
            ¿Querías decir {hint}?
          </button>
        )}
        <FieldError message={err('email')} />
      </div>
      <div>
        <Label htmlFor="project">Cuéntame tu proyecto en 2 frases</Label>
        <textarea id="project" name="project" required rows={3} maxLength={500} value={project} onChange={(e) => setProject(e.target.value)} className={inputClass} />
        <CharCount value={project} max={500} />
        <FieldError message={err('project')} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="occupation">¿A qué te dedicas ahora?</Label>
          <select id="occupation" name="occupation" required defaultValue="" className={inputClass}>
            <option value="" disabled>Elige una</option>
            {OCCUPATIONS.map((o) => (
              <option key={o} value={o}>{OCCUPATION_LABELS[o]}</option>
            ))}
          </select>
          <FieldError message={err('occupation')} />
        </div>
        <div>
          <Label htmlFor="hoursPerWeek">Horas a la semana que le dedicas</Label>
          <input id="hoursPerWeek" name="hoursPerWeek" type="number" required min={1} max={80} inputMode="numeric" className={inputClass} />
          <FieldError message={err('hoursPerWeek')} />
        </div>
      </div>
      <fieldset>
        <legend className="mb-1 text-xs font-medium text-ink-3">¿Este proyecto es tu prioridad nº 1 durante las 8 semanas?</legend>
        <div className="flex gap-2">
          {(['si', 'no'] as const).map((v) => (
            <label key={v} className="cursor-pointer rounded-md border border-line px-4 py-1.5 text-sm text-ink-2 transition-colors hover:border-white/20 has-[:checked]:border-white/40 has-[:checked]:text-ink">
              <input type="radio" name="priorityOne" value={v} required className="sr-only" />
              {v === 'si' ? 'Sí' : 'No'}
            </label>
          ))}
        </div>
        <FieldError message={err('priorityOne')} />
      </fieldset>
      <div>
        <Label htmlFor="friendEmail">¿Entras con un amigo? Su email (opcional)</Label>
        <input id="friendEmail" name="friendEmail" type="email" maxLength={254} className={inputClass} />
        <FieldError message={err('friendEmail')} />
      </div>
      <FieldError message={state && !state.ok && !state.error.field ? state.error.message : undefined} />
      <Button type="submit" pending={pending} className="w-full sm:w-auto">Quiero entrar</Button>
      <p className="text-xs text-ink-3">
        Al enviar aceptas la <Link href="/legal/privacidad" className="underline hover:text-ink">política de privacidad</Link>. Solo uso tus datos para tu plaza.
      </p>
    </form>
  );
}
