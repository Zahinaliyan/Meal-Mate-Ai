-- Group (b): recipes and recipe_ingredients.
-- Additive only. RLS is enabled in this same migration.
-- Phase 2 (not here): recipe_shares, share tokens, likes, comments, ratings.

-- ---------------------------------------------------------------------------
-- recipes
-- ---------------------------------------------------------------------------
create table public.recipes (
  id                          uuid primary key default gen_random_uuid(),
  owner_id                    uuid not null default auth.uid()
                              references public.users_profiles (id) on delete cascade,
  title                       text not null
                              check (char_length(btrim(title)) between 1 and 200),
  description                 text
                              check (char_length(description) <= 2000),
  image_url                   text
                              check (char_length(image_url) <= 2000),
  servings                    integer not null default 2
                              check (servings > 0),
  prep_minutes                integer
                              check (prep_minutes >= 0),
  cook_minutes                integer
                              check (cook_minutes >= 0),
  instructions                jsonb not null default '[]'::jsonb
                              check (jsonb_typeof(instructions) = 'array'),
  tags                        text[] not null default '{}',
  allergens                   text[] not null default '{}',
  estimated_cost              numeric(10, 2)
                              check (estimated_cost >= 0),
  estimated_cost_per_serving  numeric(10, 2)
                              check (estimated_cost_per_serving >= 0),
  source_type                 text not null default 'user_created'
                              check (source_type in ('user_created', 'ai_generated', 'imported')),
  source_url                  text
                              check (char_length(source_url) <= 2000),
  visibility                  text not null default 'private'
                              check (visibility in ('private', 'unlisted', 'public')),
  -- D5: derived from source_type so the two can never disagree.
  is_ai_generated             boolean
                              generated always as (source_type = 'ai_generated') stored,
  nutrition                   jsonb
                              check (nutrition is null or jsonb_typeof(nutrition) = 'object'),
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),
  -- Data.md: source_url only for authorized imports.
  constraint recipes_source_url_only_for_imports
    check (source_url is null or source_type = 'imported')
);

comment on column public.recipes.visibility is
  'private and unlisted are owner-only until share tokens exist (Phase 2); '
  'public rows are readable by everyone.';

create index recipes_owner_id_idx   on public.recipes (owner_id);
create index recipes_visibility_idx on public.recipes (visibility);
create index recipes_title_idx      on public.recipes (title);
create index recipes_tags_idx       on public.recipes using gin (tags);

create trigger recipes_set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

alter table public.recipes enable row level security;

-- D1: public recipes are readable without an account (PRD 6.7).
create policy "recipes: read own or public"
  on public.recipes for select
  to anon, authenticated
  using (visibility = 'public' or owner_id = (select auth.uid()));

create policy "recipes: owner can insert"
  on public.recipes for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "recipes: owner can update"
  on public.recipes for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "recipes: owner can delete"
  on public.recipes for delete
  to authenticated
  using (owner_id = (select auth.uid()));

revoke insert, update, delete, truncate, references, trigger on public.recipes from anon;
revoke truncate, references, trigger on public.recipes from authenticated;

-- ---------------------------------------------------------------------------
-- recipe_ingredients: child of recipes; ownership comes from the parent row
-- ---------------------------------------------------------------------------
create table public.recipe_ingredients (
  id               uuid primary key default gen_random_uuid(),
  recipe_id        uuid not null
                   references public.recipes (id) on delete cascade,
  name             text not null
                   check (char_length(btrim(name)) between 1 and 200),
  quantity         numeric(12, 4)
                   check (quantity >= 0),
  unit             text
                   check (char_length(unit) <= 50),
  preparation      text
                   check (char_length(preparation) <= 200),
  optional         boolean not null default false,
  estimated_price  numeric(10, 2)
                   check (estimated_price >= 0),
  aisle            text
                   check (aisle in ('produce', 'meat', 'dairy', 'pantry', 'frozen',
                                    'bakery', 'household', 'other')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index recipe_ingredients_recipe_id_idx on public.recipe_ingredients (recipe_id);

create trigger recipe_ingredients_set_updated_at
  before update on public.recipe_ingredients
  for each row execute function public.set_updated_at();

alter table public.recipe_ingredients enable row level security;

-- D2: ingredients of a public recipe are readable (read-only) by everyone.
create policy "recipe_ingredients: read if parent recipe is own or public"
  on public.recipe_ingredients for select
  to anon, authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id
      and (r.visibility = 'public' or r.owner_id = (select auth.uid()))
  ));

create policy "recipe_ingredients: insert into own recipe"
  on public.recipe_ingredients for insert
  to authenticated
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.owner_id = (select auth.uid())
  ));

create policy "recipe_ingredients: update in own recipe"
  on public.recipe_ingredients for update
  to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.owner_id = (select auth.uid())
  ));

create policy "recipe_ingredients: delete from own recipe"
  on public.recipe_ingredients for delete
  to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.owner_id = (select auth.uid())
  ));

revoke insert, update, delete, truncate, references, trigger on public.recipe_ingredients from anon;
revoke truncate, references, trigger on public.recipe_ingredients from authenticated;
