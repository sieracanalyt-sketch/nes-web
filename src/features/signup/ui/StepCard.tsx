import Link from 'next/link';
import { ENTRY_TASK, EntryTaskForm, entryTaskDeadline, entryTaskHoursLeft, isEntryTaskLate } from '@/features/applications';
import { currentPrice, paymentLinkFor } from '@/features/payments';
import { LAUNCH } from '@/shared/brand';
import { Card, LinkButton, Success } from '@/shared/ui';
import type { SignupView } from '../load';

const dateFmt = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

function SignOut({ label = 'Salir' }: { label?: string }) {
  return (
    <form action="/auth/signout" method="post">
      <button className="text-sm text-ink-2 underline hover:text-ink">{label}</button>
    </form>
  );
}

/** The one thing the person has to do now. Copy in first person: it's Asier talking. */
export function StepCard({ view, now, paymentReturned }: { view: SignupView; now: Date; paymentReturned: boolean }) {
  const { step, application, user } = view;

  if (step === 'apply') {
    return (
      <Card title="No encuentro tu solicitud">
        <p className="text-sm text-ink-2">
          No tengo ninguna solicitud con <span className="text-ink">{user.email}</span>. Si la mandaste con otro email, sal y entra con ese. Si no, rellénala: son 2 minutos.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <LinkButton href="/#aplicar">Rellenar la solicitud</LinkButton>
          <SignOut label="Entrar con otro email" />
        </div>
      </Card>
    );
  }

  if (step === 'entry_task' && application) {
    const applied = new Date(application.createdAt);
    const left = entryTaskHoursLeft(applied, now);
    return (
      <Card title={ENTRY_TASK.title} subtitle={left > 0 ? `Te quedan ${left} h · hasta el ${dateFmt.format(entryTaskDeadline(applied))}` : 'Se pasó el plazo de 48 h: mándala igualmente y la miro.'}>
        <p className="text-sm text-ink-2">{ENTRY_TASK.body}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
          {ENTRY_TASK.options.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
        <p className="mb-4 mt-3 text-xs text-ink-3">{ENTRY_TASK.proofHint}</p>
        <EntryTaskForm />
      </Card>
    );
  }

  if (step === 'review' && application) {
    const late = application.entryTaskAt ? isEntryTaskLate(new Date(application.createdAt), new Date(application.entryTaskAt)) : false;
    return (
      <Card title="Tengo tu billete de entrada" subtitle={late ? 'Llegó fuera de plazo, pero la leo igual.' : 'Llegó a tiempo.'}>
        <p className="text-sm text-ink-2">Te leo y te contesto en 48 h. Si entras, aquí mismo te aparece el pago.</p>
        {application.entryTaskUrl && (
          <a href={application.entryTaskUrl} target="_blank" rel="noreferrer noopener" className="mt-2 inline-flex text-sm text-ink-2 underline hover:text-ink">
            Ver la prueba que mandaste
          </a>
        )}
        <details className="mt-4">
          <summary className="cursor-pointer text-xs text-ink-3 hover:text-ink">Cambiar la prueba</summary>
          <div className="mt-3">
            <EntryTaskForm initialUrl={application.entryTaskUrl ?? ''} initialNote={application.entryTaskNote ?? ''} submitLabel="Guardar el cambio" />
          </div>
        </details>
      </Card>
    );
  }

  if (step === 'rejected') {
    return (
      <Card title="Esta vez no">
        <p className="text-sm text-ink-2">Esta ola no encaja. No es un no para siempre: cuando abra la siguiente te escribo y puedes volver a intentarlo.</p>
      </Card>
    );
  }

  if (step === 'waitlist') {
    const minor = (application?.age ?? 18) < 18;
    return (
      <Card title="Estás en la lista de espera">
        <p className="text-sm text-ink-2">
          {minor
            ? `La ${LAUNCH.cohortName.toLowerCase()} es para mayores de 18. Estás en la lista de la siguiente y te escribo antes que a nadie.`
            : 'Esta ola está completa. Estás en la lista de la siguiente y te escribo en cuanto abra.'}
        </p>
      </Card>
    );
  }

  if (step === 'pay' || step === 'payments_closed') {
    const price = currentPrice();
    const link = step === 'pay' ? paymentLinkFor(user) : null;
    return (
      <Card title="Estás dentro" subtitle={`${LAUNCH.cohortName} · empieza el ${LAUNCH.startsLabel}`}>
        {paymentReturned ? (
          <Success>Estoy confirmando tu pago con Stripe. Tarda unos segundos: recarga esta página en un momento.</Success>
        ) : link ? (
          <>
            <p className="text-sm text-ink-2">
              Reserva tu plaza: <span className="text-ink">{price.price}</span> por las {LAUNCH.weeks} semanas ({price.perWeek} a la semana), pago único con tarjeta o Bizum.
              {price.founder && ` Precio fundador: después costará ${price.regular}.`}
            </p>
            <a href={link} className="mt-4 inline-flex w-full items-center justify-center rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-canvas transition-colors hover:bg-white sm:w-auto">
              Pagar {price.price} · tarjeta o Bizum
            </a>
            <p className="mt-3 text-xs text-ink-3">
              IVA incluido. Si tu Núcleo se cae, te recoloco. <Link href="/legal/condiciones" className="underline hover:text-ink">Condiciones y devoluciones</Link>.
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-2">El pago se abre el {LAUNCH.paymentsOpenLabel}. Te aviso ese día y entras aquí a reservar tu plaza ({price.price}).</p>
        )}
      </Card>
    );
  }

  if (step === 'onboarding') {
    return (
      <Card title="Pago recibido · último paso">
        <p className="text-sm text-ink-2">3 minutos: tu WhatsApp para meterte en el grupo, los huecos que te van para la llamada semanal y 4 preguntas sobre tu proyecto.</p>
        <div className="mt-4">
          <LinkButton href="/onboarding">Hacer el onboarding</LinkButton>
        </div>
      </Card>
    );
  }

  // placement (and active, which the page redirects before rendering)
  return (
    <Card title="Todo listo">
      <p className="text-sm text-ink-2">
        Formo los Núcleos a mano cuando cierra la ola, con tus respuestas y tus huecos. Antes del {LAUNCH.startsLabel} te meto en el grupo de WhatsApp y aquí verás tu Núcleo.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <LinkButton href="/programa" variant="ghost">Ver cómo son las 8 semanas</LinkButton>
        <LinkButton href="/onboarding" variant="ghost">Cambiar mis respuestas</LinkButton>
      </div>
    </Card>
  );
}
