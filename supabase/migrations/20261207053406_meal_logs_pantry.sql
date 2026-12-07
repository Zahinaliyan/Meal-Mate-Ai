-- Group (d): meal_logs and pantry_items.
-- Additive only. RLS is enabled in this same migration.

-- ---------------------------------------------------------------------------
-- meal_logs
-- ---------------------------------------------------------------------------
create table public.meal_logs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid()
                   references public.users_profiles (id) on delete cascade,
  -- Must be a recipe the user can read (checked by check_recipe_reference).
  recipe_id        uuid
                   references public.recipes (id) on delete set null,
  -- Must be one of the user's own planned meals (checked by policy).
  planned_meal_id  uuid
                   references public.planned_meals (id) on delete set null,
  -- D3: name for quick manual entries and placeholder if the recipe is deleted.
  title            text
                   check (char_length(btrim(title)) between 1 and 200),
  log_date         date not null,
  meal_type        text not null
                   check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  portion          numeric(5, 2) not null default 1
                   check (portion > 0),
  status           text not null default 'eaten'
                   check (status in ('eaten', 'skipped', 'cooked')),
  notes            text
                   check (char_length(notes) <= 2000),
  nutrition        jsonb
                   check (nutrition is null or jsonb_typeof(nutrition) = 'object'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint meal_logs_recipe_or_title check (recipe_id is not null or title is not null)
);

-- Leading user_id column also serves the foreign key.
create index meal_logs_user_id_log_date_idx    on public.meal_logs (user_id, log_date);
create index meal_logs_recipe_id_idx           on public.meal_logs (recipe_id);
create index meal_logs_planned_meal_id_idx     on public.meal_logs (planned_meal_id);

create trigger meal_logs_check_recipe_reference
  before insert or update on public.meal_logs
  for each row execute function public.check_recipe_reference();

create trigger meal_logs_set_updated_at
  before update on public.meal_logs
  for each row execute function public.set_updated_at();

alter table public.meal_logs enable row level security;

create policy "meal_logs: owner can read"
  on public.meal_logs for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "meal_logs: owner can insert"
  on public.meal_logs for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (planned_meal_id is null or exists (
      select 1
      from public.planned_meals pm
      join public.meal_plans p on p.id = pm.meal_plan_id
      where pm.id = planned_meal_id and p.owner_id = (select auth.uid())
    ))
  );

create policy "meal_logs: owner can update"
  on public.meal_logs for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (planned_meal_id is null or exists (
      select 1
      from public.planned_meals pm
      join public.meal_plans p on p.id = pm.meal_plan_id
      where pm.id = planned_meal_id and p.owner_id = (select auth.uid())
    ))
  );

create policy "meal_logs: owner can delete"
  on public.meal_logs for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update, delete, truncate, references, trigger on public.meal_logs from anon;
revoke truncate, references, trigger on public.meal_logs from authenticated;

-- ---------------------------------------------------------------------------
-- pantry_items
-- ---------------------------------------------------------------------------
create table public.pantry_items (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid()
                references public.users_profiles (id) on delete cascade,
  name          text not null
                check (char_length(btrim(name)) between 1 and 200),
  quantity      numeric(12, 4)
                check (quantity >= 0),
  unit          text
                check (char_length(unit) <= 50),
  expiry_date   date,
  location      text
                check (location in ('pantry', 'fridge', 'freezer')),
  is_available  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Leading user_id column also serves the foreign key.
create index pantry_items_user_id_is_available_idx on public.pantry_items (user_id, is_available);

create trigger pantry_items_set_updated_at
  before update on public.pantry_items
  for each row execute function public.set_updated_at();

alter table public.pantry_items enable row level security;

create policy "pantry_items: owner can read"
  on public.pantry_items for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "pantry_items: owner can insert"
  on public.pantry_items for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "pantry_items: owner can update"
  on public.pantry_items for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "pantry_items: owner can delete"
  on public.pantry_items for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update, delete, truncate, references, trigger on public.pantry_items from anon;
revoke truncate, references, trigger on public.pantry_items from authenticated;
