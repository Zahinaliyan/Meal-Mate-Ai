-- Group (a): shared updated_at trigger function, users_profiles, and the
-- trigger that creates a profile when a new auth user signs up.
-- Additive only. RLS is enabled in this same migration.

-- ---------------------------------------------------------------------------
-- Shared: keep updated_at current on every UPDATE
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- users_profiles: one row per auth user (id = auth.users.id)
-- ---------------------------------------------------------------------------
create table public.users_profiles (
  id                  uuid primary key
                      references auth.users (id) on delete cascade,
  display_name        text
                      check (display_name is null or char_length(display_name) between 1 and 200),
  household_size      integer not null default 1
                      check (household_size > 0),
  cooking_skill       text
                      check (cooking_skill in ('beginner', 'intermediate', 'advanced')),
  weekly_budget       numeric(10, 2)
                      check (weekly_budget >= 0),
  currency            text not null default 'USD'
                      check (currency ~ '^[A-Z]{3}$'),
  dietary_preferences text[] not null default '{}',
  allergies           text[] not null default '{}',
  cuisines            text[] not null default '{}',
  equipment           text[] not null default '{}',
  is_public_profile   boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.users_profiles is
  'Per-user preferences. Owner can read and update; rows are created by the '
  'on_auth_user_created trigger and removed when the auth user is deleted.';

create trigger users_profiles_set_updated_at
  before update on public.users_profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: owner can select and update only. No insert or delete policy (D8):
-- the sign-up trigger inserts, and deleting the auth user cascades.
-- ---------------------------------------------------------------------------
alter table public.users_profiles enable row level security;

create policy "users_profiles: owner can read"
  on public.users_profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "users_profiles: owner can update"
  on public.users_profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Defense in depth: signed-out users can never write; TRUNCATE bypasses RLS.
revoke insert, update, delete, truncate, references, trigger
  on public.users_profiles from anon;
revoke truncate, references, trigger
  on public.users_profiles from authenticated;

-- ---------------------------------------------------------------------------
-- Create a profile row for every new auth user.
-- SECURITY DEFINER so it can insert despite RLS; empty search_path so it
-- cannot be hijacked. It copies only the user id: no client-supplied metadata.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users_profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
