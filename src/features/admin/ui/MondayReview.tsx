import Link from 'next/link';
import { WEEK6_NAMES } from '@/features/calls';
import { weekOf } from '@/features/cohort';
import { pickWeek6Call } from '@/features/onboarding';
import { nucleoWeek } from '@/features/scoring';
import { Card, ProgressBar } from '@/shared/ui';
import { mondayRisks } from '../domain';
import { cohortPhase } from '../inputs';
import type { loadAdminData } from '../repo';
import { Badge, fmtDay } from './AdminTabs';

type Data = Awaited<ReturnType<typeof loadAdminData>>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Monday review: per running cohort, who needs a 1-to-1 and how each Núcleo is doing this week. */
export function MondayReview({ data, now, unplaced }: { data: Data; now: Date; unplaced: number }) {
  const members = data.members.map((m) => ({ ...m, name: m.display_name }));
  const running = data.cohorts.filter((c) => cohortPhase(c.starts_on, c.weeks, now) === 'running');
  const upcoming = data.cohorts.filter((c) => cohortPhase(c.starts_on, c.weeks, now) === 'upcoming');

  return (
    <div className="space-y-4">
      {unplaced > 0 && (
        <Link href="/admin/inscripciones#to_place" className="card block rounded-lg border border-warn/40 bg-panel px-4 py-3 text-sm text-warn">
          {unplaced} {unplaced === 1 ? 'persona ha' : 'personas han'} pagado y hecho el onboarding sin Núcleo. Colócalas →
        </Link>
      )}

      {data.cohorts.length === 0 && (
        <Card title="Sin cohortes">
          <p className="text-sm text-ink-2">
            Crea la primera cohorte y sus Núcleos en <Link href="/admin/nucleos" className="text-accent hover:underline">Núcleos</Link>.
          </p>
        </Card>
      )}

      {upcoming.map((c) => (
        <p key={c.id} className="text-sm text-ink-3">
          {c.name}: empieza el {fmtDay(c.starts_on)} · {plural(data.nucleos.filter((n) => n.cohort_id === c.id).length, 'Núcleo preparado', 'Núcleos preparados')}.
        </p>
      ))}

      {running.map((cohort) => {
        const week = weekOf(cohort.starts_on, now);
        const nucleos = data.nucleos.filter((n) => n.cohort_id === cohort.id);
        const ids = new Set(nucleos.map((n) => n.id));
        const inCohort = members.filter((m) => m.nucleo_id && ids.has(m.nucleo_id));
        const risks = mondayRisks({ week, members: inCohort, checkouts: data.checkouts, wildcards: data.wildcards, energy: data.closes });
        const nucleoName = Object.fromEntries(nucleos.map((n) => [n.id, n.name]));
        return (
          <section key={cohort.id} className="space-y-3">
            <header className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-base font-semibold text-ink">{cohort.name}</h2>
              <Badge tone="ok">Semana {week} de {cohort.weeks}</Badge>
            </header>

            <Card title="Riesgos" subtitle="Un recordatorio, nunca más. 2 semanas sin llegar sin avisar → 1 a 1. Sin respuesta → observador.">
              {risks.length === 0 ? (
                <p className="text-sm text-ink-3">{week < 3 ? 'Los riesgos salen desde la semana 3.' : 'Nada esta semana.'}</p>
              ) : (
                <ul className="divide-y divide-line">
                  {risks.map((r, i) => (
                    <li key={i} className="py-2 text-sm">
                      <span className="text-ink">{r.kind === 'nucleo_low' ? `Núcleo ${nucleoName[r.who] ?? r.who}` : r.who}</span>
                      <span className="text-ink-3"> · {r.detail}</span>
                      <p className="text-xs text-warn">{r.action}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
              {nucleos.map((n) => {
                const ms = inCohort.filter((m) => m.nucleo_id === n.id && m.status === 'active');
                const bar = nucleoWeek(ms, data.checkouts, data.wildcards, week);
                const pick = pickWeek6Call(ms);
                return (
                  <Card key={n.id} title={n.name} subtitle={`${ms.length} activos`}>
                    <div className="mb-1 flex justify-between text-xs text-ink-3">
                      <span>Meta semana {week}</span>
                      <span>{bar.total} de {bar.target}</span>
                    </div>
                    <ProgressBar pct={bar.pct} />
                    <p className="mt-3 text-xs text-ink-3">Por debajo de 3 esta semana</p>
                    <p className="text-sm text-ink-2">{bar.rows.filter((r) => r.belowMin).map((r) => r.name).join(', ') || 'Nadie'}</p>
                    <p className="mt-3 text-xs text-ink-3">Semana 6</p>
                    <p className="text-sm text-ink-2">
                      {n.week6_call ? WEEK6_NAMES[n.week6_call] : `Sin fijar · recomendada ${WEEK6_NAMES[pick.call]}`}
                    </p>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
