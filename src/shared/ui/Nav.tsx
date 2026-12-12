import Link from 'next/link';
import { PRODUCT_NAME } from '@/shared/brand';

const LINKS = [
  { href: '/semana', label: 'Mi semana' },
  { href: '/nucleo', label: 'Núcleo' },
  { href: '/programa', label: 'Llamadas' },
];

export function TopNav({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  return (
    <header className="sticky top-0 z-20 h-14 border-b border-line bg-panel/80 backdrop-blur">
      <div className="mx-auto flex h-full max-w-4xl items-center gap-6 px-4">
        <Link href="/semana" className="text-sm font-semibold tracking-tight text-ink">{PRODUCT_NAME}</Link>
        <nav className="hidden gap-5 text-sm sm:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-ink-2 transition-colors hover:text-ink">{l.label}</Link>
          ))}
          {isAdmin && <Link href="/admin" className="text-ink-2 transition-colors hover:text-ink">Admin</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <Link href="/checkout/new" className="hidden rounded-md bg-ink px-3 py-1.5 font-medium text-canvas hover:bg-white sm:inline-flex">Subir check-out</Link>
          <span className="hidden text-ink-3 sm:inline">{name}</span>
          <form action="/auth/signout" method="post">
            <button className="text-ink-3 hover:text-ink">Salir</button>
          </form>
        </div>
      </div>
    </header>
  );
}

/** Phones: Mi semana · Núcleo · Subir (centre) · Llamadas. */
export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-4 border-t border-line bg-panel/90 text-xs backdrop-blur sm:hidden" aria-label="Navegación">
      <Link href="/semana" className="flex items-center justify-center text-ink-2">Mi semana</Link>
      <Link href="/nucleo" className="flex items-center justify-center text-ink-2">Núcleo</Link>
      <Link href="/checkout/new" className="m-2 flex items-center justify-center rounded-md bg-ink font-medium text-canvas">Subir</Link>
      <Link href="/programa" className="flex items-center justify-center text-ink-2">Llamadas</Link>
    </nav>
  );
}
