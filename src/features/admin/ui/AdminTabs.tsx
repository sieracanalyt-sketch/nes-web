import Link from 'next/link';

const TABS = [
  { id: 'review', href: '/admin', label: 'Revisión del lunes' },
  { id: 'signups', href: '/admin/inscripciones', label: 'Inscripciones' },
  { id: 'nucleos', href: '/admin/nucleos', label: 'Núcleos' },
] as const;

export type AdminTab = (typeof TABS)[number]['id'];

/** Back-office sections. Scrolls sideways on phones instead of wrapping. */
export function AdminTabs({ active }: { active: AdminTab }) {
  return (
    <nav aria-label="Admin" className="-mx-4 mb-5 overflow-x-auto px-4">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {TABS.map((t) => (
          <li key={t.id}>
            <Link
              href={t.href}
              aria-current={t.id === active ? 'page' : undefined}
              className={`-mb-px inline-flex border-b px-3 py-2 text-sm transition-colors ${
                t.id === active ? 'border-ink text-ink' : 'border-transparent text-ink-3 hover:text-ink'
              }`}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;

export function Badge({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'warn' | 'bad' | 'ok' }) {
  const look = {
    muted: 'border-line text-ink-3',
    warn: 'border-warn/40 text-warn',
    bad: 'border-bad/40 text-bad',
    ok: 'border-ok/40 text-ok',
  }[tone];
  return <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] ${look}`}>{children}</span>;
}

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export const fmtDay = (isoDate: string) =>
  new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${isoDate}T00:00:00Z`));
