import Link from 'next/link';
import { legalIdentity, PRODUCT_NAME } from '@/shared/brand';

/** Top bar for pages outside the member area (landing, signup, legal). */
export function PublicHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 h-14 border-b border-line bg-panel/80 backdrop-blur">
      <div className="mx-auto flex h-full max-w-4xl items-center justify-between px-4">
        <Link href="/" className="text-sm font-semibold tracking-tight text-ink">{PRODUCT_NAME}</Link>
        {right ?? <Link href="/login" className="text-sm text-ink-2 hover:text-ink">Entrar</Link>}
      </div>
    </header>
  );
}

/** Legal footer. Stripe asks for the business registration number (NIF) on the site before enabling Bizum. */
export function PublicFooter() {
  const legal = legalIdentity();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-6 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {legal.owner ? `${legal.owner}${legal.taxId ? ` · NIF ${legal.taxId}` : ''}` : PRODUCT_NAME}
          {legal.email && (
            <>
              {' · '}
              <a href={`mailto:${legal.email}`} className="hover:text-ink">{legal.email}</a>
            </>
          )}
        </p>
        <nav className="flex gap-4" aria-label="Legal">
          <Link href="/legal/condiciones" className="hover:text-ink">Condiciones</Link>
          <Link href="/legal/privacidad" className="hover:text-ink">Privacidad</Link>
        </nav>
      </div>
    </footer>
  );
}
