# Data Model — MealMate AI

All IDs are UUIDs. All tables use `created_at timestamptz default now()` and
`updated_at timestamptz default now()`.

**Source of truth:** the SQL in `supabase/migrations/` (with CHECK constraints,
foreign keys and RLS policies). This file is the readable summary. The 8 core
tables below are implemented; tables marked **Phase 2** are not yet built.

Implemented rules that apply to all 8 core tables:
- RLS is enabled in the same migration that creates the table. Owners can
  read and write only their own rows; child tables (`recipe_ingredients`,
  `planned_meals`, `shopping_list_items`) check ownership through the parent row.
- `updated_at` is maintained by the `set_updated_at()` trigger.
- Every foreign key column is indexed.
- Text limits: titles and names 1–200 characters; descriptions and notes ≤ 2000.
- Aisle values: produce, meat, dairy, pantry, frozen, bakery, household, other.

## users_profiles
| Column | Type | Notes |
|---|---|---|
| id | uuid | Matches Supabase `auth.users.id`; on delete cascade. Created by the `on_auth_user_created` trigger |
| display_name | text | Public profile name |
| household_size | int | Null until onboarding (no default); 1–5, or 6 for "6 or more"; must be > 0 |
| cooking_skill | text | beginner, intermediate, advanced |
| weekly_budget | numeric(10,2) | Optional; must be >= 0 |
| currency | text | Null until chosen (no default); 3-letter uppercase code; required when weekly_budget is set |
| meal_types | text[] | Meals to plan: subset of breakfast, lunch, dinner, snack; empty until onboarding |
| dietary_preferences | text[] | e.g. vegetarian, vegan; at most 30 items |
| allergies | text[] | Known allergens (e.g. peanuts, shellfish) plus free-text foods to avoid; at most 30 items |
| cuisines | text[] | e.g. italian, thai; at most 30 items |
| equipment | text[] | e.g. oven, air fryer |
| is_public_profile | boolean | Default false |
| onboarding_completed_at | timestamptz | Set when onboarding finishes; null means onboarding is still to do |

## recipes
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| owner_id | uuid | References `users_profiles.id` |
| title | text | Required |
| description | text | Optional |
| image_url | text | Optional |
| servings | int | Default 2; must be > 0 |
| prep_minutes | int | Optional |
| cook_minutes | int | Optional |
| instructions | jsonb | Ordered array of steps |
| tags | text[] | e.g. quick, vegetarian |
| allergens | text[] | User-declared |
| estimated_cost | numeric(10,2) | Optional |
| estimated_cost_per_serving | numeric(10,2) | Optional |
| source_type | text | user_created, ai_generated, imported |
| source_url | text | Optional, only allowed when source_type = imported |
| meal_type | text | Optional: breakfast, lunch, dinner, snack (used to filter recipes) |
| visibility | text | private, unlisted, public. Default private. **Single source of truth for recipe access.** Public rows (and their ingredients) are readable by everyone; unlisted is owner-only until share tokens (Phase 2) |
| is_ai_generated | boolean | Generated: `source_type = 'ai_generated'` (read-only) |
| nutrition | jsonb | Optional estimate |

Saving: the app saves a recipe and its ingredients through `save_recipe(p_recipe_id, p_recipe, p_ingredients)`,
one transaction, `SECURITY INVOKER` (RLS applies). A null id creates; otherwise only the caller's own recipe is
updated (anything else raises P0002 "recipe not found"). The owner is always `auth.uid()`. It needs 1–50
ingredients and replaces them all. Ingredient order is kept through `created_at` (the function spaces rows a
microsecond apart); a `position` column is an open question.

## recipe_ingredients
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| recipe_id | uuid | References `recipes.id` |
| name | text | Required |
| quantity | numeric(12,4) | Optional |
| unit | text | Optional |
| preparation | text | e.g. diced |
| optional | boolean | Default false |
| estimated_price | numeric(10,2) | Optional |
| aisle | text | Optional |

## meal_plans
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| owner_id | uuid | References `users_profiles.id` |
| title | text | Optional |
| start_date | date | Required |
| end_date | date | Required; >= start_date and at most 6 days after it (plans cover 1–7 days) |
| household_size | int | Default from profile |
| weekly_budget | numeric(10,2) | Optional |
| status | text | draft, active, completed |
| preferences_snapshot | jsonb | Diet, allergies, cuisines at generation time |
| estimated_total_cost | numeric(10,2) | Optional |

One active plan per day: exclusion constraint `meal_plans_no_overlapping_active` stops a user's **active** plans
from sharing any day (draft and completed plans may overlap; other users never conflict). A plan's dates cannot
change so that one of its meals falls outside them (trigger `check_meal_plan_dates_keep_meals`).

## planned_meals
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| meal_plan_id | uuid | References `meal_plans.id` |
| recipe_id | uuid | References `recipes.id`, nullable for manual meal; set null if the recipe is deleted. Must be a recipe the user can read (own or public). The app is stricter: it only plans the user's own recipes |
| title | text | Manual meal name; filled from the recipe title when a recipe is set, and kept as a placeholder if the recipe is deleted. A row needs recipe_id or title |
| date | date | Required; must be within the plan, both ends included (trigger `check_planned_meal_date`) |
| meal_type | text | breakfast, lunch, dinner, snack |
| servings | int | Required |
| status | text | planned, cooked, eaten, skipped |
| notes | text | Optional |
| estimated_cost | numeric(10,2) | Optional |

## shopping_list_items
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| meal_plan_id | uuid | References `meal_plans.id` |
| name | text | Required |
| quantity | numeric(12,4) | Optional |
| unit | text | Optional |
| aisle | text | Optional |
| is_purchased | boolean | Default false |
| is_pantry_item | boolean | Default false |
| estimated_price | numeric(10,2) | Optional |
| source_recipe_ids | uuid[] | Traceability; no foreign key possible, so the app must only store recipes the user can read |

## meal_logs
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | References `users_profiles.id` |
| recipe_id | uuid | Optional; must be a recipe the user can read; set null if the recipe is deleted |
| planned_meal_id | uuid | Optional; must be in one of the user's own plans; set null if deleted |
| title | text | Quick manual entry name; filled from the recipe title when a recipe is set. A row needs recipe_id or title |
| log_date | date | Required |
| meal_type | text | Required |
| portion | numeric(5,2) | Default 1 |
| status | text | eaten, skipped, cooked |
| notes | text | Optional |
| nutrition | jsonb | Optional estimate |

## pantry_items
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | References `users_profiles.id` |
| name | text | Required |
| quantity | numeric(12,4) | Optional |
| unit | text | Optional |
| expiry_date | date | Optional |
| location | text | pantry, fridge, freezer |
| is_available | boolean | Default true |

## recipe_shares (Phase 2)
Not created yet. Holds share links only: it never stores its own visibility, which
always comes from `recipes.visibility`.

| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| recipe_id | uuid | References `recipes.id` |
| owner_id | uuid | References `users_profiles.id` |
| share_token | text | For unlisted links |
| allow_comments | boolean | Default true |
| like_count | int | Default 0 |

## recipe_likes (Phase 2)
| Column | Type | Notes |
|---|---|---|
| user_id | uuid | Composite key with recipe_id |
| recipe_id | uuid | Composite key with user_id |

## recipe_comments (Phase 2)
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| recipe_id | uuid | References `recipes.id` |
| user_id | uuid | References `users_profiles.id` |
| body | text | Required |
| parent_comment_id | uuid | Optional |
| is_hidden | boolean | Default false |

## ai_generation_requests (not created yet)
The AI request log. Created with the AI work, in its own migration with RLS.
Stores operational metadata only (see Data-retention rules), never full prompts.

| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | References `users_profiles.id` |
| request_type | text | meal_plan, recipe, substitution, cooking_help |
| model | text | Claude model identifier |
| input_summary | jsonb | Non-sensitive structured request metadata |
| output | jsonb | Validated AI response |
| status | text | pending, succeeded, failed, validation_failed |
| latency_ms | int | Optional |
| input_tokens | int | Optional |
| output_tokens | int | Optional |
| error_code | text | Optional |

## Indexes
- `recipes(owner_id)`, `recipes(visibility)`, `recipes(title)`, `recipes(tags)` (GIN)
- `meal_plans(owner_id, start_date)`
- `planned_meals(meal_plan_id, date, meal_type)`
- `shopping_list_items(meal_plan_id, aisle)`
- `meal_logs(user_id, log_date)`
- `pantry_items(user_id, is_available)`
- `recipe_shares(recipe_id)` (Phase 2)

- Plus an index on every foreign key column (for example `recipe_ingredients(recipe_id)`,
  `planned_meals(recipe_id)`, `meal_logs(recipe_id)`, `meal_logs(planned_meal_id)`)

## Deferred
- `recipes.rating` and `rating_count` were removed until a ratings table exists
  (an owner could otherwise set their own rating). Favorites need a table too.

## Data-retention rules
- Users can export or delete their account data.
- Deleting an account removes or anonymizes personal plans, logs, pantry items, and private recipes.
- Public recipes may be retained only with explicit user consent and a documented deletion process.
- AI request logs (`ai_generation_requests`) retain operational metadata, not full sensitive user prompts, unless necessary and consented to.