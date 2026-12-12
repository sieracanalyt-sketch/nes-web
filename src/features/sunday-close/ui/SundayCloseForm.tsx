'use client';
import { useState, useTransition } from 'react';
import { Button, CharCount, FieldError, inputClass, Label, Success } from '@/shared/ui';
import { saveSundayClose } from '../actions';

export function SundayCloseForm({ mates }: { mates: { id: string; name: string }[] }) {
  const [achieved, setAchieved] = useState<'si' | 'no' | ''>('');
  const [energy, setEnergy] = useState(6);
  const [thanksTo, setThanksTo] = useState('');
  const [thanksFor, setThanksFor] = useState('');
  const [change, setChange] = useState('');
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <Success>Semana cerrada. Mañana toca objetivo nuevo.</Success>;
  const err = (f: string) => (error?.field === f ? error.message : undefined);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveSundayClose({ achieved, energy, thanksTo, thanksFor, change });
          if (r.ok) setDone(true);
          else setError(r.error);
        });
      }}
    >
      <fieldset>
        <legend className="mb-1 text-xs font-medium text-ink-3">¿Cumpliste tu objetivo?</legend>
        <div className="flex gap-2">
          {(['si', 'no'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={achieved === v} onClick={() => setAchieved(v)} className={`rounded-md border px-4 py-1.5 text-sm transition-colors ${achieved === v ? 'border-white/40 text-ink' : 'border-line text-ink-2 hover:border-white/20'}`}>
              {v === 'si' ? 'Sí' : 'No'}
            </button>
          ))}
        </div>
        <FieldError message={err('achieved')} />
      </fieldset>
      <div>
        <Label htmlFor="energy">Tu energía: {energy} de 10</Label>
        <input id="energy" type="range" min={1} max={10} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#5e6ad2]" />
      </div>
      <div className="grid gap-2 sm:grid-cols-[180px_1fr]">
        <div>
          <Label htmlFor="thanksTo">Gracias a</Label>
          <select id="thanksTo" value={thanksTo} onChange={(e) => setThanksTo(e.target.value)} className={inputClass}>
            <option value="">Nadie esta semana</option>
            {mates.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="thanksFor">Por…</Label>
          <input id="thanksFor" maxLength={280} value={thanksFor} onChange={(e) => setThanksFor(e.target.value)} className={inputClass} placeholder="Revisar mi landing el miércoles" />
          <CharCount value={thanksFor} max={280} />
          <FieldError message={err('thanksFor') ?? err('thanksTo')} />
        </div>
      </div>
      <div>
        <Label htmlFor="change">Qué cambio el lunes</Label>
        <input id="change" maxLength={280} value={change} onChange={(e) => setChange(e.target.value)} className={inputClass} />
        <CharCount value={change} max={280} />
      </div>
      <FieldError message={error && !['achieved', 'thanksFor', 'thanksTo'].includes(error.field ?? '') ? error.message : undefined} />
      <Button type="submit" pending={pending}>Cerrar la semana</Button>
    </form>
  );
}
