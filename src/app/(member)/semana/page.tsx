import { listCheckouts, CheckoutList, proofLinks } from '@/features/checkouts';
import { getCohortContext, isGoalEditable, openSundayCloseWeek, weekOf } from '@/features/cohort';
import { GoalForm, GoalSummary, listGoals, needsLearningGoal } from '@/features/goals';
import { listNucleoMembers } from '@/features/members';
import { memberWeekCount } from '@/features/scoring';
import { listCloses, SundayCloseForm } from '@/features/sunday-close';
import { requireMemberPage } from '@/shared/auth';
import { Card, LinkButton } from '@/shared/ui';
import { NoNucleo } from '@/shared/ui/NoNucleo';

export default async function SemanaPage() {
  const member = await requireMemberPage();
  if (!member.nucleo_id) return <NoNucleo />;
  const ctx = await getCohortContext(member.nucleo_id);
  if (!ctx) return <NoNucleo />;
  const now = new Date();
  const week = weekOf(ctx.cohort.starts_on, now);
  if (week < 1) {
    return (
      <Card title={`${ctx.nucleo.name} · empieza el ${ctx.cohort.starts_on}`}>
        <p className="text-sm text-ink-2">La temporada aún no ha empezado. En la llamada de arranque escribes tu primer objetivo aquí.</p>
      </Card>
    );
  }

  const [goals, checkouts, closes, mates] = await Promise.all([
    listGoals([member.id], [week, week - 1, week - 2]),
    listCheckouts([member.id]),
    listCloses([member.id]),
    listNucleoMembers(member.nucleo_id),
  ]);
  const goal = goals.find((g) => g.week === week) ?? null;
  const editable = isGoalEditable(ctx.cohort.starts_on, week, now);
  const learning = needsLearningGoal([goals.find((g) => g.week === week - 1), goals.find((g) => g.week === week - 2)]);
  const thisWeek = checkouts.filter((c) => c.week === week);
  const count = memberWeekCount(checkouts, member.id, week);
  const links = await proofLinks(thisWeek);
  const closeWeek = openSundayCloseWeek(ctx.cohort.starts_on, now);
  const closed = closeWeek !== null && closes.some((c) => c.week === closeWeek);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-ink-3">
          {ctx.cohort.name} · Semana {week} de {ctx.cohort.weeks}
        </p>
        <h1 className="mt-0.5 text-xl font-semibold">{ctx.nucleo.name}</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Objetivo del lunes" subtitle={editable ? 'Se cierra el lunes a las 23:59. El domingo contestas sí o no.' : 'Fijado para esta semana.'}>
          {editable ? <GoalForm initial={goal} learningGoal={learning} /> : goal ? <GoalSummary goal={goal} /> : <p className="text-sm text-ink-3">No pusiste objetivo esta semana. El lunes que viene se abre otra vez.</p>}
        </Card>

        <Card title="Check-outs con prueba" subtitle={`${count} de 3 esta semana`} right={<LinkButton href="/checkout/new">Subir</LinkButton>}>
          <CheckoutList items={thisWeek} links={links} />
          <p className="mt-3 text-xs text-ink-3">La versión mínima de 2 minutos mantiene tu hilo, pero no suma al marcador.</p>
        </Card>
      </div>

      <Card title="Cierre del domingo" subtitle="Se abre el domingo a las 18:00 y se cierra el lunes a las 12:00.">
        {closeWeek === null ? (
          <p className="text-sm text-ink-3">Todavía no está abierto.</p>
        ) : closed ? (
          <p className="text-sm text-ok">Semana {closeWeek} cerrada.</p>
        ) : (
          <SundayCloseForm mates={mates.filter((m) => m.id !== member.id)} />
        )}
      </Card>
    </div>
  );
}
