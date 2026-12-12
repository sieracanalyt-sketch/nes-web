import 'server-only';
import { getCohortContext, type CohortContext } from './repo';
import { weekOf } from './domain';
import { getMember, type Member } from '@/shared/auth';

export type MemberContext = { member: Member & { nucleo_id: string }; ctx: CohortContext; week: number };

/** For actions: the signed-in member, their Núcleo/cohort and the current week. Null if any is missing. */
export async function loadMemberContext(): Promise<MemberContext | null> {
  const member = await getMember();
  if (!member || !member.nucleo_id || member.status !== 'active') return null;
  const ctx = await getCohortContext(member.nucleo_id);
  if (!ctx) return null;
  return { member: { ...member, nucleo_id: member.nucleo_id }, ctx, week: weekOf(ctx.cohort.starts_on, new Date()) };
}
