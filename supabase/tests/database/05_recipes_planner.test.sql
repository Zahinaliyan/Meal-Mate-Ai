-- Friday migration: save_recipe(), recipes.meal_type, planned meal date range,
-- no overlapping active plans. Rolled back at the end: nothing persists.
--   A = ...000a, B = ...000b
begin;
create extension if not exists pgtap with schema extensions;

select plan(42);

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

-- ===== Catalog =====
select has_function('public', 'save_recipe', array['uuid', 'jsonb', 'jsonb'], 'save_recipe(uuid, jsonb, jsonb) exists');
select ok(not has_function_privilege('anon', 'public.save_recipe(uuid, jsonb, jsonb)', 'execute'),
  'anon cannot call save_recipe');
select ok(has_function_privilege('authenticated', 'public.save_recipe(uuid, jsonb, jsonb)', 'execute'),
  'authenticated can call save_recipe');
select is((select prosecdef from pg_proc where oid = 'public.save_recipe(uuid, jsonb, jsonb)'::regprocedure),
  false, 'save_recipe is SECURITY INVOKER, so RLS applies');
select has_column('public', 'recipes', 'meal_type', 'recipes.meal_type exists');

-- ===== As A: create with save_recipe =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;

insert into ids values ('a1', public.save_recipe(null,
  '{"title":"A soup","servings":4,"prep_minutes":10,"cook_minutes":30,"instructions":["Chop","Simmer"],"meal_type":"dinner","visibility":"private"}',
  '[{"name":"carrot","quantity":2,"unit":"piece"},{"name":"onion","quantity":1,"unit":""},{"name":"salt"}]'));

select isnt((select id from ids where name = 'a1'), null, 'A can create a recipe with save_recipe');
select is((select owner_id from public.recipes where id = (select id from ids where name = 'a1')),
  '00000000-0000-4000-a000-00000000000a'::uuid, 'owner is the caller');
select is((select meal_type from public.recipes where id = (select id from ids where name = 'a1')),
  'dinner', 'meal_type is saved');
select is((select instructions from public.recipes where id = (select id from ids where name = 'a1')),
  '["Chop","Simmer"]'::jsonb, 'instructions are saved in order');
select is(array(select name from public.recipe_ingredients
                where recipe_id = (select id from ids where name = 'a1') order by created_at, id),
  array['carrot', 'onion', 'salt'], 'ingredients are saved in form order');
select is((select unit from public.recipe_ingredients
           where recipe_id = (select id from ids where name = 'a1') and name = 'onion'),
  null, 'an empty unit is stored as null');

insert into ids values ('spoof', public.save_recipe(null,
  '{"title":"Owner spoof","servings":2,"owner_id":"00000000-0000-4000-a000-00000000000b"}', '[{"name":"x"}]'));
select is((select owner_id from public.recipes where id = (select id from ids where name = 'spoof')),
  '00000000-0000-4000-a000-00000000000a'::uuid, 'owner_id in the payload cannot set the owner');

-- ===== Validation is all-or-nothing =====
select throws_ok($$select public.save_recipe(null, '{"title":"No ingredients","servings":2}', '[]')$$,
  '23514', 'a recipe needs at least one ingredient', 'empty ingredient list is rejected');
select throws_ok($$select public.save_recipe(null, '{"title":"Zero","servings":0}', '[{"name":"x"}]')$$,
  '23514', null, 'zero servings is rejected');
select throws_ok($$select public.save_recipe(null, '{"title":"Bad type","servings":2,"meal_type":"brunch"}',
  '[{"name":"x"}]')$$, '23514', null, 'an unknown meal_type is rejected');
select throws_ok($$select public.save_recipe(null, '{"title":"Half","servings":2}',
  '[{"name":"ok"},{"name":"   "}]')$$, '23514', null, 'a blank ingredient name is rejected');
select is((select count(*)::int from public.recipes where title in ('No ingredients', 'Zero', 'Bad type', 'Half')),
  0, 'failed saves leave no recipe behind');
select is((select count(*)::int from public.recipe_ingredients where name = 'ok'),
  0, 'failed saves leave no ingredients behind');

-- ===== Update =====
select lives_ok($$select public.save_recipe((select id from ids where name = 'a1'),
  '{"title":"A soup v2","servings":2,"instructions":["Simmer"],"visibility":"public"}',
  '[{"name":"leek","quantity":1.5,"unit":"piece"}]')$$, 'A can update own recipe');
select is((select title || '/' || visibility || '/' || coalesce(meal_type, '-')
           from public.recipes where id = (select id from ids where name = 'a1')),
  'A soup v2/public/-', 'update replaces the recipe fields');
select is(array(select name from public.recipe_ingredients where recipe_id = (select id from ids where name = 'a1')),
  array['leek'], 'update replaces the ingredient list');

select throws_ok($$select public.save_recipe((select id from ids where name = 'a1'),
  '{"title":"Broken","servings":2}', '[{"name":"   "}]')$$, '23514', null,
  'a failing update is rejected');
select is((select title from public.recipes where id = (select id from ids where name = 'a1')),
  'A soup v2', 'a failed update leaves the recipe unchanged');
select is(array(select name from public.recipe_ingredients where recipe_id = (select id from ids where name = 'a1')),
  array['leek'], 'a failed update leaves the old ingredients in place');

-- ===== As B: cannot touch A's recipe =====
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';
select throws_ok($$select public.save_recipe((select id from ids where name = 'a1'),
  '{"title":"Hijack","servings":2}', '[{"name":"x"}]')$$, 'P0002', 'recipe not found',
  'B cannot update A''s recipe (reported as not found)');
select throws_ok($$select public.save_recipe((select id from ids where name = 'spoof'),
  '{"title":"Hijack","servings":2}', '[{"name":"x"}]')$$, 'P0002', 'recipe not found',
  'B cannot update A''s private recipe (same answer)');
select throws_ok($$select public.save_recipe('99999999-0000-4000-a000-000000000000',
  '{"title":"Ghost","servings":2}', '[{"name":"x"}]')$$, 'P0002', 'recipe not found',
  'a missing recipe gives the same answer');

-- ===== Anon =====
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';
select throws_ok($$select public.save_recipe(null, '{"title":"Anon","servings":2}', '[{"name":"x"}]')$$,
  '42501', null, 'anon cannot save a recipe');

-- ===== Planner: dates inside the plan =====
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

insert into public.meal_plans (id, start_date, end_date, status)
  values ('30000000-0000-4000-a000-0000000000a1', '2026-12-07', '2026-12-13', 'active');

select lives_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'First day', '2026-12-07', 'dinner', 2)$$,
  'a meal on the plan''s start date is accepted');
select lives_ok($$insert into public.planned_meals (id, meal_plan_id, title, date, meal_type, servings)
  values ('40000000-0000-4000-a000-0000000000a1', '30000000-0000-4000-a000-0000000000a1', 'Last day',
          '2026-12-13', 'dinner', 2)$$,
  'a meal on the plan''s end date is accepted');
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'Too early', '2026-12-06', 'dinner', 2)$$,
  '23514', null, 'a meal one day before the plan is rejected');
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'Too late', '2026-12-14', 'dinner', 2)$$,
  '23514', null, 'a meal one day after the plan is rejected');
select throws_ok($$update public.planned_meals set date = '2026-12-14'
  where id = '40000000-0000-4000-a000-0000000000a1'$$,
  '23514', null, 'moving a meal outside the plan is rejected');
select throws_ok($$update public.meal_plans set start_date = '2026-12-08', end_date = '2026-12-12'
  where id = '30000000-0000-4000-a000-0000000000a1'$$,
  '23514', null, 'shrinking a plan so meals fall outside is rejected');

-- ===== Planner: no overlapping active plans =====
select throws_ok($$insert into public.meal_plans (start_date, end_date, status)
  values ('2026-12-10', '2026-12-16', 'active')$$,
  '23P01', null, 'an overlapping active plan is rejected');
select throws_ok($$insert into public.meal_plans (start_date, end_date, status)
  values ('2026-12-13', '2026-12-13', 'active')$$,
  '23P01', null, 'sharing just the last day still counts as overlapping');
select lives_ok($$insert into public.meal_plans (start_date, end_date, status)
  values ('2026-12-14', '2026-12-20', 'active')$$, 'the next week (adjacent, not overlapping) is accepted');
select lives_ok($$insert into public.meal_plans (start_date, end_date, status)
  values ('2026-12-10', '2026-12-16', 'draft')$$, 'an overlapping draft plan is accepted');

set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';
select lives_ok($$insert into public.meal_plans (start_date, end_date, status)
  values ('2026-12-07', '2026-12-13', 'active')$$, 'another user''s active plan on the same dates is accepted');
select throws_ok($$insert into public.planned_meals (meal_plan_id, title, date, meal_type, servings)
  values ('30000000-0000-4000-a000-0000000000a1', 'Intruder', '2026-12-08', 'dinner', 2)$$,
  '42501', null, 'B cannot add a meal to A''s plan (RLS)');
select is(pg_temp.affected($$update public.planned_meals set date = '2026-12-08'
  where id = '40000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot move A''s planned meal');
select is(pg_temp.affected($$delete from public.meal_plans where id = '30000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s plan');

select * from finish();
rollback;
