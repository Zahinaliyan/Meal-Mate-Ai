-- RLS and constraint tests for meal_plans, planned_meals, shopping_list_items (group c).
-- Runs in a transaction that is rolled back: nothing persists.
--   A = 0000...000a, B = 0000...000b
--   Recipes: ra1 = A private, rb1 = B private, rb2 = B public
--   Plans:   pa1 = A's plan, pb1 = B's plan
begin;
create extension if not exists pgtap with schema extensions;

select plan(53);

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

-- ===== As user A: create, read, update own =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

select lives_ok($$insert into public.meal_plans (id, title, start_date, end_date, weekly_budget)
  values ('30000000-0000-4000-a000-0000000000a1', 'Week 1', '2026-12-07', '2026-12-13', 75)$$,
  'A can create a 7-day meal plan');
select is((select count(*)::int from public.meal_plans where id = '30000000-0000-4000-a000-0000000000a1'),
  1, 'A can read own plan');
select is(pg_temp.affected($$update public.meal_plans set status = 'active'
  where id = '30000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own plan');

select lives_ok($$insert into public.planned_meals (id, meal_plan_id, recipe_id, date, meal_type, servings)
  values ('40000000-0000-4000-a000-0000000000a1', '30000000-0000-4000-a000-0000000000a1',
          '10000000-0000-4000-a000-0000000000a1', '2026-12-07', 'dinner', 2)$$,
  'A can plan a meal with own private recipe');
select is((select title from public.planned_meals where id = '40000000-0000-4000-a000-0000000000a1'),
  'A private stew', 'planned meal snapshots the recipe title');
select lives_ok($$insert into public.planned_meals (id, meal_plan_id, recipe_id, date, meal_type, servings)
  values ('40000000-0000-4000-a000-0000000000a2', '30000000-0000-4000-a000-0000000000a1',
          '10000000-0000-4000-a000-0000000000b2', '2026-12-08', 'dinner', 2)$$,
  'A can plan a meal with B''s public recipe');
select lives_ok($$insert into public.planned_meals (id, meal_plan_id, title, date, meal_type, servings)
  values ('40000000-0000-4000-a000-0000000000a3', '30000000-0000-4000-a000-0000000000a1',
          'Leftovers', '2026-12-09', 'lunch', 1)$$,
  'A can add a manual meal with a title and no recipe');
select is(pg_temp.affected($$update public.planned_meals set status = 'cooked'
  where id = '40000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own planned meal');

select lives_ok($$insert into public.shopping_list_items (id, meal_plan_id, name, quantity, unit, aisle)
  values ('50000000-0000-4000-a000-0000000000a1', '30000000-0000-4000-a000-0000000000a1', 'rice', 400, 'g', 'pantry')$$,
  'A can add a shopping item to own plan');
select is(pg_temp.affected($$update public.shopping_list_items set is_purchased = true
  where id = '50000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own shopping item');
select is((select count(*)::int from public.shopping_list_items where meal_plan_id = '30000000-0000-4000-a000-0000000000a1'),
  1, 'A can read own shopping items');

-- Reference checks: no linking to a recipe A cannot read
select throws_ok($$insert into public.planned_meals (meal_plan_id, recipe_id, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', '10000000-0000-4000-a000-0000000000b1', '2026-12-10', 'dinner', 2)$$,
  '42501', null, 'A cannot plan a meal with B''s private recipe');
select throws_ok($$update public.planned_meals set recipe_id = '10000000-0000-4000-a000-0000000000b1'
  where id = '40000000-0000-4000-a000-0000000000a1'$$,
  '42501', null, 'A cannot switch a planned meal to B''s private recipe');

-- Test 4: cannot insert a row owned by someone else
select throws_ok($$insert into public.meal_plans (owner_id, start_date, end_date)
  values ('00000000-0000-4000-a000-00000000000b', '2026-12-07', '2026-12-07')$$,
  '42501', null, 'A cannot insert a plan owned by B');

-- Test 7: invalid values
select throws_ok($$insert into public.meal_plans (start_date, end_date, weekly_budget)
  values ('2026-12-07', '2026-12-07', -1)$$, '23514', null, 'negative plan budget is rejected');
select throws_ok($$insert into public.meal_plans (start_date, end_date)
  values ('2026-12-07', '2026-12-06')$$, '23514', null, 'end_date before start_date is rejected');
select throws_ok($$insert into public.meal_plans (start_date, end_date)
  values ('2026-12-07', '2026-12-14')$$, '23514', null, 'a plan longer than 7 days is rejected');
select throws_ok($$insert into public.meal_plans (start_date, end_date, status)
  values ('2026-12-07', '2026-12-07', 'archived')$$, '23514', null, 'invalid plan status is rejected');
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'X', '2026-12-07', 'dinner', 0)$$,
  '23514', null, 'planned meal servings 0 is rejected');
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'X', '2026-12-07', 'brunch', 1)$$,
  '23514', null, 'invalid meal_type is rejected');
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings, status)
  values ('30000000-0000-4000-a000-0000000000a1', 'X', '2026-12-07', 'dinner', 1, 'eaten-ish')$$,
  '23514', null, 'invalid planned meal status is rejected');
select throws_ok($$insert into public.planned_meals (meal_plan_id, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', '2026-12-07', 'dinner', 1)$$,
  '23514', null, 'a planned meal needs a recipe or a title');
select throws_ok($$insert into public.shopping_list_items (meal_plan_id, name, quantity)
  values ('30000000-0000-4000-a000-0000000000a1', 'rice', -5)$$,
  '23514', null, 'negative shopping quantity is rejected');
select throws_ok($$insert into public.shopping_list_items (meal_plan_id, name, aisle)
  values ('30000000-0000-4000-a000-0000000000a1', 'rice', 'spices')$$,
  '23514', null, 'invalid shopping aisle is rejected');

-- ===== As user B =====
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';

select lives_ok($$insert into public.meal_plans (id, start_date, end_date)
  values ('30000000-0000-4000-a000-0000000000b1', '2026-12-07', '2026-12-09')$$, 'B can create own plan');
select lives_ok($$insert into public.planned_meals (id, meal_plan_id, title, date, meal_type, servings)
  values ('40000000-0000-4000-a000-0000000000b1', '30000000-0000-4000-a000-0000000000b1', 'Toast', '2026-12-07', 'breakfast', 1)$$,
  'B can add a meal to own plan');

-- Test 2: B cannot read, update or delete A's rows
select is((select count(*)::int from public.meal_plans where id = '30000000-0000-4000-a000-0000000000a1'),
  0, 'B cannot read A''s plan');
select is((select count(*)::int from public.planned_meals where meal_plan_id = '30000000-0000-4000-a000-0000000000a1'),
  0, 'B cannot read A''s planned meals');
select is((select count(*)::int from public.shopping_list_items where meal_plan_id = '30000000-0000-4000-a000-0000000000a1'),
  0, 'B cannot read A''s shopping items');
select is(pg_temp.affected($$update public.meal_plans set title = 'Hacked'
  where id = '30000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot update A''s plan');
select is(pg_temp.affected($$delete from public.meal_plans where id = '30000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s plan');
select is(pg_temp.affected($$update public.planned_meals set servings = 9
  where id = '40000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot update A''s planned meal');
select is(pg_temp.affected($$delete from public.planned_meals where id = '40000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s planned meal');
select is(pg_temp.affected($$update public.shopping_list_items set name = 'Hacked'
  where id = '50000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot update A''s shopping item');
select is(pg_temp.affected($$delete from public.shopping_list_items where id = '50000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s shopping item');

-- Test 5: B cannot attach child rows to A's plan
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'Intruder', '2026-12-07', 'dinner', 1)$$,
  '42501', null, 'B cannot add a planned meal to A''s plan');
select throws_ok($$insert into public.shopping_list_items (meal_plan_id, name)
  values ('30000000-0000-4000-a000-0000000000a1', 'Intruder')$$,
  '42501', null, 'B cannot add a shopping item to A''s plan');
select throws_ok($$update public.planned_meals set meal_plan_id = '30000000-0000-4000-a000-0000000000a1'
  where id = '40000000-0000-4000-a000-0000000000b1'$$,
  '42501', null, 'B cannot move own planned meal into A''s plan');
select throws_ok($$update public.meal_plans set owner_id = '00000000-0000-4000-a000-00000000000a'
  where id = '30000000-0000-4000-a000-0000000000b1'$$,
  '42501', null, 'B cannot hand own plan over to A');

-- ===== Signed out (anon) =====
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select is((select count(*)::int from public.meal_plans), 0, 'anon sees no plans');
select is((select count(*)::int from public.planned_meals), 0, 'anon sees no planned meals');
select is((select count(*)::int from public.shopping_list_items), 0, 'anon sees no shopping items');
select throws_ok($$insert into public.meal_plans (owner_id, start_date, end_date)
  values ('00000000-0000-4000-a000-00000000000a', '2026-12-07', '2026-12-07')$$,
  '42501', null, 'anon cannot insert plans');
select throws_ok($$update public.planned_meals set servings = 3$$, '42501', null, 'anon cannot update planned meals');
select throws_ok($$delete from public.shopping_list_items$$, '42501', null, 'anon cannot delete shopping items');
select throws_ok($$insert into public.shopping_list_items (meal_plan_id, name)
  values ('30000000-0000-4000-a000-0000000000a1', 'x')$$, '42501', null, 'anon cannot insert shopping items');

-- ===== Recipe made private or deleted after it was planned =====
reset role;
update public.recipes set visibility = 'private' where id = '10000000-0000-4000-a000-0000000000b2';

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';
select is(pg_temp.affected($$update public.planned_meals set status = 'eaten'
  where id = '40000000-0000-4000-a000-0000000000a2'$$), 1,
  'A can still update a planned meal after its recipe is made private');

reset role;
delete from public.recipes where id = '10000000-0000-4000-a000-0000000000b2';
select is((select recipe_id from public.planned_meals where id = '40000000-0000-4000-a000-0000000000a2'),
  null, 'deleting a recipe sets planned_meals.recipe_id to null');
select is((select title from public.planned_meals where id = '40000000-0000-4000-a000-0000000000a2'),
  'B public curry', 'the planned meal keeps the recipe title as a placeholder');

-- ===== Back to A: delete =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';
select is(pg_temp.affected($$delete from public.shopping_list_items
  where id = '50000000-0000-4000-a000-0000000000a1'$$), 1, 'A can delete own shopping item');
select is(pg_temp.affected($$delete from public.planned_meals
  where id = '40000000-0000-4000-a000-0000000000a3'$$), 1, 'A can delete own planned meal');
select is(pg_temp.affected($$delete from public.meal_plans
  where id = '30000000-0000-4000-a000-0000000000a1'$$), 1, 'A can delete own plan');

reset role;
select is((select count(*)::int from public.planned_meals where meal_plan_id = '30000000-0000-4000-a000-0000000000a1'),
  0, 'deleting a plan cascades to its planned meals');

select * from finish();
rollback;
