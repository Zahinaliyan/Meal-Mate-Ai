-- RLS and constraint tests for users_profiles (group a).
-- Runs in a transaction that is rolled back: nothing persists.
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- Helper: run a statement as the current role and return rows affected.
create function pg_temp.affected(stmt text) returns integer
language plpgsql as $$
declare n integer;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Test users A and B (fake, no passwords). The signup trigger creates profiles.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-00000000000a', 'user-a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000b', 'user-b@example.test', 'authenticated', 'authenticated');

select is(
  (select count(*)::int from public.users_profiles
    where id in ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b')),
  2, 'signup trigger creates a profile for each new auth user');

select is(
  (select household_size from public.users_profiles where id = '00000000-0000-4000-a000-00000000000a'),
  1, 'new profile gets default household_size 1');

-- Backdate A's updated_at so the trigger test can see it move.
update public.users_profiles set updated_at = now() - interval '1 day'
  where id = '00000000-0000-4000-a000-00000000000a';

-- ===== As user A =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

select is((select count(*)::int from public.users_profiles), 1,
  'A sees exactly one profile (their own)');
select is((select id from public.users_profiles), '00000000-0000-4000-a000-00000000000a'::uuid,
  'the profile A sees is their own');
select is(pg_temp.affected($$update public.users_profiles set household_size = 3, display_name = 'A'
  where id = '00000000-0000-4000-a000-00000000000a'$$), 1, 'A can update their own profile');
select is((select household_size from public.users_profiles), 3, 'A''s update is saved');
select is((select updated_at from public.users_profiles), now(), 'updated_at trigger sets updated_at on update');

select throws_ok($$insert into public.users_profiles (id) values ('00000000-0000-4000-a000-00000000000a')$$,
  '42501', null, 'A cannot insert a profile directly (created by signup trigger only)');
select throws_ok($$insert into public.users_profiles (id) values ('00000000-0000-4000-a000-00000000000b')$$,
  '42501', null, 'A cannot insert a profile owned by B');
select is(pg_temp.affected($$delete from public.users_profiles where id = '00000000-0000-4000-a000-00000000000a'$$),
  0, 'A cannot delete their profile directly (removed with the auth user)');

select throws_ok($$update public.users_profiles set household_size = 0$$,
  '23514', null, 'household_size 0 is rejected');
select throws_ok($$update public.users_profiles set weekly_budget = -1$$,
  '23514', null, 'negative weekly_budget is rejected');
select throws_ok($$update public.users_profiles set cooking_skill = 'chef'$$,
  '23514', null, 'invalid cooking_skill is rejected');
select throws_ok($$update public.users_profiles set currency = 'usd'$$,
  '23514', null, 'invalid currency code is rejected');

-- ===== As user B =====
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';

select is((select count(*)::int from public.users_profiles where id = '00000000-0000-4000-a000-00000000000a'),
  0, 'B cannot read A''s profile');
select is(pg_temp.affected($$update public.users_profiles set household_size = 9
  where id = '00000000-0000-4000-a000-00000000000a'$$), 0, 'B cannot update A''s profile');
select is(pg_temp.affected($$delete from public.users_profiles where id = '00000000-0000-4000-a000-00000000000a'$$),
  0, 'B cannot delete A''s profile');
select throws_ok($$update public.users_profiles set id = '00000000-0000-4000-a000-00000000000a'
  where id = '00000000-0000-4000-a000-00000000000b'$$, null, null, 'B cannot take over A''s profile id');

-- ===== Signed out (anon) =====
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select is((select count(*)::int from public.users_profiles), 0, 'anon sees no profiles');
select throws_ok($$insert into public.users_profiles (id) values ('00000000-0000-4000-a000-0000000000cc')$$,
  '42501', null, 'anon cannot insert a profile');
select throws_ok($$update public.users_profiles set household_size = 5$$,
  '42501', null, 'anon cannot update profiles');
select throws_ok($$delete from public.users_profiles$$,
  '42501', null, 'anon cannot delete profiles');

select * from finish();
rollback;
