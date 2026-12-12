'use client';
import { useState, useTransition } from 'react';
import { Button, CharCount, FieldError, inputClass, Label, Success } from '@/shared/ui';
import { saveGoal } from '../actions';
import { vagueWords, type WeeklyGoal } from '../domain';

type Plan = { if: string; then: string };

export function GoalForm({ initial, learningGoal }: { initial: WeeklyGoal | null; learningGoal: boolean }) {
  const [action, setAction] = useState(initial?.action ?? '');
  const [doneIf, setDoneIf] = useState(initial?.done_if ?? '');
  const [confidence, setConfidence] = useState(initial?.confidence ?? 60);
  const [plans, setPlans] = useState<Plan[]>(initial?.if_then ?? []);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const vague = vagueWords(action);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    start(async () => {
      const r = await saveGoal({ action, doneIf, confidence, ifThen: plans });
      if (r.ok) setSaved(true);
      else setError(r.error);
    });
  }

  const err = (f: string) => (error?.field?.startsWith(f) ? error.message : undefined);

  return (
    <form onSubmit={submit} className="space-y-4">
      {learningGoal && (
        <p className="rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn">
          Llevas 2 semanas sin cumplir el mismo objetivo. Esta semana prueba un objetivo de aprendizaje: «Hablar con 3 clientes para entender por qué no compran».
        </p>
      )}
      <div>
        <Label htmlFor="action">Esta semana voy a… (con un número)</Label>
        <input id="action" value={action} maxLength={140} onChange={(e) => setAction(e.target.value)} placeholder="Mandar 15 DMs a dueños de gimnasios" className={inputClass} />
        <CharCount value={action} max={140} />
        {vague.length > 0 && <p className="mt-1 text-xs text-warn">Palabras vagas: {vague.join(', ')}. ¿Cuántos? ¿Cuándo exactamente?</p>}
        <FieldError message={err('action')} />
      </div>
      <div>
        <Label htmlFor="doneIf">Sabré que lo he logrado si…</Label>
        <input id="doneIf" value={doneIf} maxLength={280} onChange={(e) => setDoneIf(e.target.value)} placeholder="Me responden al menos 3" className={inputClass} />
        <CharCount value={doneIf} max={280} />
        <FieldError message={err('doneIf')} />
      </div>
      <div>
        <Label htmlFor="confidence">Creo que lo logro al {confidence}%</Label>
        <input id="confidence" type="range" min={0} max={100} step={10} value={confidence} onChange={(e) => setConfidence(Number(e.target.value))} className="w-full accent-[#5e6ad2]" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium text-ink-3">Lo que más puede impedirlo → qué haré (máx. 3)</p>
        {plans.map((p, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input aria-label={`Si ${i + 1}`} value={p.if} maxLength={140} placeholder="Si el martes a las 18:00 no he empezado…" onChange={(e) => setPlans(plans.map((x, j) => (j === i ? { ...x, if: e.target.value } : x)))} className={inputClass} />
            <input aria-label={`Entonces ${i + 1}`} value={p.then} maxLength={140} placeholder="…mando 5 antes de cenar" onChange={(e) => setPlans(plans.map((x, j) => (j === i ? { ...x, then: e.target.value } : x)))} className={inputClass} />
            <Button type="button" variant="ghost" onClick={() => setPlans(plans.filter((_, j) => j !== i))}>Quitar</Button>
          </div>
        ))}
        {plans.length < 3 && (
          <Button type="button" variant="ghost" onClick={() => setPlans([...plans, { if: '', then: '' }])}>
            + Añadir «si… entonces…»
          </Button>
        )}
        <FieldError message={err('ifThen')} />
      </div>
      <FieldError message={error && !error.field ? error.message : undefined} />
      {saved && <Success>Objetivo guardado. El domingo contestas sí o no.</Success>}
      <Button type="submit" pending={pending}>Guardar objetivo</Button>
    </form>
  );
}
