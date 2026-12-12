import { Suspense } from 'react';
import { requireAdmin } from '@/shared/auth';
import { TopNav } from '@/shared/ui/Nav';
import { PageSkeleton } from '@/shared/ui/Skeleton';

async function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <>
      <TopNav name={admin.display_name} isAdmin />
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-6">{children}</main>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
