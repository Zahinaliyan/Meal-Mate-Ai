-- Friday: recipes and the weekly planner. Additive only; local first.
-- Approved items:
--   (a) save_recipe(): saves a recipe and all its ingredients in one transaction.
--   (b) recipes.meal_type: optional meal type for a recipe.
--   (c) planned_meals.date must fall inside its plan (and plan dates cannot
--       move so that a meal ends up outside).
--   (d) a user's active plans cannot overlap (btree_gist exclusion constraint).
-- Rollback (local only): drop the function, triggers, constraint and column below.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- (b) recipes.meal_type
-- ---------------------------------------------------------------------------
alter table public.recipes
  add column meal_type text
  check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack'));

comment on column public.recipes.meal_type is
  'Optional: the meal this recipe is usually cooked for. Used as the default in the planner.';

-- ---------------------------------------------------------------------------
-- (a) save_recipe: recipe + ingredients, all or nothing
--
-- SECURITY INVOKER: runs with the caller's rights, so the recipes and
-- recipe_ingredients RLS policies apply to every statement. A function body
-- is one transaction: if any insert fails (a CHECK constraint, RLS, a bad
-- value), every change it made is rolled back.
--   p_recipe_id  null to create; an existing id to update (own recipes only)
--   p_recipe     {title, description, servings, prep_minutes, cook_minutes,
--                 instructions (array), meal_type, visibility}
--   p_ingredients [{name, quantity, unit}, ...] in display order (1 to 50)
-- The owner is always auth.uid(); nothing in the payload can set it.
-- Ingredient order is kept by giving each row a created_at one microsecond
-- apart, in payload order (there is no position column).
-- ---------------------------------------------------------------------------
create or replace function public.save_recipe(
  p_recipe_id uuid,
  p_recipe jsonb,
  p_ingredients jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_recipe is null or jsonb_typeof(p_recipe) <> 'object' then
    raise exception 'recipe must be an object' using errcode = '22023';
  end if;
  if p_ingredients is null or jsonb_typeof(p_ingredients) <> 'array'
     or jsonb_array_length(p_ingredients) = 0 then
    raise exception 'a recipe needs at least one ingredient' using errcode = '23514';
  end if;
  if jsonb_array_length(p_ingredients) > 50 then
    raise exception 'a recipe can have at most 50 ingredients' using errcode = '23514';
  end if;

  if p_recipe_id is null then
    insert into public.recipes (
      owner_id, title, description, servings, prep_minutes, cook_minutes,
      instructions, meal_type, visibility
    ) values (
      v_uid,
      p_recipe->>'title',
      nullif(p_recipe->>'description', ''),
      (p_recipe->>'servings')::integer,
      (p_recipe->>'prep_minutes')::integer,
      (p_recipe->>'cook_minutes')::integer,
      coalesce(p_recipe->'instructions', '[]'::jsonb),
      nullif(p_recipe->>'meal_type', ''),
      coalesce(nullif(p_recipe->>'visibility', ''), 'private')
    )
    returning id into v_id;
  else
    update public.recipes set
      title        = p_recipe->>'title',
      description  = nullif(p_recipe->>'description', ''),
      servings     = (p_recipe->>'servings')::integer,
      prep_minutes = (p_recipe->>'prep_minutes')::integer,
      cook_minutes = (p_recipe->>'cook_minutes')::integer,
      instructions = coalesce(p_recipe->'instructions', '[]'::jsonb),
      meal_type    = nullif(p_recipe->>'meal_type', ''),
      visibility   = coalesce(nullif(p_recipe->>'visibility', ''), 'private')
    where id = p_recipe_id and owner_id = v_uid
    returning id into v_id;

    -- Same answer for "does not exist" and "not yours": no existence leak.
    if v_id is null then
      raise exception 'recipe not found' using errcode = 'P0002';
    end if;

    delete from public.recipe_ingredients where recipe_id = v_id;
  end if;

  insert into public.recipe_ingredients (recipe_id, name, quantity, unit, created_at)
  select v_id,
         item->>'name',
         (item->>'quantity')::numeric,
         nullif(item->>'unit', ''),
         now() + (ord * interval '1 microsecond')
  from jsonb_array_elements(p_ingredients) with ordinality as t(item, ord);

  return v_id;
end;
$$;

revoke all on function public.save_recipe(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_recipe(uuid, jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- (c) planned meal dates stay inside their plan
-- ---------------------------------------------------------------------------
create or replace function public.check_planned_meal_date()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_start date;
  v_end   date;
begin
  -- Runs with the caller's rights: another user's plan is not visible here,
  -- and the planned_meals RLS policy rejects the row afterwards.
  select p.start_date, p.end_date into v_start, v_end
  from public.meal_plans p where p.id = new.meal_plan_id;
  if found and (new.date < v_start or new.date > v_end) then
    raise exception 'planned meal date % is outside its plan (% to %)', new.date, v_start, v_end
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger planned_meals_check_date
  before insert or update of date, meal_plan_id on public.planned_meals
  for each row execute function public.check_planned_meal_date();

create or replace function public.check_meal_plan_dates_keep_meals()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.planned_meals m
    where m.meal_plan_id = new.id
      and (m.date < new.start_date or m.date > new.end_date)
  ) then
    raise exception 'plan dates would leave planned meals outside the plan'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger meal_plans_check_dates_keep_meals
  before update of start_date, end_date on public.meal_plans
  for each row execute function public.check_meal_plan_dates_keep_meals();

-- ---------------------------------------------------------------------------
-- (d) one active plan per day per user: active plans cannot overlap
-- ---------------------------------------------------------------------------
alter table public.meal_plans
  add constraint meal_plans_no_overlapping_active
  exclude using gist (
    owner_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (status = 'active');
