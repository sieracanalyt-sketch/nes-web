-- Local/staging only (`supabase db reset`). Fake data, never real members. Production never runs this file.
-- Everything else (cohorts, Núcleos, placing people, pairs) is done from /admin in the app.
insert into public.cohorts (id, name, starts_on) values
  ('10000000-0000-0000-0000-000000000001', 'Cohorte 1', '2027-01-11')
on conflict do nothing;
insert into public.nucleos (id, cohort_id, name, call_weekday, call_time, meet_url, week6_call) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Faro', 1, '21:00', 'https://meet.google.com/xxx-xxxx-xxx', 'video_review')
on conflict do nothing;

-- Make yourself admin (once): sign in on the site, then run this with your email in the SQL editor.
-- insert into public.members (id, display_name, role, onboarded_at)
-- select id, 'Asier', 'admin', now() from auth.users where email = 'YOUR-EMAIL'
-- on conflict (id) do update set role = 'admin';
