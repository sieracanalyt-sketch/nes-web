import Link from 'next/link';

export function Card({
  title,
  subtitle,
  right,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card rounded-lg border border-line bg-panel p-4 sm:p-5 ${className}`}>
      {(title || right) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-medium text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-ink-3">
      {children}
    </label>
  );
}

export const inputClass =
  'w-full rounded-md border border-line bg-panel-2 px-3 py-2 text-sm text-ink placeholder:text-ink-3 outline-none transition-colors hover:border-white/20 focus:border-white/30';

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs text-bad">
      {message}
    </p>
  );
}

/** Live counter, shown from 80 % of the limit. */
export function CharCount({ value, max }: { value: string; max: number }) {
  if (value.length < max * 0.8) return null;
  const over = value.length > max;
  return (
    <p className={`mt-1 text-right text-xs ${over ? 'text-bad' : 'text-ink-3'}`}>
      {over ? `Máximo ${max} caracteres (llevas ${value.length}).` : `${value.length}/${max}`}
    </p>
  );
}

export function Button({
  children,
  pending,
  variant = 'primary',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean; variant?: 'primary' | 'ghost' }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';
  const look =
    variant === 'primary'
      ? 'bg-ink text-canvas hover:bg-white'
      : 'border border-line text-ink-2 hover:border-white/20 hover:text-ink';
  return (
    <button {...rest} disabled={pending || rest.disabled} className={`${base} ${look} ${rest.className ?? ''}`}>
      {pending ? 'Guardando…' : children}
    </button>
  );
}

export function LinkButton({ href, children, variant = 'primary' }: { href: string; children: React.ReactNode; variant?: 'primary' | 'ghost' }) {
  const look =
    variant === 'primary'
      ? 'bg-ink text-canvas hover:bg-white'
      : 'border border-line text-ink-2 hover:border-white/20 hover:text-ink';
  return (
    <Link href={href} className={`inline-flex items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${look}`}>
      {children}
    </Link>
  );
}

export function Success({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-md border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok">
      {children}
    </p>
  );
}

export function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full origin-left rounded-full bg-accent transition-transform duration-500" style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-panel-2 text-[11px] font-medium text-ink-2">
      {initials}
    </span>
  );
}
