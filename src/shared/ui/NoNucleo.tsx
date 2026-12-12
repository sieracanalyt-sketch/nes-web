import { Card, LinkButton } from './index';

export function NoNucleo() {
  return (
    <Card title="Todavía no tienes Núcleo">
      <p className="text-sm text-ink-2">Formo los Núcleos a mano cuando cierra la ola, con tus respuestas del formulario. Te aviso por WhatsApp en cuanto esté.</p>
      <div className="mt-4">
        <LinkButton href="/inscripcion" variant="ghost">Ver mi inscripción</LinkButton>
      </div>
    </Card>
  );
}
