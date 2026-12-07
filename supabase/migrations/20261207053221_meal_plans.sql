-- Group (c): meal_plans, planned_meals, shopping_list_items.
-- Additive only. RLS is enabled in this same migration.

-- ---------------------------------------------------------------------------
-- Shared: validate a row's recipe_id reference (planned_meals, meal_logs).
--
-- A foreign key only proves the recipe exists; it ignores RLS. This trigger
-- runs with the caller's rights, so recipes RLS applies: signed-in users can
-- only reference a recipe they can read (their own, or a public one). Trusted
-- roles (postgres, service_role) bypass RLS as usual.
-- It checks only when recipe_id is set or changed, so an existing meal stays
-- editable if its recipe is later made private.
-- It also snapshots the recipe title into `title`, which is the placeholder
-- kept when the recipe is deleted (recipe_id is then set to null).
-- ---------------------------------------------------------------------------
create or replace function public.check_recipe_reference()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_title text;
begin
  if new.recipe_id is not null
     and (tg_op = 'INSERT' or new.recipe_id is distinct from old.recipe_id) then
    select r.title into v_title from public.recipes r where r.id = new.recipe_id;
    if not found then
      raise exception 'recipe % does not exist or is not accessible', new.recipe_id
        using errcode = '42501';
    end if;
    if tg_op = 'INSERT' then
      new.title := coalesce(new.title, v_title);
    elsif new.title is not distinct from old.title then
      new.title := v_title;  -- recipe swapped: follow the new recipe's title
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- meal_plans
-- ---------------------------------------------------------------------------
create table public.meal_plans (
  id                    uuid primary key default gen_random_uuid(),
  owner_id              uuid not null default auth.uid()
                        references public.users_profiles (id) on delete cascade,
  title                 text
                        check (char_length(title) <= 200),
  start_date            date not null,
  end_date              date not null,
  household_size        integer not null default 1
                        check (household_size > 0),
  weekly_budget         numeric(10, 2)
                        check (weekly_budget >= 0),
  status                text not null default 'draft'
                        check (status in ('draft', 'active', 'completed')),
  preferences_snapshot  jsonb
                        check (preferences_snapshot is null or jsonb_typeof(preferences_snapshot) = 'object'),
  estimated_total_cost  numeric(10, 2)
                        check (estimated_total_cost >= 0),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint meal_plans_end_not_before_start check (end_date >= start_date),
  -- D6: a plan covers 1 to 7 days (PRD 6.2).
  constraint meal_plans_max_seven_days check (end_date - start_date <= 6)
);

-- Leading owner_id column also serves the foreign key.
create index meal_plans_owner_id_start_date_idx on public.meal_plans (owner_id, start_date);

create trigger meal_plans_set_updated_at
  before update on public.meal_plans
  for each row execute function public.set_updated_at();

alter table public.meal_plans enable row level security;

create policy "meal_plans: owner can read"
  on public.meal_plans for select
  to authenticated
  using (owner_id = (select auth.uid()));

create policy "meal_plans: owner can insert"
  on public.meal_plans for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "meal_plans: owner can update"
  on public.meal_plans for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "meal_plans: owner can delete"
  on public.meal_plans for delete
  to authenticated
  using (owner_id = (select auth.uid()));

revoke insert, update, delete, truncate, references, trigger on public.meal_plans from anon;
revoke truncate, references, trigger on public.meal_plans from authenticated;

-- ---------------------------------------------------------------------------
-- planned_meals: child of meal_plans; ownership comes from the parent plan
-- ---------------------------------------------------------------------------
create table public.planned_meals (
  id              uuid primary key default gen_random_uuid(),
  meal_plan_id    uuid not null
                  references public.meal_plans (id) on delete cascade,
  -- Nullable for manual meals; set to null if the recipe is deleted (PRD 15.1).
  recipe_id       uuid
                  references public.recipes (id) on delete set null,
  -- D3: name for manual meals and placeholder when the recipe is deleted.
  title           text
                  check (char_length(btrim(title)) between 1 and 200),
  date            date not null,
  meal_type       text not null
                  check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  servings        integer not null
                  check (servings > 0),
  status          text not null default 'planned'
                  check (status in ('planned', 'cooked', 'eaten', 'skipped')),
  notes           text
                  check (char_length(notes) <= 2000),
  estimated_cost  numeric(10, 2)
                  check (estimated_cost >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint planned_meals_recipe_or_title check (recipe_id is not null or title is not null)
);

create index planned_meals_meal_plan_id_date_meal_type_idx
  on public.planned_meals (meal_plan_id, date, meal_type);
create index planned_meals_recipe_id_idx on public.planned_meals (recipe_id);

create trigger planned_meals_check_recipe_reference
  before insert or update on public.planned_meals
  for each row execute function public.check_recipe_reference();

create trigger planned_meals_set_updated_at
  before update on public.planned_meals
  for each row execute function public.set_updated_at();

alter table public.planned_meals enable row level security;

create policy "planned_meals: read in own plan"
  on public.planned_meals for select
  to authenticated
  using (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

create policy "planned_meals: insert into own plan"
  on public.planned_meals for insert
  to authenticated
  with check (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

create policy "planned_meals: update in own plan"
  on public.planned_meals for update
  to authenticated
  using (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

create policy "planned_meals: delete from own plan"
  on public.planned_meals for delete
  to authenticated
  using (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

revoke insert, update, delete, truncate, references, trigger on public.planned_meals from anon;
revoke truncate, references, trigger on public.planned_meals from authenticated;

-- ---------------------------------------------------------------------------
-- shopping_list_items: child of meal_plans; ownership comes from the parent plan
-- ---------------------------------------------------------------------------
create table public.shopping_list_items (
  id                 uuid primary key default gen_random_uuid(),
  meal_plan_id       uuid not null
                     references public.meal_plans (id) on delete cascade,
  name               text not null
                     check (char_length(btrim(name)) between 1 and 200),
  quantity           numeric(12, 4)
                     check (quantity >= 0),
  unit               text
                     check (char_length(unit) <= 50),
  aisle              text
                     check (aisle in ('produce', 'meat', 'dairy', 'pantry', 'frozen',
                                      'bakery', 'household', 'other')),
  is_purchased       boolean not null default false,
  is_pantry_item     boolean not null default false,
  estimated_price    numeric(10, 2)
                     check (estimated_price >= 0),
  -- D7: traceability only, no foreign key possible on an array. The app must
  -- only write ids of recipes the user can read.
  source_recipe_ids  uuid[] not null default '{}',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index shopping_list_items_meal_plan_id_aisle_idx
  on public.shopping_list_items (meal_plan_id, aisle);

create trigger shopping_list_items_set_updated_at
  before update on public.shopping_list_items
  for each row execute function public.set_updated_at();

alter table public.shopping_list_items enable row level security;

create policy "shopping_list_items: read in own plan"
  on public.shopping_list_items for select
  to authenticated
  using (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

create policy "shopping_list_items: insert into own plan"
  on public.shopping_list_items for insert
  to authenticated
  with check (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

create policy "shopping_list_items: update in own plan"
  on public.shopping_list_items for update
  to authenticated
  using (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

create policy "shopping_list_items: delete from own plan"
  on public.shopping_list_items for delete
  to authenticated
  using (exists (
    select 1 from public.meal_plans p
    where p.id = meal_plan_id and p.owner_id = (select auth.uid())
  ));

revoke insert, update, delete, truncate, references, trigger on public.shopping_list_items from anon;
revoke truncate, references, trigger on public.shopping_list_items from authenticated;
