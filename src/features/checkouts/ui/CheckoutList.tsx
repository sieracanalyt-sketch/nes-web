import type { Checkout } from '../domain';

const dayFmt = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit' });

export function CheckoutList({ items, links, reactions }: { items: Checkout[]; links: Record<string, string>; reactions?: Record<string, string> }) {
  if (items.length === 0) return <p className="text-sm text-ink-3">Todavía no hay check-outs esta semana.</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((c) => (
        <li key={c.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <span>{dayFmt.format(new Date(c.created_at))}</span>
            {c.minimal && <span className="rounded border border-line px-1.5 py-0.5">Versión mínima · no suma</span>}
            {c.counts_double && <span className="rounded border border-ok/30 px-1.5 py-0.5 text-ok">Vale doble · volviste en 48 h</span>}
            {links[c.proof_url] && (
              <a href={links[c.proof_url]} target="_blank" rel="noreferrer noopener" className="underline hover:text-ink">
                Ver prueba
              </a>
            )}
          </div>
          <p className="mt-1 text-sm text-ink">{c.did}</p>
          {reactions?.[c.id] && <p className="mt-1 border-l border-line pl-2 text-xs text-ink-2">{reactions[c.id]}</p>}
        </li>
      ))}
    </ul>
  );
}
