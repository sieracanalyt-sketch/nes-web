import { WEEK6_NAMES } from '@/features/calls';
import { activePairFor } from '@/features/pairs';
import { pickWeek6Call, SLOT_LABELS } from '@/features/onboarding';
import { Card, inputClass, Label } from '@/shared/ui';
import { changeMemberStatus, createCohort, createNucleo, createPair, editNucleo, endPair } from '../actions';
import { tallySlots } from '../domain';
import { whatsappLink } from '../funnel';
import { cohortPhase, joinedWeekFor } from '../inputs';
import type { AdminCohort, AdminMemberFull, AdminNucleo, AdminPair } from '../repo';
import { AdminForm, AdminSubmit } from './AdminForm';
import { Badge, fmtDay, WEEKDAYS } from './AdminTabs';

type Data = { cohorts: AdminCohort[]; nucleos: AdminNucleo[]; members: AdminMemberFull[]; pairs: AdminPair[] };

const PHASE_LABEL = { upcoming: 'Próxima', running: 'En curso', finished: 'Terminada' } as const;
const STATUS_LABEL = { active: 'Activo', observer: 'Observador', left: 'Fuera' } as const;

/** Cohorts → Núcleos → members and pairs, with every edit Asier needs during a cohort. */
export function NucleosBoard({ data, now }: { data: Data; now: Date }) {
  const unplaced = data.members.filter((m) => !m.nucleo_id && m.onboarded_at && m.role !== 'admin');
  const slotHint = tallySlots(unplaced.map((m) => m.slot_votes ?? []))
    .slice(0, 3)
    .map((s) => `${SLOT_LABELS[s.slot as keyof typeof SLOT_LABELS] ?? s.slot} (${s.votes})`)
    .join(' · ');
  const live = data.cohorts.filter((c) => cohortPhase(c.starts_on, c.weeks, now) !== 'finished');
  const finished = data.cohorts.filter((c) => cohortPhase(c.starts_on, c.weeks, now) === 'finished');

  return (
    <div className="space-y-4">
      <Card title="Nueva cohorte" subtitle="Una por ola. Empieza en lunes (semana 1 = ese lunes 00:00, hora de Madrid).">
        <AdminForm action={createCohort} className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
          <div>
            <Label htmlFor="cohort-name">Nombre</Label>
            <input id="cohort-name" name="name" maxLength={80} required placeholder="Cohorte 1 · ola 1" className={inputClass} />
          </div>
          <div>
            <Label htmlFor="cohort-start">Lunes de inicio</Label>
            <input id="cohort-start" name="startsOn" type="date" required className={inputClass} />
          </div>
          <div>
            <Label htmlFor="cohort-weeks">Semanas</Label>
            <input id="cohort-weeks" name="weeks" type="number" min={1} max={16} defaultValue={8} className={`${inputClass} w-20`} />
          </div>
          <AdminSubmit variant="primary">Crear cohorte</AdminSubmit>
        </AdminForm>
      </Card>

      {live.length === 0 && <p className="text-sm text-ink-3">No hay cohortes abiertas. Crea la primera arriba.</p>}

      {live.map((c) => (
        <CohortBlock key={c.id} cohort={c} data={data} now={now} slotHint={slotHint} unplacedCount={unplaced.length} />
      ))}

      {finished.length > 0 && (
        <details className="rounded-lg border border-line bg-panel p-4">
          <summary className="cursor-pointer text-sm text-ink-2">Cohortes terminadas ({finished.length})</summary>
          <div className="mt-3 space-y-4">
            {finished.map((c) => (
              <CohortBlock key={c.id} cohort={c} data={data} now={now} slotHint="" unplacedCount={0} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function CohortBlock({ cohort, data, now, slotHint, unplacedCount }: { cohort: AdminCohort; data: Data; now: Date; slotHint: string; unplacedCount: number }) {
  const phase = cohortPhase(cohort.starts_on, cohort.weeks, now);
  const week = joinedWeekFor(cohort.starts_on, cohort.weeks, now);
  const nucleos = data.nucleos.filter((n) => n.cohort_id === cohort.id);
  return (
    <section className="space-y-3">
      <header className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-base font-semibold text-ink">{cohort.name}</h2>
        <Badge tone={phase === 'running' ? 'ok' : 'muted'}>{PHASE_LABEL[phase]}</Badge>
        <span className="text-xs text-ink-3">
          Empieza {fmtDay(cohort.starts_on)} · {cohort.weeks} semanas{phase === 'running' ? ` · semana ${week}` : ''}
        </span>
      </header>

      {nucleos.map((n) => (
        <NucleoCard key={n.id} nucleo={n} data={data} week={week} />
      ))}

      {phase !== 'finished' && (
        <Card
          title="Nuevo Núcleo"
          subtitle={
            unplacedCount > 0
              ? `${unplacedCount} sin Núcleo. Huecos más votados: ${slotHint || '—'}`
              : 'Crea el grupo de WhatsApp y la sala de Meet primero; pega aquí los enlaces.'
          }
        >
          <AdminForm action={createNucleo} className="space-y-3">
            <input type="hidden" name="cohortId" value={cohort.id} />
            <NucleoFields idPrefix={`new-${cohort.id}`} />
            <AdminSubmit variant="primary">Crear Núcleo</AdminSubmit>
          </AdminForm>
        </Card>
      )}
    </section>
  );
}

function NucleoFields({ idPrefix, n }: { idPrefix: string; n?: AdminNucleo }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor={`${idPrefix}-name`}>Nombre</Label>
        <input id={`${idPrefix}-name`} name="name" required maxLength={80} defaultValue={n?.name} placeholder="Núcleo Lunes" className={inputClass} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`${idPrefix}-day`}>Día de la llamada</Label>
          <select id={`${idPrefix}-day`} name="callWeekday" defaultValue={String(n?.call_weekday ?? 1)} className={inputClass}>
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i + 1}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-time`}>Hora</Label>
          <input id={`${idPrefix}-time`} name="callTime" type="time" required defaultValue={n?.call_time?.slice(0, 5) ?? '21:00'} className={inputClass} />
        </div>
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-meet`}>Enlace de Meet</Label>
        <input id={`${idPrefix}-meet`} name="meetUrl" type="url" maxLength={2048} defaultValue={n?.meet_url ?? ''} placeholder="https://meet.google.com/…" className={inputClass} />
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-wa`}>Grupo de WhatsApp</Label>
        <input id={`${idPrefix}-wa`} name="whatsappUrl" type="url" maxLength={2048} defaultValue={n?.whatsapp_url ?? ''} placeholder="https://chat.whatsapp.com/…" className={inputClass} />
      </div>
    </div>
  );
}

function NucleoCard({ nucleo, data, week }: { nucleo: AdminNucleo; data: Data; week: number }) {
  const members = data.members.filter((m) => m.nucleo_id === nucleo.id);
  const active = members.filter((m) => m.status === 'active');
  const pairs = data.pairs.filter((p) => p.nucleo_id === nucleo.id);
  const name = (id: string) => data.members.find((m) => m.id === id)?.display_name ?? '¿?';
  const pick = pickWeek6Call(active);
  const free = active.filter((m) => !activePairFor(pairs, m.id, week));

  return (
    <Card title={nucleo.name} subtitle={`${active.length} activos · ${WEEKDAYS[nucleo.call_weekday - 1]} ${nucleo.call_time.slice(0, 5)}`}>
      <div className="space-y-5">
        <AdminForm action={editNucleo} className="space-y-3" resetOnSuccess={false}>
          <input type="hidden" name="nucleoId" value={nucleo.id} />
          <NucleoFields idPrefix={nucleo.id} n={nucleo} />
          <div>
            <Label htmlFor={`${nucleo.id}-w6`}>Llamada grande de la semana 6</Label>
            <select id={`${nucleo.id}-w6`} name="week6Call" defaultValue={nucleo.week6_call ?? ''} className={inputClass}>
              <option value="">Sin fijar</option>
              {(Object.keys(WEEK6_NAMES) as (keyof typeof WEEK6_NAMES)[]).map((k) => (
                <option key={k} value={k}>{WEEK6_NAMES[k]}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink-3">Recomendada: {WEEK6_NAMES[pick.call]} · {pick.reason}</p>
          </div>
          <AdminSubmit>Guardar Núcleo</AdminSubmit>
        </AdminForm>

        <div>
          <h3 className="mb-2 text-xs font-medium text-ink-3">Miembros</h3>
          {members.length === 0 ? (
            <p className="text-sm text-ink-3">Nadie todavía. Coloca gente desde Inscripciones.</p>
          ) : (
            <ul className="divide-y divide-line">
              {members.map((m) => {
                const wa = whatsappLink(m.phone);
                return (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span className="text-ink">
                      {m.display_name}
                      <span className="text-xs text-ink-3">
                        {' '}· desde semana {m.joined_week}
                        {wa ? (
                          <>
                            {' · '}
                            <a href={wa} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">WhatsApp</a>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <AdminForm action={changeMemberStatus} className="flex items-center gap-2" resetOnSuccess={false}>
                      <input type="hidden" name="memberId" value={m.id} />
                      <label className="sr-only" htmlFor={`status-${m.id}`}>Estado</label>
                      <select id={`status-${m.id}`} name="status" defaultValue={m.status} className={`${inputClass} w-auto py-1.5 text-xs`}>
                        {(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((s) => (
                          <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                        ))}
                      </select>
                      <AdminSubmit>Guardar</AdminSubmit>
                    </AdminForm>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-xs font-medium text-ink-3">Binomios · rótalos el lunes de la semana 5</h3>
          {pairs.length === 0 ? (
            <p className="text-sm text-ink-3">Sin binomios.</p>
          ) : (
            <ul className="divide-y divide-line">
              {pairs.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-ink-2">
                    {p.member_ids.map(name).join(' + ')}
                    <span className="text-xs text-ink-3"> · semanas {p.from_week}–{p.to_week ?? '…'}</span>
                  </span>
                  {p.to_week === null && (
                    <AdminForm action={endPair} resetOnSuccess={false}>
                      <input type="hidden" name="pairId" value={p.id} />
                      <AdminSubmit variant="danger">Cerrar</AdminSubmit>
                    </AdminForm>
                  )}
                </li>
              ))}
            </ul>
          )}
          {free.length >= 2 && (
            <AdminForm action={createPair} className="mt-3 space-y-2">
              <input type="hidden" name="nucleoId" value={nucleo.id} />
              <fieldset>
                <legend className="mb-1 text-xs text-ink-3">Nuevo binomio (elige 2, o 3 para un trío)</legend>
                <div className="flex flex-wrap gap-2">
                  {free.map((m) => (
                    <label key={m.id} className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line px-2.5 py-1.5 text-xs text-ink-2 transition-colors hover:border-white/20 has-[:checked]:border-ink has-[:checked]:text-ink">
                      <input type="checkbox" name="memberIds" value={m.id} className="accent-[#5e6ad2]" />
                      {m.display_name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <AdminSubmit variant="primary">Crear binomio</AdminSubmit>
            </AdminForm>
          )}
        </div>
      </div>
    </Card>
  );
}
