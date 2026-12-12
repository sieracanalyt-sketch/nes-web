import { legalIdentity } from '@/shared/brand';
import { PublicFooter, PublicHeader } from '@/shared/ui/PublicChrome';

/** A value from the legal env vars, or a loud placeholder so a missing one is obvious before launch. */
export function Legal({ value, missing }: { value: string; missing: string }) {
  return value ? <>{value}</> : <span className="text-warn">[falta: {missing}]</span>;
}

export function Owner() {
  const l = legalIdentity();
  return (
    <ul className="list-none space-y-0.5 pl-0">
      <li>Titular: <Legal value={l.owner} missing="nombre del titular (LEGAL_OWNER_NAME)" /></li>
      <li>NIF: <Legal value={l.taxId} missing="NIF (LEGAL_TAX_ID)" /></li>
      <li>Domicilio: <Legal value={l.address} missing="domicilio (LEGAL_ADDRESS)" /></li>
      <li>Email: <Legal value={l.email} missing="email de contacto (CONTACT_EMAIL)" /></li>
    </ul>
  );
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-xs text-ink-3">Última actualización: {updated}</p>
        <div className="mt-6 space-y-6 text-sm leading-relaxed text-ink-2 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-medium [&_h2]:text-ink [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
