'use client';
import { useActionState, useState } from 'react';
import { Button, CharCount, FieldError, inputClass, Label, LinkButton, Success } from '@/shared/ui';
import { createCheckout } from '../actions';

export function CheckoutForm() {
  const [state, action, pending] = useActionState(createCheckout, null);
  const [did, setDid] = useState('');
  const [next, setNext] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const err = (f: string) => (state && !state.ok && state.error.field === f ? state.error.message : undefined);

  if (state?.ok) {
    return (
      <div className="space-y-3">
        <Success>
          Check-out guardado.{state.data.double ? ' Vale doble: has vuelto en menos de 48 h.' : ''} Tu binomio tiene 24 h para reaccionar.
        </Success>
        <LinkButton href="/semana">Volver a mi semana</LinkButton>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="proof">Prueba: una foto…</Label>
        <input id="proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-md file:border file:border-line file:bg-panel-2 file:px-3 file:py-1.5 file:text-ink-2" />
      </div>
      <div>
        <Label htmlFor="proofUrl">…o un enlace</Label>
        <input id="proofUrl" name="proofUrl" type="url" inputMode="url" maxLength={2048} value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder="https://" className={inputClass} />
        <FieldError message={err('proof') ?? err('proofUrl')} />
      </div>
      <div>
        <Label htmlFor="did">Qué he hecho</Label>
        <textarea id="did" name="did" rows={3} maxLength={500} required value={did} onChange={(e) => setDid(e.target.value)} className={inputClass} />
        <CharCount value={did} max={500} />
        <FieldError message={err('did')} />
      </div>
      <div>
        <Label htmlFor="next">Qué hago después</Label>
        <textarea id="next" name="next" rows={2} maxLength={500} value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
        <CharCount value={next} max={500} />
      </div>
      <label className="flex items-start gap-2 text-sm text-ink-2">
        <input type="checkbox" name="minimal" className="mt-1" />
        <span>
          Versión mínima de 2 minutos
          <span className="block text-xs text-ink-3">Mantiene tu hilo, pero no suma al marcador.</span>
        </span>
      </label>
      <FieldError message={state && !state.ok && !state.error.field ? state.error.message : undefined} />
      <Button type="submit" pending={pending} className="w-full sm:w-auto">Subir check-out</Button>
    </form>
  );
}
