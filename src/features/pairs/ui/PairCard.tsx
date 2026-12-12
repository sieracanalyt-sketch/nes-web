import { Avatar, Card } from '@/shared/ui';
import { ReactionForm } from './ReactionForm';

export type PairView = {
  partners: { id: string; name: string; count: number }[];
  pending: { checkoutId: string; did: string; hoursLeft: number } | null;
  nudge: string | null;
  rotatesWeek5: boolean;
  pairWeekAlive: boolean;
};

export function PairCard({ view }: { view: PairView | null }) {
  if (!view) {
    return (
      <Card title="Tu binomio">
        <p className="text-sm text-ink-3">Te asigno binomio en la llamada de arranque.</p>
      </Card>
    );
  }
  return (
    <Card title="Tu binomio" right={view.rotatesWeek5 ? <span className="text-xs text-ink-3">Rota en la semana 5</span> : null}>
      <ul className="space-y-2">
        {view.partners.map((p) => (
          <li key={p.id} className="flex items-center gap-2 text-sm">
            <Avatar name={p.name} />
            <span className="text-ink">{p.name}</span>
            <span className="text-ink-3">· {p.count} de 3 pruebas</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-3">
        {view.pairWeekAlive ? 'Semana de pareja en juego: cuenta si los dos llegáis a 3.' : 'La semana de pareja cuenta si los dos llegáis a 3.'}
      </p>
      {view.nudge && (
        <p className="mt-3 rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn">
          {view.nudge} lleva 48 h sin prueba. Escríbele tú primero por WhatsApp.
        </p>
      )}
      {view.pending && (
        <div className="mt-4 space-y-2 border-t border-line pt-3">
          <p className="text-xs text-ink-2">
            Te quedan <strong className="text-ink">{view.pending.hoursLeft} h</strong> para reaccionar a su prueba
          </p>
          <p className="text-sm text-ink">«{view.pending.did}»</p>
          <ReactionForm checkoutId={view.pending.checkoutId} />
        </div>
      )}
    </Card>
  );
}
