import { Card } from '@/shared/ui';
import type { ProgramWeek } from '../domain';

const KIND_LABEL = { kickoff: 'Arranque', big: 'Grande', normal: 'Normal', demo: 'Final' } as const;

export function ProgramStrip({ weeks, current }: { weeks: ProgramWeek[]; current: number }) {
  return (
    <Card title="La temporada en 8 semanas" subtitle="Las semanas 2, 4 y 8 son iguales para todos. La 6 se elige para tu Núcleo según el formulario.">
      <ol className="flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible lg:grid-cols-8">
        {weeks.map((w) => (
          <li key={w.week} className={`min-w-[140px] snap-start rounded-md border p-2.5 ${w.week === current ? 'border-white/40 bg-panel-2' : 'border-line'} ${w.week < current ? 'opacity-60' : ''}`}>
            <p className="text-[11px] text-ink-3">Semana {w.week} · {KIND_LABEL[w.kind]}</p>
            <p className="mt-0.5 text-sm text-ink">{w.name}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
