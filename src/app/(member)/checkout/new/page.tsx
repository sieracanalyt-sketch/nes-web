import { CheckoutForm } from '@/features/checkouts';
import { requireMemberPage } from '@/shared/auth';
import { Card } from '@/shared/ui';
import { NoNucleo } from '@/shared/ui/NoNucleo';

export default async function NewCheckoutPage() {
  const member = await requireMemberPage();
  if (!member.nucleo_id) return <NoNucleo />;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">Subir check-out</h1>
      <Card subtitle="Sin prueba no cuenta: una captura, una foto o un enlace a lo que has hecho.">
        <CheckoutForm />
      </Card>
    </div>
  );
}
