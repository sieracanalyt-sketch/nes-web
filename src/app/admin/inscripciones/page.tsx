import { AdminTabs, buildPeople, cohortPhase, countByStage, FunnelBoard, loadFunnelData } from '@/features/admin';
import { currentPrice } from '@/features/payments';
import { requireAdmin } from '@/shared/auth';

export default async function SignupsPage() {
  await requireAdmin();
  const d = await loadFunnelData();
  const now = new Date();
  const people = buildPeople(d);
  const cohortName = Object.fromEntries(d.cohorts.map((c) => [c.id, c.name]));
  const open = new Set(d.cohorts.filter((c) => cohortPhase(c.starts_on, c.weeks, now) !== 'finished').map((c) => c.id));
  const nucleos = d.nucleos
    .filter((n) => open.has(n.cohort_id))
    .map((n) => ({ id: n.id, label: `${n.name} · ${cohortName[n.cohort_id] ?? ''}` }));
  return (
    <>
      <AdminTabs active="signups" />
      <FunnelBoard people={people} counts={countByStage(people)} nucleos={nucleos} priceEur={currentPrice().eur} />
    </>
  );
}
