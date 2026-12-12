'use client';
import { useActionState, useState } from 'react';
import { suggestEmail } from '@/shared/email';
import { Button, FieldError, inputClass, Label, Success } from '@/shared/ui';
import { sendMagicLink } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, null);
  const [email, setEmail] = useState('');
  const hint = suggestEmail(email);
  if (state?.ok) return <Success>Te he mandado un enlace a {state.data}. Caduca en 1 hora. Si no lo ves, mira en spam.</Success>;
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label htmlFor="email">Tu email</Label>
        <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        {hint && (
          <button type="button" onClick={() => setEmail(hint)} className="mt-1 text-xs text-ink-2 underline">
            ¿Querías decir {hint}?
          </button>
        )}
        <FieldError message={state && !state.ok ? state.error.message : undefined} />
      </div>
      <Button pending={pending} type="submit" className="w-full">
        Mandarme el enlace
      </Button>
    </form>
  );
}
