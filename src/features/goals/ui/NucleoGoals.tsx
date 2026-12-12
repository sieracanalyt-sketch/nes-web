import { Avatar, Card } from '@/shared/ui';
import type { WeeklyGoal } from '../domain';

function LastWeek({ goal }: { goal: WeeklyGoal | undefined }) {
  if (!goal) return <span className="text-ink-3">—</span>;
  if (goal.achieved === true) return <span className="text-ok">sí</span>;
  if (goal.achieved === false) return <span className="text-bad">no</span>;
  return <span className="text-ink-3">sin cerrar</span>;
}

/**
 * Everyone's Monday goal, for the scoreboard at the start of the call (members in name order: never ranked).
 * "Semana pasada" is the yes/no each person gave in their Sunday close.
 */
export function NucleoGoals({ members, goals, week }: { members: { id: string; name: string }[]; goals: WeeklyGoal[]; week: number }) {
  return (
    <Card title="Objetivos del lunes" subtitle={week > 1 ? 'Y si cada uno cumplió el de la semana pasada.' : 'Se escriben en la llamada de arranque.'}>
      <ul className="divide-y divide-line">
        {members.map((m) => {
          const now = goals.find((g) => g.member_id === m.id && g.week === week);
          const last = goals.find((g) => g.member_id === m.id && g.week === week - 1);
          return (
            <li key={m.id} className="flex items-start gap-2 py-2.5 first:pt-0 last:pb-0">
              <Avatar name={m.name} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink">{m.name}</p>
                <p className={`text-sm ${now ? 'text-ink-2' : 'text-ink-3'}`}>{now ? now.action : 'Sin objetivo todavía'}</p>
              </div>
              {week > 1 && (
                <p className="shrink-0 text-xs text-ink-3">
                  Semana pasada: <LastWeek goal={last} />
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
