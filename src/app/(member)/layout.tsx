import { Suspense } from 'react';
import { requireMemberPage } from '@/shared/auth';
import { BottomNav, TopNav } from '@/shared/ui/Nav';
import { PageSkeleton } from '@/shared/ui/Skeleton';

async function MemberShell({ children }: { children: React.ReactNode }) {
  const member = await requireMemberPage();
  return (
    <>
      <TopNav name={member.display_name} isAdmin={member.role === 'admin'} />
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:pb-10">{children}</main>
      <BottomNav />
    </>
  );
}

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MemberShell>{children}</MemberShell>
    </Suspense>
  );
}
