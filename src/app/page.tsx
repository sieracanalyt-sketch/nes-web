import Link from 'next/link';
import { ApplyForm } from '@/features/applications';
import { Card } from '@/shared/ui';

const WEEK = [
  ['Lunes', 'Un objetivo con número: «mandar 15 DMs», no «avanzar».'],
  ['Cada día que trabajas', 'Check-out con prueba: una captura o un enlace. Mínimo 3 a la semana.'],
  ['Tu binomio', 'Reacciona a tus pruebas en 24 h y te escribe si desapareces.'],
  ['Una llamada', '45 minutos, siempre el mismo hueco, con guion. Se hace con quien venga.'],
  ['Domingo', 'Cierre en 4 líneas: ¿cumpliste?, energía, gracias con nombre y qué cambias.'],
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-20 h-14 border-b border-line bg-panel/80 backdrop-blur">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between px-4">
          <span className="text-sm font-semibold">NES</span>
          <Link href="/login" className="text-sm text-ink-2 hover:text-ink">Entrar</Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-10 px-4 py-12">
        <section className="max-w-2xl">
          <p className="text-xs text-ink-3">No Emprendas Solo · Temporada 1 · empieza el 11 de enero</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">6 personas construyendo a la vez durante 8 semanas.</h1>
          <p className="mt-3 text-ink-2">
            Un Núcleo es un grupo pequeño de gente que está montando algo. Cada semana te pones un objetivo con número, subes pruebas de lo que haces y os veis en una llamada fija. Sin horarios que cuadrar en el chat.
          </p>
        </section>

        <section className="grid gap-2 sm:grid-cols-2">
          {WEEK.map(([t, d]) => (
            <Card key={t}>
              <p className="text-sm text-ink">{t}</p>
              <p className="mt-1 text-sm text-ink-2">{d}</p>
            </Card>
          ))}
        </section>

        <section id="aplicar" className="max-w-2xl">
          <Card title="Quiero entrar" subtitle="Te leo yo. Después te mando una tarea de entrada de 48 h.">
            <ApplyForm />
          </Card>
        </section>
      </main>
    </>
  );
}
