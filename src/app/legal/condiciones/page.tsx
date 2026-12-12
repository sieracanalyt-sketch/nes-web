import type { Metadata } from 'next';
import { Legal, LegalPage, Owner } from '@/features/legal';
import { currentPrice } from '@/features/payments';
import { legalIdentity, PRODUCT_NAME } from '@/shared/brand';

export const metadata: Metadata = { title: `Condiciones · ${PRODUCT_NAME}` };

// Draft written for the Jan 2027 launch (aviso legal + condiciones de contratación).
// Have the gestoría review it, and add your refund guarantee here once you decide it.
export default function CondicionesPage() {
  const { email } = legalIdentity();
  const price = currentPrice();
  const contact = <Legal value={email} missing="email de contacto (CONTACT_EMAIL)" />;
  return (
    <LegalPage title="Condiciones" updated="12 de diciembre de 2026">
      <section>
        <h2>Quién presta el servicio</h2>
        <Owner />
      </section>
      <section>
        <h2>Qué contratas</h2>
        <p>
          Una plaza en un Núcleo de unas 6 personas durante 8 semanas: la app (objetivo del lunes, check-outs con prueba, binomio, cierre del domingo), una llamada semanal de 45 minutos con guion por Google Meet y el grupo de WhatsApp del Núcleo. No es una formación ni un asesoramiento profesional: el avance depende de lo que hagas tú.
        </p>
      </section>
      <section>
        <h2>Precio y pago</h2>
        <p>
          {price.price} por las 8 semanas, IVA incluido, en un pago único con tarjeta o Bizum a través de Stripe. Solo pagas si te acepto. Si necesitas factura, pídemela en {contact}.
        </p>
      </section>
      <section>
        <h2>Requisitos</h2>
        <ul>
          <li>Tener 18 años o más (cohorte 1).</li>
          <li>Hacer el billete de entrada: una acción real con prueba en 48 h.</li>
          <li>Cumplir las normas del Núcleo: respeto, lo que se dice en la llamada no sale de ella y solo se habla del proyecto.</li>
        </ul>
      </section>
      <section>
        <h2>Si tu Núcleo se cae</h2>
        <p>Si tu Núcleo deja de funcionar, te recoloco en otro sin coste.</p>
      </section>
      <section>
        <h2>Desistimiento y devoluciones</h2>
        <p>
          Tienes 14 días naturales desde el pago para desistir sin dar motivos: escríbeme a {contact}. Si tu cohorte ya ha empezado cuando desistes, te devuelvo la parte de las semanas que quedan. Devuelvo por el mismo medio de pago en un máximo de 14 días.
        </p>
      </section>
      <section>
        <h2>Si alguien rompe las normas</h2>
        <p>Si alguien falta al respeto a su Núcleo, puedo sacarle del grupo. En ese caso le devuelvo la parte de las semanas que queden.</p>
      </section>
      <section>
        <h2>Lo que subes</h2>
        <p>Tus pruebas y tus textos son tuyos. Solo los ve tu Núcleo, y yo para organizarlo.</p>
      </section>
      <section>
        <h2>Ley aplicable</h2>
        <p>Se aplica la ley española. Si eres consumidor, puedes reclamar ante los juzgados de tu domicilio.</p>
      </section>
    </LegalPage>
  );
}
