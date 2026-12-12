'use client';
import { useState, useTransition } from 'react';
import { Button, Card, FieldError } from '@/shared/ui';
import { spendWildcard } from '../actions';

export function WildcardCard({ left, usedThisWeek, streak }: { left: number; usedThisWeek: boolean; streak: number }) {
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Card>
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink-2">Comodines</span>
        <span className="text-ink">{left} de 2</span>
      </div>
      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-ink-2">Racha</span>
        <span className="text-ink">{streak} {streak === 1 ? 'semana' : 'semanas'}</span>
      </div>
      {usedThisWeek ? (
        <p className="mt-3 text-xs text-ink-3">Esta semana está protegida con un comodín.</p>
      ) : left > 0 ? (
        <div className="mt-3">
          {confirm ? (
            <div className="flex gap-2">
              <Button
                pending={pending}
                onClick={() =>
                  start(async () => {
                    const r = await spendWildcard();
                    if (!r.ok) setError(r.error.message);
                    setConfirm(false);
                  })
                }
              >
                Sí, usar comodín
              </Button>
              <Button variant="ghost" onClick={() => setConfirm(false)}>Cancelar</Button>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setConfirm(true)}>Usar comodín esta semana</Button>
          )}
          <p className="mt-2 text-xs text-ink-3">Exámenes, enfermedad, viaje: la semana no cuenta como fallo y tu racha sigue.</p>
          <FieldError message={error ?? undefined} />
        </div>
      ) : null}
    </Card>
  );
}
