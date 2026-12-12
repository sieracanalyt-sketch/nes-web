import { WEEK6_NAMES } from '@/features/calls';
import { CheckoutList, listCheckouts, proofLinks } from '@/features/checkouts';
import { getCohortContext, nextCall, weekOf, weekStart } from '@/features/cohort';
import { listGoals, NucleoGoals } from '@/features/goals';
import { listNucleoMembers } from '@/features/members';
import { activePairFor, hoursLeftToReact, listPairs, listReactions, PairCard, pairWeekCounts, shouldNudge, type PairView } from '@/features/pairs';
import { listWildcards, MAX_WILDCARDS, memberWeekCount, NucleoBar, nucleoWeek, weekDone, weeklyStreak, WildcardCard } from '@/features/scoring';
import { requireMemberPage } from '@/shared/auth';
import { Card } from '@/shared/ui';
import { NoNucleo } from '@/shared/ui/NoNucleo';

const callFmt = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', hour: '2-digit', minute: '2-digit' });

export default async function NucleoPage() {
  const member = await requireMemberPage();
  if (!member.nucleo_id) return <NoNucleo />;
  const ctx = await getCohortContext(member.nucleo_id);
  if (!ctx) return <NoNucleo />;
  const now = new Date();
  const week = Math.max(1, weekOf(ctx.cohort.starts_on, now));

  const members = await listNucleoMembers(member.nucleo_id);
  const ids = members.map((m) => m.id);
  const [checkouts, wildcards, pairs, goals] = await Promise.all([
    listCheckouts(ids),
    listWildcards(ids),
    listPairs(member.nucleo_id),
    listGoals(ids, [week, week - 1]),
  ]);
  const thisWeek = nucleoWeek(members, checkouts, wildcards, week);
  const lastWeek = week > 1 ? nucleoWeek(members, checkouts, wildcards, week - 1).total : null;

  // Pair card
  const pair = activePairFor(pairs, member.id, week);
  let pairView: PairView | null = null;
  const weekCheckouts = checkouts.filter((c) => c.week === week);
  // The 24 h window can cross the Sunday→Monday change, so look at recent check-outs too.
  const recent = checkouts.filter((c) => hoursLeftToReact(new Date(c.created_at), now) > 0);
  const reactions = await listReactions([...new Set([...weekCheckouts, ...recent].map((c) => c.id))]);
  if (pair) {
    const partnerIds = pair.member_ids.filter((id) => id !== member.id);
    const partners = members.filter((m) => partnerIds.includes(m.id)).map((m) => ({ id: m.id, name: m.name, count: memberWeekCount(checkouts, m.id, week) }));
    const reacted = new Set(reactions.map((r) => r.checkout_id));
    const toReact = recent.find((c) => partnerIds.includes(c.member_id) && !c.minimal && !reacted.has(c.id));
    const silent = partners.find((p) => {
      const last = checkouts.find((c) => c.member_id === p.id && !c.minimal); // list is newest first
      return shouldNudge(last ? new Date(last.created_at) : null, weekStart(ctx.cohort.starts_on, 1), now);
    });
    pairView = {
      partners,
      pending: toReact ? { checkoutId: toReact.id, did: toReact.did, hoursLeft: hoursLeftToReact(new Date(toReact.created_at), now) } : null,
      nudge: silent?.name ?? null,
      rotatesWeek5: week < 5,
      pairWeekAlive: !pairWeekCounts([memberWeekCount(checkouts, member.id, week), ...partners.map((p) => p.count)]),
    };
  }

  // Wildcards and streak
  const mine = wildcards.filter((w) => w.member_id === member.id);
  const me = members.find((m) => m.id === member.id);
  const streak = weeklyStreak((w) => weekDone(memberWeekCount(checkouts, member.id, w), mine.some((x) => x.week === w)), week, me?.joined_week ?? 1);

  const call = nextCall(ctx.nucleo.call_weekday, ctx.nucleo.call_time, now);
  const reactionText = Object.fromEntries(reactions.map((r) => [r.checkout_id, r.body]));
  const links = await proofLinks(weekCheckouts);
  const names = Object.fromEntries(members.map((m) => [m.id, m.name]));

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-ink-3">{ctx.cohort.name} · Semana {week} de {ctx.cohort.weeks}</p>
        <h1 className="mt-0.5 text-xl font-semibold">{ctx.nucleo.name}</h1>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <NucleoBar {...thisWeek} lastWeekTotal={lastWeek} />
          <NucleoGoals members={members} goals={goals} week={week} />
          <Card title="Pruebas del Núcleo esta semana">
            <CheckoutList items={weekCheckouts.map((c) => ({ ...c, did: `${names[c.member_id] ?? ''}: ${c.did}` }))} links={links} reactions={reactionText} />
          </Card>
        </div>
        <div className="space-y-4">
          <PairCard view={pairView} />
          <Card title="Próxima llamada">
            <p className="text-sm capitalize text-ink">{callFmt.format(call)}</p>
            <p className="mt-1 text-xs text-ink-3">Siempre el mismo hueco. Se hace con quien venga.</p>
            {ctx.nucleo.week6_call && <p className="mt-2 text-xs text-ink-2">Semana 6: {WEEK6_NAMES[ctx.nucleo.week6_call]}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {ctx.nucleo.meet_url && (
                <a href={ctx.nucleo.meet_url} target="_blank" rel="noreferrer noopener" className="inline-flex rounded-md border border-line px-3 py-1.5 text-sm text-ink-2 transition-colors hover:border-white/20 hover:text-ink">
                  Abrir Meet
                </a>
              )}
              {ctx.nucleo.whatsapp_url && (
                <a href={ctx.nucleo.whatsapp_url} target="_blank" rel="noreferrer noopener" className="inline-flex rounded-md border border-line px-3 py-1.5 text-sm text-ink-2 transition-colors hover:border-white/20 hover:text-ink">
                  Grupo de WhatsApp
                </a>
              )}
            </div>
          </Card>
          <WildcardCard left={MAX_WILDCARDS - mine.length} usedThisWeek={mine.some((w) => w.week === week)} streak={streak} />
        </div>
      </div>
    </div>
  );
}
