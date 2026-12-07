-- =============================================================================
-- LOCAL DEVELOPMENT ONLY. NOT FOR PRODUCTION. DO NOT RUN AGAINST A REMOTE DB.
-- =============================================================================
-- Loaded by `supabase db reset` on the local stack (see supabase/config.jsonc,
-- db.seed.sql_paths). All people, emails and data here are fictional.
-- The two users have NO password, so they cannot sign in; they exist only to
-- own sample rows. Sign up through the app to get a usable account.
-- Emails use the reserved .test domain, which can never receive mail.
-- =============================================================================

-- Fake users. The on_auth_user_created trigger creates their profiles.
-- Empty-string token columns keep the local auth service happy.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('5eed0000-0000-4000-a000-00000000a11c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'alice@example.test', null, now(),
   '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('5eed0000-0000-4000-a000-000000000b0b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'bob@example.test', null, now(),
   '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now());

update public.users_profiles set
  display_name = 'Alice (sample)', household_size = 2, cooking_skill = 'beginner',
  weekly_budget = 75, currency = 'USD', dietary_preferences = '{vegetarian}',
  cuisines = '{italian,thai}', equipment = '{oven}', meal_types = '{lunch,dinner}',
  onboarding_completed_at = now()
where id = '5eed0000-0000-4000-a000-00000000a11c';

update public.users_profiles set
  display_name = 'Bob (sample)', household_size = 4, cooking_skill = 'intermediate',
  weekly_budget = 120, currency = 'USD', cuisines = '{mexican}',
  meal_types = '{breakfast,dinner}', onboarding_completed_at = now()
where id = '5eed0000-0000-4000-a000-000000000b0b';

-- Recipes: Alice has one public and one private; Bob has one public.
insert into public.recipes
  (id, owner_id, title, description, servings, prep_minutes, cook_minutes,
   instructions, tags, estimated_cost, estimated_cost_per_serving, visibility)
values
  ('5eed1000-0000-4000-a000-000000000001', '5eed0000-0000-4000-a000-00000000a11c',
   'Tomato Basil Pasta', 'Sample recipe for local development.', 2, 10, 15,
   '["Boil pasta.", "Simmer tomatoes with garlic.", "Toss with basil."]',
   '{vegetarian,quick}', 6.50, 3.25, 'public'),
  ('5eed1000-0000-4000-a000-000000000002', '5eed0000-0000-4000-a000-00000000a11c',
   'Family Lentil Soup', 'Private sample recipe.', 4, 15, 40,
   '["Saute onion.", "Add lentils and stock.", "Simmer 35 minutes."]',
   '{vegetarian,budget-friendly}', 5.00, 1.25, 'private'),
  ('5eed1000-0000-4000-a000-000000000003', '5eed0000-0000-4000-a000-000000000b0b',
   'Black Bean Tacos', 'Public sample recipe.', 4, 10, 10,
   '["Warm beans with spices.", "Fill tortillas.", "Top with salsa."]',
   '{quick,high-protein}', 8.00, 2.00, 'public');

insert into public.recipe_ingredients (recipe_id, name, quantity, unit, preparation, estimated_price, aisle) values
  ('5eed1000-0000-4000-a000-000000000001', 'spaghetti', 200, 'g', null, 1.20, 'pantry'),
  ('5eed1000-0000-4000-a000-000000000001', 'tomatoes', 400, 'g', 'chopped', 2.50, 'produce'),
  ('5eed1000-0000-4000-a000-000000000001', 'basil', 1, 'bunch', null, 1.80, 'produce'),
  ('5eed1000-0000-4000-a000-000000000002', 'red lentils', 300, 'g', 'rinsed', 2.00, 'pantry'),
  ('5eed1000-0000-4000-a000-000000000002', 'onion', 1, 'piece', 'diced', 0.50, 'produce'),
  ('5eed1000-0000-4000-a000-000000000003', 'black beans', 400, 'g', 'drained', 1.50, 'pantry'),
  ('5eed1000-0000-4000-a000-000000000003', 'corn tortillas', 8, 'piece', null, 2.50, 'bakery');

-- Alice's 3-day plan using her own recipes, Bob's public recipe, and a manual meal.
insert into public.meal_plans (id, owner_id, title, start_date, end_date, household_size, weekly_budget, status) values
  ('5eed2000-0000-4000-a000-000000000001', '5eed0000-0000-4000-a000-00000000a11c',
   'Sample 3-day dinners', current_date, current_date + 2, 2, 75, 'active');

insert into public.planned_meals (meal_plan_id, recipe_id, title, date, meal_type, servings, estimated_cost) values
  ('5eed2000-0000-4000-a000-000000000001', '5eed1000-0000-4000-a000-000000000001', null, current_date, 'dinner', 2, 6.50),
  ('5eed2000-0000-4000-a000-000000000001', '5eed1000-0000-4000-a000-000000000003', null, current_date + 1, 'dinner', 2, 4.00),
  ('5eed2000-0000-4000-a000-000000000001', null, 'Leftovers', current_date + 2, 'dinner', 2, null);

insert into public.shopping_list_items (meal_plan_id, name, quantity, unit, aisle, estimated_price, source_recipe_ids) values
  ('5eed2000-0000-4000-a000-000000000001', 'spaghetti', 200, 'g', 'pantry', 1.20, '{5eed1000-0000-4000-a000-000000000001}'),
  ('5eed2000-0000-4000-a000-000000000001', 'tomatoes', 400, 'g', 'produce', 2.50, '{5eed1000-0000-4000-a000-000000000001}'),
  ('5eed2000-0000-4000-a000-000000000001', 'black beans', 200, 'g', 'pantry', null, '{5eed1000-0000-4000-a000-000000000003}');

insert into public.meal_logs (user_id, recipe_id, title, log_date, meal_type, status, notes) values
  ('5eed0000-0000-4000-a000-00000000a11c', '5eed1000-0000-4000-a000-000000000002', null, current_date - 1, 'dinner', 'cooked', 'Sample log'),
  ('5eed0000-0000-4000-a000-00000000a11c', null, 'Toast and fruit', current_date, 'breakfast', 'eaten', null);

insert into public.pantry_items (user_id, name, quantity, unit, location, expiry_date) values
  ('5eed0000-0000-4000-a000-00000000a11c', 'rice', 1, 'kg', 'pantry', null),
  ('5eed0000-0000-4000-a000-00000000a11c', 'milk', 1, 'l', 'fridge', current_date + 5),
  ('5eed0000-0000-4000-a000-000000000b0b', 'frozen peas', 500, 'g', 'freezer', null);
