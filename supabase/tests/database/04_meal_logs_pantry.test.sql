-- RLS and constraint tests for meal_logs and pantry_items (group d).
-- Runs in a transaction that is rolled back: nothing persists.
--   A = 0000...000a, B = 0000...000b
--   Recipes: ra1 = A private, rb1 = B private, rb2 = B public
--   Planned meals: pma = in A's plan, pmb = in B's plan
begin;
create extension if not exists pgtap with schema extensions;

select plan(44);

create function pg_temp.affected(stmt text) returns integer
language plpgsql as $$
declare n integer;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n;
end;
$$;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-00000000000a', 'user-a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-00000000000b', 'user-b@example.test', 'authenticated', 'authenticated');

insert into public.recipes (id, owner_id, title, visibility) values
  ('10000000-0000-4000-a000-0000000000a1', '00000000-0000-4000-a000-00000000000a', 'A private stew', 'private'),
  ('10000000-0000-4000-a000-0000000000b1', '00000000-0000-4000-a000-00000000000b', 'B private soup', 'private'),
  ('10000000-0000-4000-a000-0000000000b2', '00000000-0000-4000-a000-00000000000b', 'B public curry', 'public');

insert into public.meal_plans (id, owner_id, start_date, end_date) values
  ('30000000-0000-4000-a000-0000000000a1', '00000000-0000-4000-a000-00000000000a', '2026-12-07', '2026-12-13'),
  ('30000000-0000-4000-a000-0000000000b1', '00000000-0000-4000-a000-00000000000b', '2026-12-07', '2026-12-13');

insert into public.planned_meals (id, meal_plan_id, title, date, meal_type, servings) values
  ('40000000-0000-4000-a000-0000000000a1', '30000000-0000-4000-a000-0000000000a1', 'A dinner', '2026-12-07', 'dinner', 2),
  ('40000000-0000-4000-a000-0000000000b1', '30000000-0000-4000-a000-0000000000b1', 'B dinner', '2026-12-07', 'dinner', 2);

-- ===== As user A: create, read, update own =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

select lives_ok($$insert into public.meal_logs (id, recipe_id, log_date, meal_type)
  values ('60000000-0000-4000-a000-0000000000a1', '10000000-0000-4000-a000-0000000000a1', '2026-12-07', 'dinner')$$,
  'A can log a meal with own recipe');
select is((select title from public.meal_logs where id = '60000000-0000-4000-a000-0000000000a1'),
  'A private stew', 'meal log snapshots the recipe title');
select lives_ok($$insert into public.meal_logs (id, title, log_date, meal_type, portion)
  values ('60000000-0000-4000-a000-0000000000a2', 'Sandwich', '2026-12-07', 'lunch', 0.5)$$,
  'A can log a quick manual meal');
select lives_ok($$insert into public.meal_logs (id, planned_meal_id, title, log_date, meal_type, status)
  values ('60000000-0000-4000-a000-0000000000a3', '40000000-0000-4000-a000-0000000000a1', 'A dinner', '2026-12-07', 'dinner', 'cooked')$$,
  'A can log own planned meal');
select lives_ok($$insert into public.meal_logs (id, recipe_id, log_date, meal_type)
  values ('60000000-0000-4000-a000-0000000000a4', '10000000-0000-4000-a000-0000000000b2', '2026-12-08', 'dinner')$$,
  'A can log a meal using B''s public recipe');
select is((select count(*)::int from public.meal_logs), 4, 'A can read own meal logs');
select is(pg_temp.affected($$update public.meal_logs set notes = 'used tofu'
  where id = '60000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own meal log');

select throws_ok($$insert into public.meal_logs (recipe_id, log_date, meal_type)
  values ('10000000-0000-4000-a000-0000000000b1', '2026-12-07', 'dinner')$$,
  '42501', null, 'A cannot log a meal with B''s private recipe');
select throws_ok($$insert into public.meal_logs (planned_meal_id, title, log_date, meal_type)
  values ('40000000-0000-4000-a000-0000000000b1', 'x', '2026-12-07', 'dinner')$$,
  '42501', null, 'A cannot attach a log to B''s planned meal');
select throws_ok($$update public.meal_logs set planned_meal_id = '40000000-0000-4000-a000-0000000000b1'
  where id = '60000000-0000-4000-a000-0000000000a2'$$,
  '42501', null, 'A cannot re-link own log to B''s planned meal');
select throws_ok($$insert into public.meal_logs (user_id, title, log_date, meal_type)
  values ('00000000-0000-4000-a000-00000000000b', 'Forged', '2026-12-07', 'dinner')$$,
  '42501', null, 'A cannot insert a meal log owned by B');

select lives_ok($$insert into public.pantry_items (id, name, quantity, unit, location)
  values ('70000000-0000-4000-a000-0000000000a1', 'rice', 1, 'kg', 'pantry')$$, 'A can add a pantry item');
select is((select count(*)::int from public.pantry_items), 1, 'A can read own pantry items');
select is(pg_temp.affected($$update public.pantry_items set is_available = false
  where id = '70000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own pantry item');
select throws_ok($$insert into public.pantry_items (user_id, name)
  values ('00000000-0000-4000-a000-00000000000b', 'Forged')$$,
  '42501', null, 'A cannot insert a pantry item owned by B');

-- Test 7: invalid values
select throws_ok($$insert into public.meal_logs (title, log_date, meal_type, portion)
  values ('x', '2026-12-07', 'dinner', 0)$$, '23514', null, 'portion 0 is rejected');
select throws_ok($$insert into public.meal_logs (title, log_date, meal_type)
  values ('x', '2026-12-07', 'supper')$$, '23514', null, 'invalid meal log meal_type is rejected');
select throws_ok($$insert into public.meal_logs (title, log_date, meal_type, status)
  values ('x', '2026-12-07', 'dinner', 'planned')$$, '23514', null, 'invalid meal log status is rejected');
select throws_ok($$insert into public.meal_logs (log_date, meal_type)
  values ('2026-12-07', 'dinner')$$, '23514', null, 'a meal log needs a recipe or a title');
select throws_ok($$insert into public.pantry_items (name, quantity) values ('rice', -1)$$,
  '23514', null, 'negative pantry quantity is rejected');
select throws_ok($$insert into public.pantry_items (name, location) values ('rice', 'garage')$$,
  '23514', null, 'invalid pantry location is rejected');

-- ===== As user B =====
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';

select lives_ok($$insert into public.meal_logs (id, title, log_date, meal_type)
  values ('60000000-0000-4000-a000-0000000000b1', 'B lunch', '2026-12-07', 'lunch')$$, 'B can log own meal');
select lives_ok($$insert into public.pantry_items (id, name)
  values ('70000000-0000-4000-a000-0000000000b1', 'oats')$$, 'B can add own pantry item');

-- Test 2: B cannot read, update or delete A's rows
select is((select count(*)::int from public.meal_logs where user_id = '00000000-0000-4000-a000-00000000000a'),
  0, 'B cannot read A''s meal logs');
select is((select count(*)::int from public.pantry_items where user_id = '00000000-0000-4000-a000-00000000000a'),
  0, 'B cannot read A''s pantry items');
select is(pg_temp.affected($$update public.meal_logs set notes = 'Hacked'
  where id = '60000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot update A''s meal log');
select is(pg_temp.affected($$delete from public.meal_logs where id = '60000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s meal log');
select is(pg_temp.affected($$update public.pantry_items set name = 'Hacked'
  where id = '70000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot update A''s pantry item');
select is(pg_temp.affected($$delete from public.pantry_items where id = '70000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s pantry item');
select throws_ok($$update public.meal_logs set user_id = '00000000-0000-4000-a000-00000000000a'
  where id = '60000000-0000-4000-a000-0000000000b1'$$, '42501', null, 'B cannot hand own meal log over to A');
select throws_ok($$update public.pantry_items set user_id = '00000000-0000-4000-a000-00000000000a'
  where id = '70000000-0000-4000-a000-0000000000b1'$$, '42501', null, 'B cannot hand own pantry item over to A');

-- ===== Signed out (anon) =====
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select is((select count(*)::int from public.meal_logs), 0, 'anon sees no meal logs');
select is((select count(*)::int from public.pantry_items), 0, 'anon sees no pantry items');
select throws_ok($$insert into public.meal_logs (user_id, title, log_date, meal_type)
  values ('00000000-0000-4000-a000-00000000000a', 'x', '2026-12-07', 'dinner')$$,
  '42501', null, 'anon cannot insert meal logs');
select throws_ok($$insert into public.pantry_items (user_id, name)
  values ('00000000-0000-4000-a000-00000000000a', 'x')$$, '42501', null, 'anon cannot insert pantry items');
select throws_ok($$update public.meal_logs set notes = 'x'$$, '42501', null, 'anon cannot update meal logs');
select throws_ok($$delete from public.pantry_items$$, '42501', null, 'anon cannot delete pantry items');

-- ===== Back to A: delete =====
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';
select is(pg_temp.affected($$delete from public.meal_logs where id = '60000000-0000-4000-a000-0000000000a2'$$),
  1, 'A can delete own meal log');
select is(pg_temp.affected($$delete from public.pantry_items where id = '70000000-0000-4000-a000-0000000000a1'$$),
  1, 'A can delete own pantry item');

-- ===== Account deletion removes all of A's personal data =====
reset role;
delete from auth.users where id = '00000000-0000-4000-a000-00000000000a';
select is((select count(*)::int from public.users_profiles where id = '00000000-0000-4000-a000-00000000000a'),
  0, 'deleting the auth user deletes the profile');
select is((select count(*)::int from public.recipes where owner_id = '00000000-0000-4000-a000-00000000000a'),
  0, 'deleting the auth user deletes their recipes');
select is((select count(*)::int from public.meal_plans where owner_id = '00000000-0000-4000-a000-00000000000a'),
  0, 'deleting the auth user deletes their plans');
select is((select count(*)::int from public.meal_logs where user_id = '00000000-0000-4000-a000-00000000000a'),
  0, 'deleting the auth user deletes their meal logs');
select is((select count(*)::int from public.pantry_items where user_id = '00000000-0000-4000-a000-00000000000a'),
  0, 'deleting the auth user deletes their pantry items');

select * from finish();
rollback;
