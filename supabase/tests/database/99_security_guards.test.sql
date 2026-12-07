-- Schema-wide security guards. Read-only checks against the catalog.
begin;
create extension if not exists pgtap with schema extensions;

select plan(12);

select tables_are('public', array[
  'users_profiles', 'recipes', 'recipe_ingredients', 'meal_plans',
  'planned_meals', 'shopping_list_items', 'meal_logs', 'pantry_items'
], 'public schema has exactly the 8 Tuesday tables (no Phase 2 tables)');

select is(
  (select count(*)::int from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relkind = 'r'
      and c.relrowsecurity
      and c.relname in ('users_profiles', 'recipes', 'recipe_ingredients', 'meal_plans',
                        'planned_meals', 'shopping_list_items', 'meal_logs', 'pantry_items')),
  8, 'RLS is enabled on all 8 tables');

select is_empty($$
  select c.relname from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity
$$, 'every table in public has RLS enabled');

select is_empty($$
  select tablename, policyname from pg_policies
  where schemaname = 'public'
    and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    and (btrim(coalesce(qual, '')) = 'true' or btrim(coalesce(with_check, '')) = 'true')
$$, 'no write policy is a bare "true"');

select is_empty($$
  select tablename, policyname from pg_policies
  where schemaname = 'public'
    and cmd <> 'SELECT'
    and (roles && array['anon', 'public']::name[])
$$, 'no write policy applies to anon or public');

select set_eq($$
  select distinct tablename::text from pg_policies
  where schemaname = 'public' and roles && array['anon', 'public']::name[]
$$, array['recipes', 'recipe_ingredients'],
  'only recipes and recipe_ingredients have policies for anon (public read)');

select is_empty($$
  select c.relname from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    and (has_table_privilege('anon', c.oid, 'INSERT')
      or has_table_privilege('anon', c.oid, 'UPDATE')
      or has_table_privilege('anon', c.oid, 'DELETE'))
$$, 'anon has no insert, update or delete privilege on any table');

select is_empty($$
  select c.relname from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    and (has_table_privilege('anon', c.oid, 'TRUNCATE')
      or has_table_privilege('authenticated', c.oid, 'TRUNCATE'))
$$, 'neither anon nor authenticated can TRUNCATE (which bypasses RLS)');

select ok(not has_function_privilege('anon', 'public.handle_new_user()', 'execute'),
  'anon cannot call handle_new_user()');
select ok(not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'),
  'authenticated cannot call handle_new_user()');

select is_empty($$
  select c.conrelid::regclass::text as table_name, a.attname as column_name
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  where c.contype = 'f'
    and c.connamespace = 'public'::regnamespace
    and not exists (
      select 1 from pg_index i
      where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]
    )
$$, 'every foreign key column has an index');

select is_empty($$
  select c.relname from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    and not exists (
      select 1 from pg_trigger t
      where t.tgrelid = c.oid and t.tgfoid = 'public.set_updated_at()'::regprocedure
    )
$$, 'every table has an updated_at trigger');

select * from finish();
rollback;
