'use client';
import { useState, useTransition } from 'react';
import { Button, CharCount, FieldError, inputClass, Success } from '@/shared/ui';
import { react } from '../actions';

export function ReactionForm({ checkoutId }: { checkoutId: string }) {
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <Success>Reacción enviada.</Success>;
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await react({ checkoutId, body });
          if (r.ok) setDone(true);
          else setError(r.error.message);
        });
      }}
    >
      <textarea aria-label="Tu reacción" rows={2} maxLength={280} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Una frase concreta, no «crack»" className={inputClass} />
      <CharCount value={body} max={280} />
      <FieldError message={error ?? undefined} />
      <Button type="submit" pending={pending} disabled={body.trim().length < 15}>Reaccionar</Button>
    </form>
  );
}
