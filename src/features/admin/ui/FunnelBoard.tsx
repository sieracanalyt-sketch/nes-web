import { OCCUPATION_LABELS } from '@/features/applications';
import { SLOT_LABELS } from '@/features/onboarding';
import { inputClass } from '@/shared/ui';
import { decideApplication, markPaidByHand, placeInNucleo } from '../actions';
import { FUNNEL_LABELS, FUNNEL_STAGES, whatsappLink, type FunnelStage, type Person } from '../funnel';
import { AdminForm, AdminSubmit } from './AdminForm';
import { Badge, fmtDate } from './AdminTabs';

export type NucleoOption = { id: string; label: string };

const COLLAPSED: FunnelStage[] = ['rejected', 'in_nucleo', 'waitlist'];
const eur = (cents: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
const yesNo = (v: boolean | null) => (v === null ? '—' : v ? 'sí' : 'no');

/** The signup board: one list per stage, with the one action that moves each person forward. */
export function FunnelBoard({
  people,
  counts,
  nucleos,
  priceEur,
}: {
  people: Person[];
  counts: Record<FunnelStage, number>;
  nucleos: NucleoOption[];
  priceEur: number;
}) {
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Resumen">
        {FUNNEL_STAGES.map((s) => (
          <li key={s} className="rounded-lg border border-line bg-panel px-3 py-2">
            <a href={`#${s}`} className="block">
              <span className="block text-lg font-semibold text-ink">{counts[s]}</span>
              <span className="text-xs text-ink-3">{FUNNEL_LABELS[s].title}</span>
            </a>
          </li>
        ))}
      </ul>

      {FUNNEL_STAGES.map((stage) => {
        const list = people.filter((p) => p.stage === stage);
        const body = list.length === 0 ? (
          <p className="text-sm text-ink-3">Nadie.</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((p) => (
              <PersonRow key={p.key} p={p} nucleos={nucleos} priceEur={priceEur} />
            ))}
          </ul>
        );
        const head = (
          <>
            <h2 className="text-sm font-medium text-ink">
              {FUNNEL_LABELS[stage].title} <span className="text-ink-3">· {list.length}</span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-3">{FUNNEL_LABELS[stage].hint}</p>
          </>
        );
        return (
          <section key={stage} id={stage} className="card scroll-mt-20 rounded-lg border border-line bg-panel p-4 sm:p-5">
            {COLLAPSED.includes(stage) ? (
              <details>
                <summary className="cursor-pointer list-none">{head}</summary>
                <div className="mt-3">{body}</div>
              </details>
            ) : (
              <>
                <header className="mb-3">{head}</header>
                {body}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

function PersonRow({ p, nucleos, priceEur }: { p: Person; nucleos: NucleoOption[]; priceEur: number }) {
  const a = p.application;
  const m = p.member;
  const wa = whatsappLink(m?.phone ?? null);
  return (
    <li className="space-y-2 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium text-ink">{p.name}</span>
        <a href={`mailto:${p.email}`} className="text-ink-3 hover:text-ink">{p.email}</a>
        {a && <span className="text-ink-3">· {a.age} años · {a.hours_per_week} h/sem</span>}
        {p.flags.map((f) => (
          <Badge key={f} tone={f.startsWith('Pagó') ? 'bad' : 'warn'}>{f}</Badge>
        ))}
        {p.refunded && <Badge>Reembolsado</Badge>}
      </div>

      {a && (
        <div className="space-y-1 text-xs text-ink-2">
          <p className="whitespace-pre-line">{a.project}</p>
          <p className="text-ink-3">
            {a.occupation ? OCCUPATION_LABELS[a.occupation] : '—'} · prioridad nº 1: {yesNo(a.priority_one)}
            {a.source ? ` · viene de ${a.source}` : ''}
            {a.friend_email ? ` · con ${a.friend_email}` : ''} · aplicó {fmtDate(a.created_at)}
          </p>
          {a.entry_task_url && (
            <p>
              Billete:{' '}
              <a href={a.entry_task_url} target="_blank" rel="noreferrer noopener" className="break-all text-accent hover:underline">
                {a.entry_task_url}
              </a>
              {a.entry_task_at && <span className="text-ink-3"> · {fmtDate(a.entry_task_at)}</span>}
              {a.entry_task_note && <span className="block text-ink-3">“{a.entry_task_note}”</span>}
            </p>
          )}
        </div>
      )}

      {p.payment && (
        <p className="text-xs text-ink-3">
          Pagó {eur(p.payment.amount_cents)} · {p.payment.method === 'manual' ? 'a mano' : 'Stripe'} · {fmtDate(p.payment.created_at)}
        </p>
      )}

      {m && (
        <p className="text-xs text-ink-3">
          {wa ? (
            <a href={wa} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">WhatsApp {m.phone}</a>
          ) : (
            'Sin WhatsApp'
          )}
          {m.slot_votes?.length ? ` · huecos: ${m.slot_votes.map((s) => SLOT_LABELS[s as keyof typeof SLOT_LABELS] ?? s).join(', ')}` : ''}
          {m.exam_dates ? ` · exámenes: ${m.exam_dates}` : ''}
          {m.onboarded_at ? ` · vende: ${yesNo(m.will_sell_or_pitch)} · tiene algo que enseñar: ${yesNo(m.has_something_to_show)}` : ''}
        </p>
      )}

      <Actions p={p} nucleos={nucleos} priceEur={priceEur} />
    </li>
  );
}

function Decide({ applicationId, options }: { applicationId: string; options: { status: string; label: string; variant?: 'primary' | 'ghost' | 'danger' }[] }) {
  return (
    <AdminForm action={decideApplication} className="flex flex-wrap items-center gap-2" resetOnSuccess={false}>
      <input type="hidden" name="applicationId" value={applicationId} />
      {options.map((o) => (
        <AdminSubmit key={o.status} name="status" value={o.status} variant={o.variant}>
          {o.label}
        </AdminSubmit>
      ))}
    </AdminForm>
  );
}

function Actions({ p, nucleos, priceEur }: { p: Person; nucleos: NucleoOption[]; priceEur: number }) {
  const a = p.application;
  switch (p.stage) {
    case 'to_review':
    case 'no_task':
      return a ? (
        <Decide
          applicationId={a.id}
          options={[
            { status: 'accepted', label: 'Aceptar', variant: 'primary' },
            { status: 'waitlist', label: 'Lista de espera' },
            { status: 'rejected', label: 'Rechazar', variant: 'danger' },
          ]}
        />
      ) : null;
    case 'accepted_unpaid':
      return (
        <div className="flex flex-wrap items-start gap-2">
          <AdminForm action={markPaidByHand} className="flex flex-wrap items-center gap-2" resetOnSuccess={false}>
            <input type="hidden" name="email" value={p.email} />
            <input type="hidden" name="userId" value={p.userId ?? ''} />
            <label className="sr-only" htmlFor={`amount-${p.key}`}>Importe en euros</label>
            <input id={`amount-${p.key}`} name="amountEur" type="number" min={0} max={10000} step="0.01" defaultValue={priceEur} className={`${inputClass} w-24 py-1.5 text-xs`} />
            <AdminSubmit>Marcar pagado a mano</AdminSubmit>
          </AdminForm>
          {a && <Decide applicationId={a.id} options={[{ status: 'waitlist', label: 'Lista de espera' }, { status: 'rejected', label: 'Rechazar', variant: 'danger' }]} />}
        </div>
      );
    case 'waitlist':
    case 'rejected':
      return a ? <Decide applicationId={a.id} options={[{ status: 'accepted', label: 'Aceptar' }, { status: 'applied', label: 'Volver a revisar' }]} /> : null;
    case 'to_place':
      return p.member ? (
        nucleos.length === 0 ? (
          <p className="text-xs text-warn">Crea primero un Núcleo en la pestaña Núcleos.</p>
        ) : (
          <AdminForm action={placeInNucleo} className="flex flex-wrap items-center gap-2" resetOnSuccess={false}>
            <input type="hidden" name="memberId" value={p.member.id} />
            <label className="sr-only" htmlFor={`nucleo-${p.key}`}>Núcleo</label>
            <select id={`nucleo-${p.key}`} name="nucleoId" defaultValue="" className={`${inputClass} w-auto py-1.5 text-xs`}>
              <option value="" disabled>Elige Núcleo…</option>
              {nucleos.map((n) => (
                <option key={n.id} value={n.id}>{n.label}</option>
              ))}
            </select>
            <AdminSubmit variant="primary">Colocar</AdminSubmit>
          </AdminForm>
        )
      ) : null;
    default:
      return null;
  }
}
