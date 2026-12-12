import { ApplyForm } from '@/features/applications';
import { currentPrice } from '@/features/payments';
import { LAUNCH, PRODUCT_TAGLINE } from '@/shared/brand';
import { Card } from '@/shared/ui';
import { PublicFooter, PublicHeader } from '@/shared/ui/PublicChrome';

const WEEK = [
  ['Lunes', 'Un objetivo con número: «mandar 15 DMs», no «avanzar».'],
  ['Cada día que trabajas', 'Check-out con prueba: una captura o un enlace. Mínimo 3 a la semana.'],
  ['Tu binomio', 'Reacciona a tus pruebas en 24 h y te escribe si desapareces.'],
  ['Una llamada', '45 minutos, siempre el mismo hueco, con guion. Se hace con quien venga.'],
  ['Domingo', 'Cierre en 4 líneas: ¿cumpliste?, energía, gracias con nombre y qué cambias.'],
];

const STEPS = [
  ['Solicitud', '2 minutos, aquí abajo.'],
  ['Billete de entrada', 'Una acción real con prueba en 48 h.'],
  ['Te leo', 'Te contesto en 48 h.'],
  ['Pagas tu plaza', 'Tarjeta o Bizum.'],
  ['Tu Núcleo', '6 personas, grupo de WhatsApp y llamada fija.'],
];

export default function Home() {
  const price = currentPrice();
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-10 px-4 py-12">
        <section className="max-w-2xl">
          <p className="text-xs text-ink-3">
            {[PRODUCT_TAGLINE, LAUNCH.cohortName, `empieza el ${LAUNCH.startsLabel}`].filter(Boolean).join(' · ')}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">6 personas construyendo a la vez durante 8 semanas.</h1>
          <p className="mt-3 text-ink-2">
            Un Núcleo es un grupo pequeño de gente que está montando algo. Cada semana te pones un objetivo con número, subes pruebas de lo que haces y os veis en una llamada fija. Sin horarios que cuadrar en el chat.
          </p>
        </section>

        <section className="grid gap-2 sm:grid-cols-2" aria-label="Tu semana">
          {WEEK.map(([t, d]) => (
            <Card key={t}>
              <p className="text-sm text-ink">{t}</p>
              <p className="mt-1 text-sm text-ink-2">{d}</p>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <Card title="Cómo entras">
            <ol className="grid gap-2 sm:grid-cols-5">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="rounded-md border border-line bg-panel-2 p-2.5">
                  <p className="font-mono text-[11px] text-ink-3">{i + 1}</p>
                  <p className="text-sm text-ink">{t}</p>
                  <p className="mt-0.5 text-xs text-ink-3">{d}</p>
                </li>
              ))}
            </ol>
          </Card>
          <Card title="Precio">
            <p className="text-2xl font-semibold tracking-tight text-ink">{price.price}</p>
            <p className="text-sm text-ink-2">las 8 semanas · {price.perWeek} a la semana</p>
            {price.founder && <p className="mt-2 text-xs text-ok">Precio fundador de la {LAUNCH.cohortName.toLowerCase()}. Después, {price.regular}.</p>}
            <p className="mt-2 text-xs text-ink-3">Pago único con tarjeta o Bizum, solo si entras. Si tu Núcleo se cae, te recoloco.</p>
          </Card>
        </section>

        <section id="aplicar" className="max-w-2xl scroll-mt-20">
          <Card title="Quiero entrar" subtitle="Te leo yo. Después de enviarla te llega un email con tu billete de entrada.">
            <ApplyForm />
          </Card>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
