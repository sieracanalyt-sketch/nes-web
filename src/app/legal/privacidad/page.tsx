import type { Metadata } from 'next';
import { Legal, LegalPage, Owner } from '@/features/legal';
import { legalIdentity, PRODUCT_NAME } from '@/shared/brand';

export const metadata: Metadata = { title: `Privacidad · ${PRODUCT_NAME}` };

// Draft written for the Jan 2027 launch. Have the gestoría review it before charging anyone.
export default function PrivacidadPage() {
  const { email } = legalIdentity();
  return (
    <LegalPage title="Política de privacidad" updated="12 de diciembre de 2026">
      <section>
        <h2>Quién trata tus datos</h2>
        <Owner />
      </section>
      <section>
        <h2>Qué datos guardo</h2>
        <ul>
          <li>Tu solicitud: nombre, email, edad, a qué te dedicas, tu proyecto, horas por semana, si es tu prioridad, el email del amigo con el que entras (si lo das) y de dónde vienes (por ejemplo, qué Reel).</li>
          <li>Tu billete de entrada: el enlace a tu prueba.</li>
          <li>Después de pagar: tu WhatsApp, los huecos que te van para la llamada, tus respuestas del onboarding, fechas de exámenes si me las das y tus permisos.</li>
          <li>Lo que haces en la app: objetivos, check-outs con sus pruebas, reacciones, comodines y cierres del domingo.</li>
          <li>Tu pago: email, importe y fecha. Los datos de tu tarjeta o de Bizum los trata Stripe; yo nunca los veo.</li>
        </ul>
      </section>
      <section>
        <h2>Para qué y con qué base</h2>
        <ul>
          <li>Gestionar tu solicitud y tu plaza, formar los Núcleos y que tu Núcleo vea tu progreso: es lo que contratas (art. 6.1.b RGPD).</li>
          <li>Cobrar y hacer facturas: obligación legal (art. 6.1.c RGPD).</li>
          <li>Analizar el chat de WhatsApp de tu Núcleo y grabar algunas llamadas: solo si lo aceptas en el onboarding, y puedes retirarlo cuando quieras (art. 6.1.a RGPD).</li>
        </ul>
      </section>
      <section>
        <h2>Quién lo ve</h2>
        <ul>
          <li>Tu Núcleo ve tu nombre, tus objetivos, tus check-outs con sus pruebas, las reacciones y tus comodines. Nunca tu email ni tu WhatsApp desde la app.</li>
          <li>Yo, para organizar los Núcleos.</li>
          <li>Proveedores que lo guardan o lo procesan por encargo mío: Supabase (base de datos, en la UE), Vercel (web), Stripe (pagos), Resend (emails de acceso) y Google Meet (llamadas). Si alguno guarda datos fuera de la UE, lo hace con las cláusulas contractuales tipo de la Comisión Europea.</li>
          <li>No vendo ni cedo tus datos a nadie.</li>
        </ul>
      </section>
      <section>
        <h2>Cuánto tiempo</h2>
        <ul>
          <li>Mientras dura tu cohorte y 12 meses más, para recolocarte o avisarte de la siguiente.</li>
          <li>Si no entras, borro tu solicitud a los 12 meses.</li>
          <li>Los datos de pago y facturas, el tiempo que exige la ley (hasta 6 años).</li>
          <li>Las grabaciones de vídeo se borran a los 30 días.</li>
        </ul>
      </section>
      <section>
        <h2>Edad</h2>
        <p>La cohorte 1 es solo para mayores de 18. Si tienes entre 14 y 17, guardo tu solicitud en la lista de espera de una cohorte posterior. Menores de 14 no pueden apuntarse.</p>
      </section>
      <section>
        <h2>Tus derechos</h2>
        <p>
          Puedes pedirme ver, corregir, borrar o llevarte tus datos, o que deje de usarlos, escribiendo a <Legal value={email} missing="email de contacto (CONTACT_EMAIL)" />. Si crees que no lo hago bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).
        </p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>Solo uso una cookie técnica para mantener tu sesión abierta. No hay cookies de analítica ni de publicidad.</p>
      </section>
    </LegalPage>
  );
}
