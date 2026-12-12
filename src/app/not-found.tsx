import { PublicHeader } from '@/shared/ui/PublicChrome';
import { LinkButton } from '@/shared/ui';

export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto flex max-w-2xl flex-col items-start gap-4 px-4 py-16">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-3">Error 404</p>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Esta página no existe.</h1>
        <p className="text-sm text-ink-2">Puede que el enlace esté mal copiado o que la página ya no esté. Vuelve al inicio o entra en tu cuenta.</p>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/">Ir al inicio</LinkButton>
          <LinkButton href="/login" variant="ghost">Entrar</LinkButton>
        </div>
      </main>
    </>
  );
}
