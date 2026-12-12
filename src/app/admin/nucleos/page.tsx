import { AdminTabs, loadAdminData, NucleosBoard } from '@/features/admin';
import { requireAdmin } from '@/shared/auth';

export default async function NucleosPage() {
  await requireAdmin();
  const data = await loadAdminData();
  return (
    <>
      <AdminTabs active="nucleos" />
      <NucleosBoard data={data} now={new Date()} />
    </>
  );
}
