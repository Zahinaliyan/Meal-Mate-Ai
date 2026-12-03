# Data Model — MealMate AI

All IDs are UUIDs. All tables use `created_at timestamptz default now()` and
`updated_at timestamptz default now()`.

## users_profiles
| Column | Type | Notes |
|---|---|---|
| id | uuid | Matches Supabase `auth.users.id` |
| display_name | text | Public profile name |
| household_size | int | Default 1 |
| cooking_skill | text | beginner, intermediate, advanced |
| weekly_budget | numeric(10,2) | Optional |
| currency | text | Default USD |
| dietary_preferences | text[] | e.g. vegetarian, vegan |
| allergies | text[] | e.g. peanuts, shellfish |
| cuisines | text[] | e.g. Italian, Thai |
| equipment | text[] | e.g. oven, air fryer |
| is_public_profile | boolean | Default false |

## recipes
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| owner_id | uuid | References `users_profiles.id` |
| title | text | Required |
| description | text | Optional |
| image_url | text | Optional |
| servings | int | Default 2 |
| prep_minutes | int | Optional |
| cook_minutes | int | Optional |
| instructions | jsonb | Ordered array of steps |
| tags | text[] | e.g. quick, vegetarian |
| allergens | text[] | User-declared |
| estimated_cost | numeric(10,2) | Optional |
| estimated_cost_per_serving | numeric(10,2) | Optional |
| source_type | text | user_created, ai_generated, imported |
| source_url | text | Optional, only for authorized imports |
| visibility | text | private, unlisted, public |
| is_ai_generated | boolean | Default false |
| nutrition | jsonb | Optional estimate |
| rating | numeric(2,1) | Optional |
| rating_count | int | Default 0 |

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
| end_date | date | Required |
| household_size | int | Default from profile |
| weekly_budget | numeric(10,2) | Optional |
| status | text | draft, active, completed |
| preferences_snapshot | jsonb | Diet, allergies, cuisines at generation time |
| estimated_total_cost | numeric(10,2) | Optional |

## planned_meals
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| meal_plan_id | uuid | References `meal_plans.id` |
| recipe_id | uuid | References `recipes.id`, nullable for manual meal |
| date | date | Required |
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
| source_recipe_ids | uuid[] | Traceability |

## meal_logs
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | References `users_profiles.id` |
| recipe_id | uuid | Optional |
| planned_meal_id | uuid | Optional |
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

## recipe_shares
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| recipe_id | uuid | References `recipes.id` |
| owner_id | uuid | References `users_profiles.id` |
| visibility | text | private, unlisted, public |
| share_token | text | For unlisted links |
| allow_comments | boolean | Default true |
| like_count | int | Default 0 |

## recipe_likes
| Column | Type | Notes |
|---|---|---|
| user_id | uuid | Composite key with recipe_id |
| recipe_id | uuid | Composite key with user_id |

## recipe_comments
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| recipe_id | uuid | References `recipes.id` |
| user_id | uuid | References `users_profiles.id` |
| body | text | Required |
| parent_comment_id | uuid | Optional |
| is_hidden | boolean | Default false |

## AI generation requests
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
- `recipes(owner_id)`, `recipes(visibility)`, `recipes(title)`, `recipes(tags)`
- `meal_plans(owner_id, start_date)`
- `planned_meals(meal_plan_id, date, meal_type)`
- `shopping_list_items(meal_plan_id, aisle)`
- `meal_logs(user_id, log_date)`
- `pantry_items(user_id, is_available)`
- `recipe_shares(recipe_id)`

## Data-retention rules
- Users can export or delete their account data.
- Deleting an account removes or anonymizes personal plans, logs, pantry items, and private recipes.
- Public recipes may be retained only with explicit user consent and a documented deletion process.
- AI request logs retain operational metadata, not full sensitive user prompts, unless necessary and consented to.