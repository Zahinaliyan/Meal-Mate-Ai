-- Wednesday (D1): onboarding fields on users_profiles. Additive only.
--
-- Onboarding must start with nothing preselected, so the answers it collects
-- can no longer have defaults:
--   * household_size and currency become nullable with no default
--     (existing rows keep their values);
--   * a budget needs a currency;
--   * meal_types records which meals the user wants planned;
--   * onboarding_completed_at is set when the user finishes onboarding.
-- RLS is unchanged: the owner-only select/update policies cover new columns.

alter table public.users_profiles
  alter column household_size drop not null,
  alter column household_size drop default,
  alter column currency drop not null,
  alter column currency drop default;

alter table public.users_profiles
  add column meal_types text[] not null default '{}'
    constraint users_profiles_meal_types_check
    check (meal_types <@ array['breakfast', 'lunch', 'dinner', 'snack']::text[]),
  add column onboarding_completed_at timestamptz;

alter table public.users_profiles
  add constraint users_profiles_budget_needs_currency
    check (weekly_budget is null or currency is not null),
  -- Bound list sizes so one row cannot grow without limit. The app allows far
  -- fewer (see src/lib/profile/options.ts); these are a backstop.
  add constraint users_profiles_list_sizes
    check (
      cardinality(dietary_preferences) <= 30
      and cardinality(allergies) <= 30
      and cardinality(cuisines) <= 30
      and cardinality(equipment) <= 30
    );

comment on column public.users_profiles.meal_types is
  'Meals to plan: any of breakfast, lunch, dinner, snack. Empty until onboarding.';
comment on column public.users_profiles.onboarding_completed_at is
  'When the user finished onboarding; null means onboarding is still to do.';
