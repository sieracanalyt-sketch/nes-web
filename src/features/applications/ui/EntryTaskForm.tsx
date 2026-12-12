'use client';
import { startTransition, useActionState, useState } from 'react';
import { Button, CharCount, FieldError, inputClass, Label, Success } from '@/shared/ui';
import { submitEntryTask } from '../actions';

export function EntryTaskForm({ initialUrl = '', initialNote = '', submitLabel = 'Enviar mi prueba' }: { initialUrl?: string; initialNote?: string; submitLabel?: string }) {
  const [state, dispatch, pending] = useActionState(submitEntryTask, null);
  const [url, setUrl] = useState(initialUrl);
  const [note, setNote] = useState(initialNote);
  const err = (f: string) => (state && !state.ok && state.error.field === f ? state.error.message : undefined);
  if (state?.ok) return <Success>Prueba recibida. Te leo y te contesto en 48 h.</Success>;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <div>
        <Label htmlFor="url">Enlace a tu prueba</Label>
        <input id="url" name="url" type="url" inputMode="url" required maxLength={2048} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} />
        <FieldError message={err('url')} />
      </div>
      <div>
        <Label htmlFor="note">Qué hiciste, en una frase (opcional)</Label>
        <textarea id="note" name="note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
        <CharCount value={note} max={500} />
        <FieldError message={err('note')} />
      </div>
      <FieldError message={state && !state.ok && !state.error.field ? state.error.message : undefined} />
      <Button type="submit" pending={pending}>{submitLabel}</Button>
    </form>
  );
}
