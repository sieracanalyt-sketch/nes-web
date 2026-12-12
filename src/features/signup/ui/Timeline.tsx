import type { TimelineItem } from '../domain';

/** The 6 steps on the way in. Vertical on phones, a row on wider screens. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="grid gap-1.5 sm:grid-cols-6 sm:gap-2" aria-label="Tus pasos para entrar">
      {items.map((it, i) => (
        <li
          key={it.label}
          aria-current={it.state === 'current' ? 'step' : undefined}
          className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs sm:flex-col sm:items-start sm:gap-1 ${
            it.state === 'current' ? 'border-white/40 bg-panel-2 text-ink' : 'border-line text-ink-3'
          }`}
        >
          <span className={`font-mono ${it.state === 'done' ? 'text-ok' : ''}`}>{it.state === 'done' ? '✓' : i + 1}</span>
          <span className={it.state === 'done' ? 'text-ink-2' : ''}>{it.label}</span>
        </li>
      ))}
    </ol>
  );
}
