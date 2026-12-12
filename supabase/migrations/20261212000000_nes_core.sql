-- NES core: cohorts, Núcleos, members and the weekly dynamics.
-- Every public table has RLS on. Asier edits cohorts/Núcleos/pairs in Supabase Studio
-- (service role); members only touch their own rows.

-- ───────────── Tables ─────────────

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 80),
  starts_on date not null check (extract(isodow from starts_on) = 1), -- Monday of week 1
  weeks int not null default 8 check (weeks between 1 and 16)
);

create table public.nucleos (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts(id),
  name text not null check (char_length(name) <= 80),
  call_weekday int not null check (call_weekday between 1 and 7), -- 1 = Monday (ISO)
  call_time time not null,
  meet_url text check (char_length(meet_url) <= 2048),
  week6_call text check (week6_call in ('video_review', 'tough_client', 'live_client'))
);

create table public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  nucleo_id uuid references public.nucleos(id),
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'active' check (status in ('active', 'observer', 'left')),
  joined_week int not null default 1 check (joined_week between 1 and 16),
  -- onboarding: fixed call slot vote + the 4 questions that pick the week-6 call
  slot_votes text[] not null default '{}' check (array_length(slot_votes, 1) is null or array_length(slot_votes, 1) <= 6),
  talks_to_customers boolean,
  has_something_to_show boolean,
  will_sell_or_pitch boolean,
  biggest_fear text check (biggest_fear in ('selling', 'showing', 'deciding')),
  consent_chat_analysis boolean not null default false,
  consent_call_recording boolean not null default false,
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.pairs (
  id uuid primary key default gen_random_uuid(),
  nucleo_id uuid not null references public.nucleos(id),
  member_ids uuid[] not null check (array_length(member_ids, 1) between 2 and 3), -- trio if a pair breaks
  from_week int not null default 1,
  to_week int -- null = still active; rotation in week 5
);

create table public.weekly_goals (
  member_id uuid not null references public.members(id) on delete cascade,
  week int not null check (week between 1 and 16),
  action text not null check (action ~ '\d' and char_length(action) <= 140),
  done_if text not null check (char_length(done_if) between 1 and 280),
  confidence int not null check (confidence between 0 and 100 and confidence % 10 = 0),
  if_then jsonb not null default '[]' check (jsonb_typeof(if_then) = 'array' and jsonb_array_length(if_then) <= 3),
  achieved boolean,
  updated_at timestamptz not null default now(),
  primary key (member_id, week)
);

create table public.checkouts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  week int not null check (week between 1 and 16),
  created_at timestamptz not null default now(),
  did text not null check (char_length(did) between 1 and 500),
  next text check (char_length(next) <= 500),
  proof_url text not null check (char_length(proof_url) between 1 and 2048),
  minimal boolean not null default false,       -- 2-minute version: never counts
  counts_double boolean not null default false  -- comeback bonus: set by the server only
);
create index checkouts_member_week on public.checkouts (member_id, week);

create table public.reactions (
  checkout_id uuid primary key references public.checkouts(id) on delete cascade,
  from_member uuid not null references public.members(id) on delete cascade,
  body text not null check (char_length(body) between 15 and 280),
  created_at timestamptz not null default now() -- late if > 24 h after the check-out
);

create table public.wildcards_used (
  member_id uuid not null references public.members(id) on delete cascade,
  week int not null check (week between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (member_id, week)
);

create table public.sunday_closes (
  member_id uuid not null references public.members(id) on delete cascade,
  week int not null check (week between 1 and 16),
  achieved boolean not null,
  energy int not null check (energy between 1 and 10),
  thanks_to uuid references public.members(id),
  thanks_for text check (char_length(thanks_for) <= 280),
  change text check (char_length(change) <= 280),
  created_at timestamptz not null default now(),
  primary key (member_id, week)
);

-- Public application form (landing). Written only by the server (service role).
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254),
  name text not null check (char_length(name) between 1 and 80),
  age int not null check (age between 14 and 99),
  project text not null check (char_length(project) between 1 and 500),
  hours_per_week int not null check (hours_per_week between 1 and 80),
  friend_email text check (char_length(friend_email) <= 254),
  entry_task_url text check (char_length(entry_task_url) <= 2048),
  created_at timestamptz not null default now()
);

-- ───────────── Helpers (security definer, fixed search_path) ─────────────

create or replace function public.my_nucleo_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select nucleo_id from public.members where id = (select auth.uid())
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.members where id = (select auth.uid())), false)
$$;

-- Current cohort week for a member (Europe/Madrid), used to stamp rows server-side.
create or replace function public.current_week_for(p_member uuid) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(1, ((now() at time zone 'Europe/Madrid')::date - c.starts_on) / 7 + 1)::int
  from public.members m
  join public.nucleos n on n.id = m.nucleo_id
  join public.cohorts c on c.id = n.cohort_id
  where m.id = p_member
$$;

revoke execute on function public.current_week_for(uuid) from public, anon;

-- Stamp week and clear server-only fields on new check-outs.
create or replace function public.checkouts_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_joined int;
  v_starts date;
  v_prev int;
  v_week_start timestamptz;
begin
  new.week := public.current_week_for(new.member_id);
  if new.week is null then
    raise exception 'member has no Núcleo yet';
  end if;
  new.created_at := now();
  new.counts_double := false;

  -- Comeback counts double (mirror of features/scoring/domain.ts qualifiesForComeback):
  -- missed last week (under 3, no wildcard), first counting check-out of this week,
  -- within 48 h of Monday 00:00 Madrid, max 2 per cohort.
  if not new.minimal and new.week >= 2 then
    select m.joined_week, c.starts_on into v_joined, v_starts
    from public.members m
    join public.nucleos n on n.id = m.nucleo_id
    join public.cohorts c on c.id = n.cohort_id
    where m.id = new.member_id;

    select least(3, coalesce(sum(case when x.counts_double then 2 else 1 end), 0))
      into v_prev
      from public.checkouts x
      where x.member_id = new.member_id and x.week = new.week - 1 and not x.minimal;

    v_week_start := ((v_starts + (new.week - 1) * 7)::timestamp at time zone 'Europe/Madrid');

    if new.week - 1 >= v_joined
       and v_prev < 3
       and not exists (select 1 from public.wildcards_used w where w.member_id = new.member_id and w.week = new.week - 1)
       and not exists (select 1 from public.checkouts x where x.member_id = new.member_id and x.week = new.week and not x.minimal)
       and (select count(*) from public.checkouts x where x.member_id = new.member_id and x.counts_double) < 2
       and now() - v_week_start <= interval '48 hours'
    then
      new.counts_double := true;
    end if;
  end if;
  return new;
end $$;

create trigger checkouts_stamp before insert on public.checkouts
for each row execute function public.checkouts_before_insert();

-- Max 2 wildcards per member per cohort.
create or replace function public.wildcards_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.wildcards_used where member_id = new.member_id) >= 2 then
    raise exception 'no wildcards left';
  end if;
  return new;
end $$;

create trigger wildcards_max_two before insert on public.wildcards_used
for each row execute function public.wildcards_limit();

-- ───────────── RLS ─────────────

alter table public.cohorts enable row level security;
alter table public.nucleos enable row level security;
alter table public.members enable row level security;
alter table public.pairs enable row level security;
alter table public.weekly_goals enable row level security;
alter table public.checkouts enable row level security;
alter table public.reactions enable row level security;
alter table public.wildcards_used enable row level security;
alter table public.sunday_closes enable row level security;
alter table public.applications enable row level security; -- no policies: service role only

create policy cohorts_read on public.cohorts for select to authenticated
  using (id in (select n.cohort_id from public.nucleos n where n.id = (select public.my_nucleo_id())) or (select public.is_admin()));

create policy nucleos_read on public.nucleos for select to authenticated
  using (id = (select public.my_nucleo_id()) or (select public.is_admin()));

create policy members_read on public.members for select to authenticated
  using (id = (select auth.uid()) or nucleo_id = (select public.my_nucleo_id()) or (select public.is_admin()));
create policy members_insert_self on public.members for insert to authenticated
  with check (id = (select auth.uid()) and role = 'member' and status = 'active' and nucleo_id is null);
create policy members_update_self on public.members for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Members may only change their own onboarding fields, never nucleo/role/status.
revoke update on public.members from authenticated;
grant update (display_name, slot_votes, talks_to_customers, has_something_to_show,
  will_sell_or_pitch, biggest_fear, consent_chat_analysis, consent_call_recording, onboarded_at)
  on public.members to authenticated;
revoke insert on public.members from authenticated;
grant insert (id, display_name, slot_votes, talks_to_customers, has_something_to_show,
  will_sell_or_pitch, biggest_fear, consent_chat_analysis, consent_call_recording, onboarded_at)
  on public.members to authenticated;

create policy pairs_read on public.pairs for select to authenticated
  using (nucleo_id = (select public.my_nucleo_id()) or (select public.is_admin()));

-- Rows of people in my Núcleo
create policy goals_read on public.weekly_goals for select to authenticated
  using (member_id in (select m.id from public.members m where m.nucleo_id = (select public.my_nucleo_id())) or (select public.is_admin()));
create policy goals_insert on public.weekly_goals for insert to authenticated
  with check (member_id = (select auth.uid()));
create policy goals_update on public.weekly_goals for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));

create policy checkouts_read on public.checkouts for select to authenticated
  using (member_id in (select m.id from public.members m where m.nucleo_id = (select public.my_nucleo_id())) or (select public.is_admin()));
create policy checkouts_insert on public.checkouts for insert to authenticated
  with check (member_id = (select auth.uid()) and (select public.my_nucleo_id()) is not null);
revoke insert on public.checkouts from authenticated;
grant insert (member_id, did, next, proof_url, minimal) on public.checkouts to authenticated;
-- No update/delete for members: proof history is immutable.

create policy reactions_read on public.reactions for select to authenticated
  using (from_member in (select m.id from public.members m where m.nucleo_id = (select public.my_nucleo_id())) or (select public.is_admin()));
create policy reactions_insert_partner on public.reactions for insert to authenticated
  with check (
    from_member = (select auth.uid())
    and exists (
      select 1 from public.checkouts c
      join public.pairs p on c.member_id = any (p.member_ids)
      where c.id = checkout_id
        and c.member_id <> (select auth.uid())
        and (select auth.uid()) = any (p.member_ids)
        and c.week >= p.from_week and (p.to_week is null or c.week <= p.to_week)
    )
  );

create policy wildcards_read on public.wildcards_used for select to authenticated
  using (member_id in (select m.id from public.members m where m.nucleo_id = (select public.my_nucleo_id())) or (select public.is_admin()));
create policy wildcards_insert on public.wildcards_used for insert to authenticated
  with check (member_id = (select auth.uid()));

create policy closes_read on public.sunday_closes for select to authenticated
  using (member_id in (select m.id from public.members m where m.nucleo_id = (select public.my_nucleo_id())) or (select public.is_admin()));
create policy closes_insert on public.sunday_closes for insert to authenticated
  with check (member_id = (select auth.uid()));
create policy closes_update on public.sunday_closes for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));

-- ───────────── Storage: proofs ─────────────
-- Path: <nucleo_id>/<member_id>/<file>. Readable by your Núcleo, writable only in your folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy proofs_read on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = (select public.my_nucleo_id())::text);
create policy proofs_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'proofs'
    and (storage.foldername(name))[1] = (select public.my_nucleo_id())::text
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
