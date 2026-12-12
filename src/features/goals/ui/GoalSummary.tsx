import type { WeeklyGoal } from '../domain';

export function GoalSummary({ goal }: { goal: WeeklyGoal }) {
  return (
    <dl className="space-y-3 text-sm">
      <div>
        <dt className="text-xs text-ink-3">Esta semana voy a</dt>
        <dd className="text-ink">{goal.action}</dd>
      </div>
      <div>
        <dt className="text-xs text-ink-3">Sabré que lo he logrado si</dt>
        <dd className="text-ink-2">{goal.done_if}</dd>
      </div>
      <div>
        <dt className="text-xs text-ink-3">Creo que lo logro al</dt>
        <dd className="text-ink-2">{goal.confidence}%</dd>
      </div>
      {goal.if_then.length > 0 && (
        <div>
          <dt className="text-xs text-ink-3">Si… → entonces…</dt>
          {goal.if_then.map((p, i) => (
            <dd key={i} className="text-ink-2">
              {p.if} → {p.then}
            </dd>
          ))}
        </div>
      )}
      {goal.achieved !== null && (
        <div>
          <dt className="text-xs text-ink-3">Resultado</dt>
          <dd className={goal.achieved ? 'text-ok' : 'text-bad'}>{goal.achieved ? 'Cumplido' : 'No cumplido'}</dd>
        </div>
      )}
    </dl>
  );
}
