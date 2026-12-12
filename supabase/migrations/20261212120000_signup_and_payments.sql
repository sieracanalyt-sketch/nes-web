-- Signup path for the Jan 7 launch:
--   apply → 48 h entry task → Asier accepts → pays (Stripe Payment Link) → onboarding → Núcleo.
-- Plus: payments table (written by the Stripe webhook or by Asier by hand), WhatsApp number
-- in onboarding, WhatsApp group link per Núcleo, and the Monday-goal lock enforced in the DB.

-- ───────────── Applications: status, YC-style questions, entry task ─────────────

alter table public.applications
  add column status text not null default 'applied'
    check (status in ('applied', 'accepted', 'rejected', 'waitlist')),
  add column priority_one boolean,
  add column occupation text check (occupation in ('student', 'employed', 'both', 'full_time', 'other')),
  add column source text check (char_length(source) <= 120),
  add column entry_task_note text check (char_length(entry_task_note) <= 500),
  add column entry_task_at timestamptz,
  add column reviewed_at timestamptz;

alter table public.applications
  add constraint applications_email_lowercase check (email = lower(email)),
  add constraint applications_entry_task_https check (entry_task_url is null or entry_task_url ~ '^https://');

-- The server stamps the time of the entry task and of Asier's decision; nobody can fake them.
create or replace function public.applications_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.entry_task_url is distinct from old.entry_task_url then
    new.entry_task_at := case when new.entry_task_url is null then null else now() end;
  end if;
  if new.status is distinct from old.status then
    new.reviewed_at := now();
  end if;
  return new;
end $$;

create trigger applications_stamp before update on public.applications
for each row execute function public.applications_before_update();

-- An applicant reads their own application (matched by the verified email in their login token)
-- and can only write the entry task. Status, age, etc. are changed by Asier (service role).
create policy applications_read_own on public.applications for select to authenticated
  using (email = lower((select auth.jwt()) ->> 'email'));
create policy applications_update_own_task on public.applications for update to authenticated
  using (email = lower((select auth.jwt()) ->> 'email') and status in ('applied', 'accepted'))
  with check (email = lower((select auth.jwt()) ->> 'email'));
revoke insert, update, delete on public.applications from anon, authenticated;
grant update (entry_task_url, entry_task_note) on public.applications to authenticated;

-- ───────────── Payments ─────────────
-- One row per paid Stripe Checkout Session (Payment Link), or a manual row added by Asier.
-- user_id comes from the Payment Link's client_reference_id; no FK so a tampered id can't
-- make the webhook fail forever. Matching also works by email.

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text unique check (char_length(stripe_session_id) <= 255),
  stripe_payment_intent text check (char_length(stripe_payment_intent) <= 255), -- to mark refunds
  email text not null check (char_length(email) <= 254 and email = lower(email)),
  user_id uuid,
  amount_cents int not null check (amount_cents between 0 and 1000000),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  method text not null default 'stripe' check (method in ('stripe', 'manual')),
  refunded boolean not null default false,
  created_at timestamptz not null default now()
);
create index payments_email on public.payments (email);
create index payments_user on public.payments (user_id);
create index payments_intent on public.payments (stripe_payment_intent);

alter table public.payments enable row level security;
create policy payments_read_own on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or email = lower((select auth.jwt()) ->> 'email') or (select public.is_admin()));
revoke insert, update, delete on public.payments from anon, authenticated;

-- ───────────── Members: WhatsApp number and exam dates (onboarding) ─────────────

alter table public.members
  add column phone text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  add column exam_dates text check (char_length(exam_dates) <= 280);

grant insert (phone, exam_dates) on public.members to authenticated;
grant update (phone, exam_dates) on public.members to authenticated;

-- Núcleo mates may read each other's name and onboarding answers, never phone or exam dates
-- (Asier reads those with the service role to build the WhatsApp groups).
revoke select on public.members from anon, authenticated;
grant select (id, display_name, nucleo_id, role, status, joined_week, slot_votes, talks_to_customers,
  has_something_to_show, will_sell_or_pitch, biggest_fear, consent_chat_analysis, consent_call_recording,
  onboarded_at, created_at) on public.members to authenticated;

-- ───────────── Núcleos: WhatsApp group link; links must be https ─────────────

alter table public.nucleos
  add column whatsapp_url text check (char_length(whatsapp_url) <= 2048 and whatsapp_url ~ '^https://');
alter table public.nucleos
  add constraint nucleos_meet_https check (meet_url is null or meet_url ~ '^https://');

-- ───────────── Monday goal: lock enforced by the DB ─────────────
-- Mirror of features/cohort/domain.ts isGoalEditable: all of week 1, then only Mondays (Madrid).
-- The week is stamped by the server. Changing only `achieved` (Sunday close) is always allowed.
-- Requests without a signed-in user (Supabase Studio, service role) skip the guard so Asier can fix rows.

create or replace function public.weekly_goals_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_week int;
  v_editable boolean;
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  v_week := public.current_week_for(new.member_id);
  if v_week is null then
    raise exception 'member has no Núcleo yet';
  end if;
  v_editable := v_week = 1 or extract(isodow from (now() at time zone 'Europe/Madrid')) = 1;
  if tg_op = 'INSERT' then
    new.week := v_week;
    new.achieved := null;
    if not v_editable then
      raise exception 'goal locked: it can only be set on Monday';
    end if;
  else
    if new.week <> old.week or new.member_id <> old.member_id then
      raise exception 'goal week cannot change';
    end if;
    if (new.action, new.done_if, new.confidence, new.if_then)
         is distinct from (old.action, old.done_if, old.confidence, old.if_then)
       and not (v_editable and old.week = v_week) then
      raise exception 'goal locked: it can only be changed on Monday';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger weekly_goals_guard before insert or update on public.weekly_goals
for each row execute function public.weekly_goals_guard();

-- ───────────── Indexes for the foreign keys the RLS policies join on (Supabase advisor) ─────────────

create index if not exists members_nucleo on public.members (nucleo_id);
create index if not exists nucleos_cohort on public.nucleos (cohort_id);
create index if not exists pairs_nucleo on public.pairs (nucleo_id);
create index if not exists reactions_from_member on public.reactions (from_member);
create index if not exists sunday_closes_thanks_to on public.sunday_closes (thanks_to);
