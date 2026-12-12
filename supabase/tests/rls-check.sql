-- RLS and rule checks. Run with supabase/tests/run-local.sh. Every check raises on failure.
\set ON_ERROR_STOP on
-- Fixture: cohort started 2 weeks ago (week 3 now), 2 Núcleos, 4 people.
insert into auth.users values
 ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'),
 ('00000000-0000-0000-0000-00000000000c'), ('00000000-0000-0000-0000-00000000000d');
insert into public.cohorts (id, name, starts_on) values
 ('10000000-0000-0000-0000-000000000001', 'Cohorte test',
  (date_trunc('week', (now() at time zone 'Europe/Madrid'))::date - 14));
insert into public.nucleos (id, cohort_id, name, call_weekday, call_time) values
 ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Faro', 1, '21:00'),
 ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Ancla', 2, '21:00');
insert into public.members (id, display_name, nucleo_id, onboarded_at) values
 ('00000000-0000-0000-0000-00000000000a', 'Ana', '20000000-0000-0000-0000-000000000001', now()),
 ('00000000-0000-0000-0000-00000000000b', 'Bea', '20000000-0000-0000-0000-000000000001', now()),
 ('00000000-0000-0000-0000-00000000000c', 'Carla', '20000000-0000-0000-0000-000000000001', now()),
 ('00000000-0000-0000-0000-00000000000d', 'Dani', '20000000-0000-0000-0000-000000000002', now());
insert into public.pairs (nucleo_id, member_ids) values
 ('20000000-0000-0000-0000-000000000001', array['00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b']::uuid[]);
-- Ana missed last week (week 2): 1 check-out only.
insert into public.checkouts (member_id, did, proof_url) values ('00000000-0000-0000-0000-00000000000a', 'old', 'https://x.co');
update public.checkouts set week = 2;
-- Signup path: Ana and Eva applied; Eva (no Núcleo yet) paid by hand. Bea's WhatsApp number is private.
insert into auth.users values ('00000000-0000-0000-0000-00000000000e');
insert into public.applications (email, name, age, project, hours_per_week) values
 ('ana@test.dev', 'Ana', 25, 'Una app para gimnasios', 10),
 ('eva@test.dev', 'Eva', 30, 'Una agencia de IA', 5);
insert into public.payments (email, amount_cents, method) values ('eva@test.dev', 100, 'manual');
update public.members set phone = '+34600111222' where id = '00000000-0000-0000-0000-00000000000b';

create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if not ok then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;

-- ── As Ana ──
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","email":"ana@test.dev"}', false);

select pg_temp.check((select count(*) from public.members) = 3, 'Ana sees only her Núcleo (3 members)');
select pg_temp.check((select count(*) from public.nucleos) = 1, 'Ana sees only her Núcleo row');

do $$ begin
  update public.members set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'FAILED: member could make herself admin';
exception when insufficient_privilege then raise notice 'ok: cannot change own role';
end $$;
do $$ begin
  update public.members set nucleo_id = '20000000-0000-0000-0000-000000000002' where id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'FAILED: member could move Núcleo';
exception when insufficient_privilege then raise notice 'ok: cannot change own Núcleo';
end $$;

-- Comeback: first counting check-out of week 3, inside 48 h? Depends on today; check the flag matches the rule.
insert into public.checkouts (member_id, did, proof_url) values ('00000000-0000-0000-0000-00000000000a', 'back', 'https://x.co/1');
select pg_temp.check(
  (select counts_double from public.checkouts where did = 'back')
  = (now() - ((date_trunc('week', (now() at time zone 'Europe/Madrid'))::date)::timestamp at time zone 'Europe/Madrid') <= interval '48 hours'),
  'comeback bonus matches the 48 h rule');
select pg_temp.check((select week from public.checkouts where did = 'back') = 3, 'week stamped by the server');
do $$ begin
  insert into public.checkouts (member_id, did, proof_url, counts_double) values ('00000000-0000-0000-0000-00000000000a', 'cheat', 'https://x', true);
  raise exception 'FAILED: client could set counts_double';
exception when insufficient_privilege then raise notice 'ok: client cannot set counts_double';
end $$;
do $$ begin
  insert into public.checkouts (member_id, did, proof_url) values ('00000000-0000-0000-0000-00000000000b', 'as Bea', 'https://x');
  raise exception 'FAILED: Ana inserted a check-out for Bea';
exception when insufficient_privilege then raise notice 'ok: cannot post for someone else';
end $$;
do $$ begin
  insert into public.checkouts (member_id, did, proof_url) values ('00000000-0000-0000-0000-00000000000a', 'no proof', '');
  raise exception 'FAILED: check-out without proof';
exception when check_violation then raise notice 'ok: proof required';
end $$;
-- Monday goal lock (DB mirror of isGoalEditable): on Monday the week is stamped by the server; any other day it's refused.
do $$
declare v_monday boolean := extract(isodow from (now() at time zone 'Europe/Madrid')) = 1;
begin
  begin
    insert into public.weekly_goals (member_id, week, action, done_if, confidence)
      values ('00000000-0000-0000-0000-00000000000a', 9, 'mandar 10 DMs', 'me responden 2', 50);
    if not v_monday then raise exception 'FAILED: goal saved outside Monday'; end if;
    if (select week from public.weekly_goals where member_id = '00000000-0000-0000-0000-00000000000a') <> 3 then
      raise exception 'FAILED: goal week not stamped by the server';
    end if;
    raise notice 'ok: Monday goal stamped to the current week';
  exception when raise_exception then
    if sqlerrm like 'FAILED%' or v_monday then raise; end if;
    raise notice 'ok: goal locked outside Monday';
  end;
end $$;

-- Signup: Ana sees only her own application, can write her entry task, and nothing else.
select pg_temp.check((select count(*) from public.applications) = 1, 'applicant sees only her own application');
update public.applications set entry_task_url = 'https://x.co/tarea', entry_task_note = '5 DMs enviados' where email = 'ana@test.dev';
select pg_temp.check((select entry_task_at is not null from public.applications where email = 'ana@test.dev'), 'entry task time stamped by the server');
do $$ begin
  update public.applications set status = 'accepted' where email = 'ana@test.dev';
  raise exception 'FAILED: applicant accepted herself';
exception when insufficient_privilege then raise notice 'ok: applicant cannot change her status';
end $$;
do $$ begin
  insert into public.applications (email, name, age, project, hours_per_week) values ('x@test.dev', 'X', 30, 'x', 1);
  raise exception 'FAILED: member inserted an application directly';
exception when insufficient_privilege then raise notice 'ok: applications are written by the server only';
end $$;
select pg_temp.check((select count(*) from public.payments) = 0, 'Ana sees no payments (she has none)');
do $$ begin
  insert into public.payments (email, amount_cents) values ('ana@test.dev', 100);
  raise exception 'FAILED: member marked herself as paid';
exception when insufficient_privilege then raise notice 'ok: only Stripe or Asier can record a payment';
end $$;
select pg_temp.check((select count(*) from public.members where display_name is not null) = 3, 'Núcleo names readable');
do $$ begin
  perform phone from public.members;
  raise exception 'FAILED: member can read WhatsApp numbers';
exception when insufficient_privilege then raise notice 'ok: WhatsApp numbers hidden from members';
end $$;

insert into public.wildcards_used (member_id, week) values ('00000000-0000-0000-0000-00000000000a', 4), ('00000000-0000-0000-0000-00000000000a', 5);
do $$ begin
  insert into public.wildcards_used (member_id, week) values ('00000000-0000-0000-0000-00000000000a', 6);
  raise exception 'FAILED: third wildcard';
exception when raise_exception then
  if sqlerrm like 'FAILED%' then raise; end if;
  raise notice 'ok: max 2 wildcards';
end $$;

-- Since the signup path, a member reads her OWN application (count checked above), never anyone else's.
select pg_temp.check((select count(*) from public.applications where email = 'eva@test.dev') = 0, 'other people''s applications hidden');

-- ── As Bea: partner reacts; Carla (not her pair) cannot ──
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
insert into public.reactions (checkout_id, from_member, body)
  select id, '00000000-0000-0000-0000-00000000000b', 'Buen regreso, esa landing ya convierte' from public.checkouts where did = 'back';
select pg_temp.check((select count(*) from public.reactions) = 1, 'pair partner can react');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
do $$ begin
  insert into public.reactions (checkout_id, from_member, body)
    select id, '00000000-0000-0000-0000-00000000000c', 'Esto no debería poder hacerlo' from public.checkouts where did = 'old';
  raise exception 'FAILED: non-partner reacted';
exception when insufficient_privilege then raise notice 'ok: only the pair can react';
end $$;

-- ── As Dani (other Núcleo): sees nothing from Faro ──
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
select pg_temp.check((select count(*) from public.checkouts) = 0, 'other Núcleo cannot see check-outs');
select pg_temp.check((select count(*) from public.members) = 1, 'other Núcleo sees only itself');
select pg_temp.check((select count(*) from public.reactions) = 0, 'other Núcleo cannot see reactions');

-- ── As Eva: applicant with a manual payment, no Núcleo ──
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000e', false);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e","email":"Eva@Test.dev"}', false);
select pg_temp.check((select count(*) from public.payments) = 1, 'applicant sees her own payment (email matched case-insensitively)');
select pg_temp.check((select count(*) from public.applications) = 1, 'Eva sees only her application');
select pg_temp.check((select count(*) from public.members) = 0, 'no Núcleo yet: Eva sees no members');
reset role;
update public.applications set status = 'rejected' where email = 'eva@test.dev';
select pg_temp.check((select reviewed_at is not null from public.applications where email = 'eva@test.dev'), 'decision time stamped');
set role authenticated;
do $$ declare n int; begin
  update public.applications set entry_task_url = 'https://x.co/late' where email = 'eva@test.dev';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED: a rejected applicant edited her task'; end if;
  raise notice 'ok: a rejected applicant cannot edit her task';
end $$;

-- ── No signed-in user (Studio / service role): DB constraints still hold ──
reset role;
select set_config('request.jwt.claim.sub', '', false);
select set_config('request.jwt.claims', '', false);
do $$ begin
  insert into public.weekly_goals (member_id, week, action, done_if, confidence) values ('00000000-0000-0000-0000-00000000000c', 3, 'mandar DMs', 'x', 50);
  raise exception 'FAILED: goal without a number';
exception when check_violation then raise notice 'ok: goal needs a number';
end $$;
do $$ begin
  update public.members set phone = '600 11 22 33' where id = '00000000-0000-0000-0000-00000000000c';
  raise exception 'FAILED: phone not normalized';
exception when check_violation then raise notice 'ok: phone stored as +<country><number>';
end $$;
do $$ begin
  insert into public.applications (email, name, age, project, hours_per_week) values ('Mixed@Case.dev', 'M', 30, 'x', 1);
  raise exception 'FAILED: uppercase email stored';
exception when check_violation then raise notice 'ok: emails stored lowercase';
end $$;
do $$ begin
  update public.nucleos set meet_url = 'javascript:alert(1)';
  raise exception 'FAILED: non-https Meet link';
exception when check_violation then raise notice 'ok: links must be https';
end $$;

-- ── Anonymous ──
reset role;
set role anon;
do $$ begin
  perform 1 from public.members;
  if found then raise exception 'FAILED: anon reads members'; end if;
  raise notice 'ok: anon sees no members';
exception when insufficient_privilege then raise notice 'ok: anon sees no members';
end $$;
reset role;
set role anon;
do $$ begin
  perform 1 from public.payments;
  if found then raise exception 'FAILED: anon reads payments'; end if;
  raise notice 'ok: anon sees no payments';
exception when insufficient_privilege then raise notice 'ok: anon sees no payments';
end $$;
reset role;
\echo ALL RLS CHECKS PASSED
