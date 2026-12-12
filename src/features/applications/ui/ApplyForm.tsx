'use client';
import { useActionState, useState } from 'react';
import { suggestEmail } from '@/shared/email';
import { Button, CharCount, FieldError, inputClass, Label, Success } from '@/shared/ui';
import { apply } from '../actions';

const MESSAGES = {
  accepted: 'Recibido. En 48 h te mando tu tarea de entrada: una acción pequeña con prueba. Sin tarea no hay plaza esta temporada.',
  waitlist_minor: 'Recibido. La temporada 1 es para mayores de 18; te apunto a la lista de la temporada 2 y te escribo antes que a nadie.',
  duplicate: 'Ya tenía tu solicitud con ese email. Te escribo pronto.',
};

export function ApplyForm() {
  const [state, action, pending] = useActionState(apply, null);
  const [email, setEmail] = useState('');
  const [project, setProject] = useState('');
  const hint = suggestEmail(email);
  const err = (f: string) => (state && !state.ok && state.error.field === f ? state.error.message : undefined);
  if (state?.ok) return <Success>{MESSAGES[state.data]}</Success>;
  return (
    <form action={action} className="space-y-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Nombre</Label>
          <input id="name" name="name" required maxLength={80} className={inputClass} />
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
        <input id="email" name="email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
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
          <Label htmlFor="hoursPerWeek">Horas a la semana que le dedicas</Label>
          <input id="hoursPerWeek" name="hoursPerWeek" type="number" required min={1} max={80} inputMode="numeric" className={inputClass} />
          <FieldError message={err('hoursPerWeek')} />
        </div>
        <div>
          <Label htmlFor="friendEmail">¿Entras con un amigo? Su email (opcional)</Label>
          <input id="friendEmail" name="friendEmail" type="email" maxLength={254} className={inputClass} />
          <FieldError message={err('friendEmail')} />
        </div>
      </div>
      <FieldError message={state && !state.ok && !state.error.field ? state.error.message : undefined} />
      <Button type="submit" pending={pending} className="w-full sm:w-auto">Quiero entrar</Button>
    </form>
  );
}
