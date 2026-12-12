import { Avatar, Card, ProgressBar } from '@/shared/ui';
import type { MemberScore } from '../domain';

export function NucleoBar({ rows, total, target, pct, lastWeekTotal }: { rows: MemberScore[]; total: number; target: number; pct: number; lastWeekTotal: number | null }) {
  return (
    <Card title="Meta del Núcleo" right={<span className="text-sm text-ink">{total} de {target} pruebas</span>}>
      <ProgressBar pct={pct} />
      <p className="mt-2 text-xs text-ink-3">
        {lastWeekTotal !== null ? `La semana pasada llegasteis a ${lastWeekTotal}. ` : ''}Mínimo 2 por persona.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2 rounded-md border border-line bg-panel-2 px-2.5 py-2 text-sm">
            <Avatar name={r.name} />
            <span className="truncate text-ink">{r.name}</span>
            <span className={`ml-auto text-xs ${r.wildcard ? 'text-ink-3' : r.belowMin ? 'text-warn' : 'text-ink-2'}`}>
              {r.wildcard ? 'comodín' : `${r.count} pruebas`}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-3">Nunca se ordena a nadie del 1 al 6: solo se ve quién lleva cuántas.</p>
    </Card>
  );
}
