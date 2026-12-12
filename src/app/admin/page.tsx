import { AdminTabs, loadAdminData, MondayReview } from '@/features/admin';
import { requireAdmin } from '@/shared/auth';

export default async function AdminPage() {
  await requireAdmin(); // the layout checks too; pages must not rely on it alone
  const data = await loadAdminData();
  const now = new Date();
  const unplaced = data.members.filter((m) => !m.nucleo_id && m.onboarded_at && m.role !== 'admin').length;
  return (
    <>
      <AdminTabs active="review" />
      <MondayReview data={data} now={now} unplaced={unplaced} />
    </>
  );
}
