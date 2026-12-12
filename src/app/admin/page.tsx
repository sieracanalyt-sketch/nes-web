import { WEEK6_NAMES } from '@/features/calls';
import { weekOf } from '@/features/cohort';
import { loadAdminData, mondayRisks, tallySlots } from '@/features/admin';
import { pickWeek6Call, SLOT_LABELS } from '@/features/onboarding';
import { nucleoWeek } from '@/features/scoring';
import { requireAdmin } from '@/shared/auth';
import { Card, ProgressBar } from '@/shared/ui';

export default async function AdminPage() {
  await requireAdmin(); // layout checks too; pages must not rely on it alone
  const d = await loadAdminData();
  const now = new Date();
  const cohort = d.cohorts[0];
  const week = cohort ? weekOf(cohort.starts_on, now) : 0;
  const nucleos = d.nucleos.filter((n) => n.cohort_id === cohort?.id);
  const members = d.members.map((m) => ({ ...m, name: m.display_name }));
  const risks = mondayRisks({ week, members, checkouts: d.checkouts, wildcards: d.wildcards, energy: d.closes });
  const nucleoName = Object.fromEntries(d.nucleos.map((n) => [n.id, n.name]));
  const unassigned = members.filter((m) => !m.nucleo_id && m.onboarded_at);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-ink-3">Revisión del lunes</p>
        <h1 className="mt-0.5 text-xl font-semibold">{cohort ? `${cohort.name} · Semana ${week}` : 'Sin cohorte: créala en Supabase Studio'}</h1>
      </div>

      <Card title="Riesgos" subtitle="Un recordatorio, nunca más. 2 fallos sin avisar → 1 a 1. Sin respuesta → observador.">
        {risks.length === 0 ? (
          <p className="text-sm text-ink-3">Nada esta semana.</p>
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
          const ms = members.filter((m) => m.nucleo_id === n.id && m.status === 'active');
          const bar = week >= 1 ? nucleoWeek(ms, d.checkouts, d.wildcards, week) : null;
          const pick = pickWeek6Call(ms);
          const slots = tallySlots(ms.map((m) => m.slot_votes ?? []));
          return (
            <Card key={n.id} title={n.name} subtitle={`${ms.length} activos`}>
              {bar && (
                <>
                  <div className="mb-1 flex justify-between text-xs text-ink-3"><span>Meta semana {week}</span><span>{bar.total} de {bar.target}</span></div>
                  <ProgressBar pct={bar.pct} />
                </>
              )}
              <p className="mt-3 text-xs text-ink-3">Semana 6 recomendada</p>
              <p className="text-sm text-ink">
                {WEEK6_NAMES[pick.call]} <span className="text-ink-3">· {pick.reason}</span>
              </p>
              <p className="text-xs text-ink-3">Fijada: {n.week6_call ? WEEK6_NAMES[n.week6_call as keyof typeof WEEK6_NAMES] : 'sin fijar (ponla en Supabase → nucleos.week6_call)'}</p>
              <p className="mt-3 text-xs text-ink-3">Huecos votados</p>
              <p className="text-sm text-ink-2">{slots.slice(0, 3).map((s) => `${SLOT_LABELS[s.slot as keyof typeof SLOT_LABELS] ?? s.slot} (${s.votes})`).join(' · ') || '—'}</p>
            </Card>
          );
        })}
      </div>

      <Card title="Sin Núcleo" subtitle="Han hecho el onboarding. Asígnales nucleo_id en Supabase Studio.">
        {unassigned.length === 0 ? <p className="text-sm text-ink-3">Nadie.</p> : (
          <ul className="space-y-1 text-sm text-ink-2">
            {unassigned.map((m) => (
              <li key={m.id}>
                {m.name} · {m.will_sell_or_pitch ? 'vende' : 'no vende'} · {m.has_something_to_show ? 'tiene algo que enseñar' : 'pre-producto'} · votó {(m.slot_votes ?? []).length} huecos
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Solicitudes" subtitle={`${d.applications.length} últimas · menores de 18 van a la lista de la temporada 2`}>
        <ul className="divide-y divide-line">
          {d.applications.map((a) => (
            <li key={a.id} className="py-2 text-sm">
              <span className="text-ink">{a.name}</span>
              <span className="text-ink-3"> · {a.age} años · {a.hours_per_week} h/sem · {a.email}{a.friend_email ? ` · con ${a.friend_email}` : ''}</span>
              {a.age < 18 && <span className="ml-1 text-xs text-warn">temporada 2</span>}
              <p className="text-xs text-ink-2">{a.project}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
