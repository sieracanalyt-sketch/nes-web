-- Staging/local only. Fake data, never real members.
-- After signing in once with two test emails, put their auth ids below and run this file.
insert into public.cohorts (id, name, starts_on) values
  ('10000000-0000-0000-0000-000000000001', 'Cohorte 1', '2027-01-11')
on conflict do nothing;
insert into public.nucleos (id, cohort_id, name, call_weekday, call_time, meet_url, week6_call) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Faro', 1, '21:00', 'https://meet.google.com/xxx-xxxx-xxx', 'video_review')
on conflict do nothing;
-- update public.members set nucleo_id = '20000000-0000-0000-0000-000000000001' where id in ('<test-user-1>', '<test-user-2>');
-- insert into public.pairs (nucleo_id, member_ids) values ('20000000-0000-0000-0000-000000000001', array['<test-user-1>', '<test-user-2>']::uuid[]);
-- update public.members set role = 'admin' where id = '<your-user-id>';
