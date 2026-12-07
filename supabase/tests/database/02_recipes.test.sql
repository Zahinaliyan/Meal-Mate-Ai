-- RLS and constraint tests for recipes and recipe_ingredients (group b).
-- Runs in a transaction that is rolled back: nothing persists.
--   A = 0000...000a, B = 0000...000b
--   a1 = A's private recipe, a2 = A's public recipe, b1 = B's private recipe
begin;
create extension if not exists pgtap with schema extensions;

select plan(46);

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

-- ===== As user A: create, read, update own =====
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

select lives_ok($$insert into public.recipes (id, title, visibility)
  values ('10000000-0000-4000-a000-0000000000a1', 'A private stew', 'private')$$,
  'A can create a private recipe (owner_id defaults to A)');
select lives_ok($$insert into public.recipes (id, title, visibility, instructions)
  values ('10000000-0000-4000-a000-0000000000a2', 'A public salad', 'public', '["Chop", "Toss"]')$$,
  'A can create a public recipe');
select is((select owner_id from public.recipes where id = '10000000-0000-4000-a000-0000000000a1'),
  '00000000-0000-4000-a000-00000000000a'::uuid, 'owner_id defaulted to the signed-in user');
select is((select count(*)::int from public.recipes
  where id in ('10000000-0000-4000-a000-0000000000a1', '10000000-0000-4000-a000-0000000000a2')),
  2, 'A can read both own recipes');
select is(pg_temp.affected($$update public.recipes set servings = 4
  where id = '10000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own recipe');
select is(pg_temp.affected($$update public.recipes set source_type = 'ai_generated'
  where id = '10000000-0000-4000-a000-0000000000a1'$$), 1, 'A can change source_type');
select is((select is_ai_generated from public.recipes where id = '10000000-0000-4000-a000-0000000000a1'),
  true, 'is_ai_generated is derived from source_type');

select lives_ok($$insert into public.recipe_ingredients (id, recipe_id, name, quantity, unit, aisle)
  values ('20000000-0000-4000-a000-0000000000a1', '10000000-0000-4000-a000-0000000000a1', 'rice', 200, 'g', 'pantry')$$,
  'A can add an ingredient to own private recipe');
select lives_ok($$insert into public.recipe_ingredients (id, recipe_id, name, quantity, unit, aisle)
  values ('20000000-0000-4000-a000-0000000000a2', '10000000-0000-4000-a000-0000000000a2', 'lettuce', 1, 'head', 'produce')$$,
  'A can add an ingredient to own public recipe');
select is(pg_temp.affected($$update public.recipe_ingredients set quantity = 250
  where id = '20000000-0000-4000-a000-0000000000a1'$$), 1, 'A can update own ingredient');

-- Test 4: cannot insert a row owned by someone else
select throws_ok($$insert into public.recipes (title, owner_id)
  values ('Forged', '00000000-0000-4000-a000-00000000000b')$$,
  '42501', null, 'A cannot insert a recipe owned by B');

-- Test 7: invalid values
select throws_ok($$insert into public.recipes (title, servings) values ('Zero', 0)$$,
  '23514', null, 'servings 0 is rejected');
select throws_ok($$insert into public.recipes (title, visibility) values ('Bad', 'friends')$$,
  '23514', null, 'invalid visibility is rejected');
select throws_ok($$insert into public.recipes (title, source_type) values ('Bad', 'scraped')$$,
  '23514', null, 'invalid source_type is rejected');
select throws_ok($$insert into public.recipes (title) values ('   ')$$,
  '23514', null, 'blank title is rejected');
select throws_ok($$insert into public.recipes (title, source_url) values ('Bad', 'https://example.test/r')$$,
  '23514', null, 'source_url is rejected unless source_type is imported');
select throws_ok($$insert into public.recipes (title, instructions) values ('Bad', '{"step": 1}')$$,
  '23514', null, 'instructions must be a JSON array');
select throws_ok($$insert into public.recipe_ingredients (recipe_id, name, quantity)
  values ('10000000-0000-4000-a000-0000000000a1', 'salt', -1)$$,
  '23514', null, 'negative ingredient quantity is rejected');
select throws_ok($$insert into public.recipe_ingredients (recipe_id, name, aisle)
  values ('10000000-0000-4000-a000-0000000000a1', 'salt', 'spices')$$,
  '23514', null, 'invalid aisle is rejected');

-- ===== As user B =====
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';

select lives_ok($$insert into public.recipes (id, title) values ('10000000-0000-4000-a000-0000000000b1', 'B private soup')$$,
  'B can create own recipe');
select lives_ok($$insert into public.recipe_ingredients (id, recipe_id, name)
  values ('20000000-0000-4000-a000-0000000000b1', '10000000-0000-4000-a000-0000000000b1', 'leek')$$,
  'B can add an ingredient to own recipe');

-- Test 2: B cannot read, update or delete A's private rows
select is((select count(*)::int from public.recipes where id = '10000000-0000-4000-a000-0000000000a1'),
  0, 'B cannot read A''s private recipe');
select is((select count(*)::int from public.recipe_ingredients where id = '20000000-0000-4000-a000-0000000000a1'),
  0, 'B cannot read ingredients of A''s private recipe');
select is(pg_temp.affected($$update public.recipes set title = 'Hacked'
  where id = '10000000-0000-4000-a000-0000000000a1'$$), 0, 'B cannot update A''s private recipe');
select is(pg_temp.affected($$delete from public.recipes where id = '10000000-0000-4000-a000-0000000000a1'$$),
  0, 'B cannot delete A''s private recipe');

-- Test 6: public recipe readable by B, but not editable or deletable
select is((select count(*)::int from public.recipes where id = '10000000-0000-4000-a000-0000000000a2'),
  1, 'B can read A''s public recipe');
select is((select count(*)::int from public.recipe_ingredients where id = '20000000-0000-4000-a000-0000000000a2'),
  1, 'B can read ingredients of A''s public recipe');
select is(pg_temp.affected($$update public.recipes set title = 'Hacked'
  where id = '10000000-0000-4000-a000-0000000000a2'$$), 0, 'B cannot update A''s public recipe');
select is(pg_temp.affected($$delete from public.recipes where id = '10000000-0000-4000-a000-0000000000a2'$$),
  0, 'B cannot delete A''s public recipe');
select is(pg_temp.affected($$update public.recipe_ingredients set name = 'Hacked'
  where id = '20000000-0000-4000-a000-0000000000a2'$$), 0, 'B cannot update ingredients of A''s public recipe');
select is(pg_temp.affected($$delete from public.recipe_ingredients where id = '20000000-0000-4000-a000-0000000000a2'$$),
  0, 'B cannot delete ingredients of A''s public recipe');

-- Test 5: B cannot attach a child row to A's recipe
select throws_ok($$insert into public.recipe_ingredients (recipe_id, name)
  values ('10000000-0000-4000-a000-0000000000a2', 'poison')$$,
  '42501', null, 'B cannot add an ingredient to A''s public recipe');
select throws_ok($$insert into public.recipe_ingredients (recipe_id, name)
  values ('10000000-0000-4000-a000-0000000000a1', 'poison')$$,
  '42501', null, 'B cannot add an ingredient to A''s private recipe');
select throws_ok($$update public.recipe_ingredients set recipe_id = '10000000-0000-4000-a000-0000000000a2'
  where id = '20000000-0000-4000-a000-0000000000b1'$$,
  '42501', null, 'B cannot move own ingredient onto A''s recipe');
select throws_ok($$update public.recipes set owner_id = '00000000-0000-4000-a000-00000000000a'
  where id = '10000000-0000-4000-a000-0000000000b1'$$,
  '42501', null, 'B cannot hand own recipe over to A');

-- ===== Signed out (anon) =====
reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select is((select array_agg(id) from public.recipes
  where id in ('10000000-0000-4000-a000-0000000000a1', '10000000-0000-4000-a000-0000000000a2',
               '10000000-0000-4000-a000-0000000000b1')),
  array['10000000-0000-4000-a000-0000000000a2'::uuid], 'anon sees only the public recipe');
select is((select array_agg(id) from public.recipe_ingredients
  where id in ('20000000-0000-4000-a000-0000000000a1', '20000000-0000-4000-a000-0000000000a2',
               '20000000-0000-4000-a000-0000000000b1')),
  array['20000000-0000-4000-a000-0000000000a2'::uuid], 'anon sees only ingredients of the public recipe');
select throws_ok($$insert into public.recipes (title, owner_id) values ('Anon', '00000000-0000-4000-a000-00000000000a')$$,
  '42501', null, 'anon cannot insert recipes');
select throws_ok($$update public.recipes set title = 'x'$$, '42501', null, 'anon cannot update recipes');
select throws_ok($$delete from public.recipes$$, '42501', null, 'anon cannot delete recipes');
select throws_ok($$insert into public.recipe_ingredients (recipe_id, name)
  values ('10000000-0000-4000-a000-0000000000a2', 'x')$$, '42501', null, 'anon cannot insert ingredients');

-- ===== Back to A: visibility change and delete =====
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}';

select is(pg_temp.affected($$update public.recipes set visibility = 'private'
  where id = '10000000-0000-4000-a000-0000000000a2'$$), 1, 'A can make own public recipe private');
select is(pg_temp.affected($$delete from public.recipe_ingredients
  where id = '20000000-0000-4000-a000-0000000000a2'$$), 1, 'A can delete own ingredient');
select is(pg_temp.affected($$delete from public.recipes
  where id = '10000000-0000-4000-a000-0000000000a1'$$), 1, 'A can delete own recipe');

set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from public.recipes where id = '10000000-0000-4000-a000-0000000000a2'),
  0, 'B can no longer read the recipe once A makes it private');

reset role;
select is((select count(*)::int from public.recipe_ingredients where recipe_id = '10000000-0000-4000-a000-0000000000a1'),
  0, 'deleting a recipe cascades to its ingredients');

select * from finish();
rollback;
