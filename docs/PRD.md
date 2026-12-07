# Product Requirements Document (PRD)

# MealMate AI

**Version:** 1.0  
**Status:** Draft for MVP  
**Owner:** Product / Founder  
**Last updated:** December 1, 2026  

## 1. Summary

MealMate AI is a web application that helps people plan meals, manage a grocery
budget, discover and save recipes, track what they eat, share recipes, and get
practical AI-powered cooking help.

The product’s core promise is:

> **Plan a week of meals that fits your budget, preferences, and schedule—then
> cook it with confidence.**

The MVP focuses on the essential loop:

1. Set preferences and budget  
2. Generate or manually create a meal plan  
3. Review recipes and shopping list  
4. Track meals and spending  
5. Ask AI for cooking help  
6. Save recipes (sharing and community are Phase 2)  

## 2. Goals

### Product goals
- Help users decide what to cook without spending excessive time searching.
- Help users create a grocery list that fits a weekly budget.
- Reduce food waste by incorporating pantry items and leftovers.
- Make cooking approachable for beginners through clear recipes and AI assistance.
- Build a recipe community where users can save, rate, and share meals (Phase 2).

### Business goals
- Achieve strong activation: users create their first meal plan quickly.
- Increase retention through weekly planning and meal tracking.
- Create a path to monetization through a premium tier.
- Build a library of high-quality user-created and AI-assisted recipes.

## 3. Non-goals

The MVP will not include:

- Medical nutrition therapy or personalized clinical dietary advice.
- Automatic grocery ordering or delivery.
- Real-time grocery inventory management.
- Restaurant reservations or food delivery.
- Direct messaging between users.
- Full personal-finance management.
- Recipe scraping from websites without authorization.
- Guaranteed nutrition accuracy or allergen safety.

## 4. Target users

### Primary persona: Busy home cook
**Maya, 29**  
Maya works full time and wants to cook more often but does not want to spend
hours deciding what to make. She wants quick weeknight meals, a shopping list,
and a grocery budget.

**Needs**
- Fast weekly meal planning
- Simple recipes with clear steps
- A consolidated grocery list
- Affordable meals
- Substitutions when an ingredient is missing

### Secondary persona: Budget-conscious household
**Daniel and Priya, 35 and 33**  
They cook for a family of four and want to reduce grocery spending while
avoiding repetitive meals.

**Needs**
- Family-sized servings
- Budget limits
- Leftover planning
- Kid-friendly and dietary preferences
- Cost per serving

### Secondary persona: Beginner cook
**Alex, 21**  
Alex is learning to cook and often feels intimidated by recipes.

**Needs**
- Simple instructions
- Ingredient substitutions
- Cooking-time guidance
- Basic technique explanations
- Recipes matched to available equipment

## 5. User journeys

### Journey 1: Create a weekly plan
1. User signs up and completes onboarding.
2. User enters household size, dietary preferences, allergies, cooking skill, and weekly grocery budget.
3. User chooses the number of days and meal types to plan.
4. User clicks “Generate meal plan.”
5. AI returns meals, recipes, estimated costs, and a shopping list.
6. User reviews, swaps, removes, or adds meals.
7. User saves the plan.

### Journey 2: Shop within budget
1. User opens a meal plan.
2. User views the consolidated shopping list grouped by aisle.
3. User marks pantry items they already own.
4. User sees the estimated grocery total and remaining budget.
5. User swaps a meal if the plan exceeds budget.
6. User checks off items while shopping.

### Journey 3: Cook with AI help
1. User opens a recipe while cooking.
2. User asks, “I do not have garlic. What can I use?”
3. AI provides substitution options and adjusted guidance.
4. User asks, “Scale this recipe to six servings.”
5. AI updates ingredient quantities for review.
6. User confirms before saving changes.

### Journey 4: Track meals
1. After eating, user opens the meal tracker.
2. User marks breakfast, lunch, or dinner as eaten, cooked, or skipped.
3. User attaches a recipe or creates a quick manual entry.
4. User views weekly meal history and estimated nutrition.

### Journey 5: Share a recipe (Phase 2)
1. User creates or saves a recipe.
2. User chooses public, unlisted, or private visibility.
3. User copies a share link or shares the recipe to their profile.
4. Other users can view, save, like, and comment on public recipes.

## 6. MVP features

## 6.1 Accounts and onboarding

### User stories
- As a new user, I want to create an account so that I can save my meal plans and recipes.
- As a new user, I want to enter my household size, dietary needs, allergies, cooking skill, and budget so that meal recommendations fit my situation.
- As a returning user, I want to update my preferences so that future plans remain relevant.

### Acceptance criteria
- Users can sign up with email and password.
- Users can sign in with email/password and at least one OAuth provider.
- Users must verify their email before accessing personal data.
- Onboarding collects household size, dietary preferences, allergies, cuisine preferences, cooking skill, weekly budget, and optional kitchen equipment.
- Users can skip optional fields.
- Users can edit preferences later in Settings.
- Preferences are saved to the user profile and used as defaults for meal-plan generation.
- Users can delete their account and associated personal data.

## 6.2 Meal planner

### User stories
- As a user, I want to create a meal plan for 1–7 days so that I know what to cook.
- As a user, I want AI to suggest meals based on my preferences, budget, and available time.
- As a user, I want to replace a suggested meal so that I stay in control of my plan.
- As a user, I want to change the number of servings so that recipes match my household.
- As a user, I want to mark meals as cooked, eaten, or skipped so that I can track progress.

### Functional requirements
- Users can create a meal plan for 1–7 days.
- Users can plan breakfast, lunch, dinner, and optional snacks.
- Users can generate a plan using AI or build one manually.
- Users can assign a recipe to a meal slot.
- Users can remove a meal, replace a meal, or add a custom meal.
- Users can change servings per meal.
- Users can duplicate a previous week’s plan.
- Users can mark each planned meal as `planned`, `cooked`, `eaten`, or `skipped`.
- Users can add notes to a meal.
- Users can regenerate an individual meal without regenerating the whole plan.

### AI requirements
- The AI meal-plan generator must consider:
  - Household size
  - Number of days
  - Meal types
  - Dietary preferences
  - Allergies and excluded ingredients
  - Cuisine preferences
  - Cooking skill
  - Weekly budget
  - Available pantry items
  - Previously favorited recipes, where available
- AI output must be structured JSON and validated before saving.
- AI-generated recipes must be clearly labeled as AI-generated.
- Users must be able to edit every AI-generated recommendation.
- If AI generation fails, users must see a clear error and be able to retry.

### Acceptance criteria
- A user can create a 7-day plan in under two minutes.
- A generated plan includes a recipe, servings, estimated cost, and preparation/cooking time for each meal.
- A user can swap any meal without regenerating the entire plan.
- Changing servings updates ingredient quantities and shopping-list quantities.
- A user can save a plan even if it exceeds budget, provided a warning is displayed.
- A user cannot view, edit, or delete another user’s meal plan.

## 6.3 Recipes

### User stories
- As a user, I want to browse and search recipes so that I can find meals I want to cook.
- As a user, I want to create my own recipes so that I can save family favorites.
- As a user, I want to save recipes to favorites so that I can find them later.
- As a user, I want to scale a recipe’s servings so that I can cook for more or fewer people.
- As a user, I want to share a recipe so that friends and family can cook it too.

### Functional requirements
- Users can browse featured, popular, and recently added recipes.
- Users can search recipes by title, ingredient, tag, cuisine, dietary preference, and cooking time.
- Users can filter by vegetarian, vegan, gluten-free, dairy-free, quick, budget-friendly, high-protein, and other tags.
- Users can create, edit, and delete their own recipes.
- Recipes include:
  - Title
  - Description
  - Image
  - Servings
  - Prep time
  - Cook time
  - Ingredients with quantity, unit, preparation, and optional notes
  - Ordered instructions
  - Tags
  - Allergens
  - Estimated cost
  - Estimated cost per serving
  - Nutrition estimate, optional
  - Source type: user-created, AI-generated, or imported
- Users can favorite and unfavorite recipes.
- Users can rate recipes from 1–5 stars.
- Users can scale servings and see recalculated ingredient quantities.
- Users can choose recipe visibility:
  - Private: only owner
  - Unlisted: accessible by share link
  - Public: discoverable in search and profile

### Acceptance criteria
- Recipe creation requires a title, at least one ingredient, and at least one instruction step.
- Users cannot edit or delete another user’s private recipe.
- Changing servings recalculates ingredient quantities.
- A user can favorite a recipe and find it in their favorites list.
- A private recipe is not visible in public search results.
- An unlisted recipe is accessible only through its share link.
- A public recipe can be viewed, saved, and rated by other authenticated users.

## 6.4 Shopping list and budget planner

### User stories
- As a user, I want a shopping list generated from my meal plan so that I know what to buy.
- As a user, I want duplicate ingredients merged so that I do not buy the same item twice.
- As a user, I want ingredients grouped by grocery aisle so that shopping is easier.
- As a user, I want to set a weekly grocery budget so that I can control spending.
- As a user, I want to see estimated cost per serving so that I can compare meals.
- As a user, I want to mark items I already own so that I do not buy duplicates.

### Functional requirements
- Users can generate a shopping list from a meal plan.
- The list combines ingredients across all planned meals.
- Duplicate ingredients merge when name and unit match.
- Ingredient quantities scale according to planned servings.
- Users can mark items as purchased.
- Users can add custom shopping-list items.
- Users can edit or delete shopping-list items.
- Users can mark an item as a pantry item.
- Users can set a weekly grocery budget.
- Users can see:
  - Estimated total grocery cost
  - Remaining budget
  - Cost per meal
  - Cost per serving
  - Budget status: on track (under 80% of the budget), near budget (80–100%),
    over budget (over 100%), plus “no budget set” and “price estimate unavailable”
    (formula: Architecture §10.2)
- Users can exclude pantry items from the shopping list.
- Users can view a cost breakdown by meal.

### Budget rules
- Recipe cost is calculated from ingredient quantities and available price estimates.
- Cost per serving is:

  `total recipe cost / recipe servings`

- Planned grocery cost is the sum of shopping-list item estimates after pantry exclusions.
- If price data is unavailable, the app must display “price estimate unavailable” rather than inventing a price.
- Budget warnings must not prevent users from saving or cooking a plan.

### Acceptance criteria
- Two recipes requiring 200 g of rice each produce one 400 g rice shopping-list item.
- Changing a meal from 2 servings to 4 servings doubles its ingredient quantities.
- Marking an item as pantry-owned removes it from the active shopping list but retains it in the plan.
- Setting a weekly budget displays estimated total, remaining budget, and over-budget warning when applicable.
- Users can add a custom item to the shopping list.
- Users cannot access another user’s shopping list.

## 6.5 Meal tracker

### User stories
- As a user, I want to log meals I ate so that I can maintain a food history.
- As a user, I want to mark a planned meal as cooked so that I can see what I actually made.
- As a user, I want to view my meal history so that I can identify favorite meals and repeat successful plans.
- As a user, I want to see simple nutrition estimates so that I can make informed choices.

### Functional requirements
- Users can log a meal for a specific date and meal type.
- Users can log a recipe-based meal or create a manual meal entry.
- Users can set portion size.
- Users can mark meals as eaten, cooked, or skipped.
- Users can add notes, such as “made half the recipe” or “used tofu instead of chicken.”
- Users can view meal history by day, week, and month.
- Users can view favorite meals and frequently cooked recipes.
- Users can view estimated calories, protein, carbohydrates, and fat when nutrition data is available.
- Nutrition values must be labeled as estimates.

### Acceptance criteria
- Users can log a meal in under 10 seconds.
- Users can attach a recipe to a meal log.
- Users can edit or delete their own meal logs.
- Users can view weekly meal history.
- Nutrition estimates display a visible “estimate” label.
- Users cannot view or edit another user’s meal log.

## 6.6 AI cooking assistant

### User stories
- As a user, I want to ask for ingredient substitutions so that I can still cook a recipe.
- As a user, I want to scale a recipe so that I can cook for my household.
- As a user, I want cooking guidance so that I can follow a recipe confidently.
- As a user, I want meal ideas based on ingredients I already have so that I can reduce waste.

### Functional requirements
- Users can ask questions about a specific recipe or a general cooking topic.
- The assistant can answer:
  - Ingredient substitutions
  - Serving-size adjustments
  - Cooking-time questions
  - Basic technique questions
  - Recipe modification ideas
  - Meal ideas from available ingredients
- The assistant must know the active recipe and user preferences when relevant.
- The assistant must not silently modify a saved recipe or meal plan.
- Any proposed recipe or plan change must require explicit user confirmation.
- Responses must be concise, actionable, and mobile-friendly.
- The assistant must provide food-safety cautions when relevant.
- The assistant must state when it is uncertain rather than inventing facts.

### Acceptance criteria
- A user can ask for a substitution and receive at least one practical alternative.
- A user can request a serving-size change and receive adjusted ingredient quantities.
- A user can ask for meal ideas using pantry ingredients.
- AI responses are clearly identified as AI-generated.
- AI cannot directly change a recipe or meal plan without user confirmation.
- Food-safety questions include appropriate cautions.
- The assistant does not provide medical advice or claim to diagnose conditions.

## 6.7 Recipe sharing and community (Phase 2)

> **Not in the MVP.** Design.md §15 keeps recipe-sharing and community UI out of
> the MVP, so this section is Phase 2. Until then `recipes.visibility` is the only
> access control (public recipes are readable by everyone; unlisted behaves as
> private). Share links, likes, comments, reports and public profiles come later.

### User stories
- As a user, I want to share a recipe with a link so that friends can cook it.
- As a user, I want to publish a recipe publicly so that others can discover it.
- As a user, I want to like and save public recipes so that I can revisit them.
- As a user, I want to comment on public recipes so that I can share feedback.

### Functional requirements
- Users can share a public or unlisted recipe through a link.
- Users can view public recipes without an account.
- Users must sign in to save, like, comment, or create recipes.
- Users can like and unlike public recipes.
- Users can comment on public recipes if comments are enabled.
- Users can report inappropriate recipes or comments.
- Recipe owners can hide or delete comments on their own recipes.
- Public profiles can display a user’s public recipes, if the user enables a public profile.

### Acceptance criteria
- A public recipe link opens without requiring authentication.
- An unlisted recipe link works only with its unique share token.
- A private recipe cannot be accessed through search, profile pages, or guessed URLs.
- Users can like a public recipe once and remove the like.
- Users can report a recipe or comment.
- A recipe owner can hide comments on their own recipe.

## 7. AI product rules

### Meal-plan generation
- The AI must return structured JSON matching the app’s meal-plan schema.
- Claude structured outputs should be used to constrain responses to a defined schema and make the output reliably parseable. [31][37]
- The app must validate AI output before saving it.
- If validation fails, the system retries once with a more constrained prompt.
- If retry fails, the system shows a friendly error and offers manual planning.

### Recipe generation
- AI can generate a recipe from:
  - Ingredients on hand
  - Cuisine preference
  - Dietary restrictions
  - Cooking skill
  - Available time
  - Budget target
- AI-generated recipes must include:
  - Title
  - Description
  - Servings
  - Ingredients
  - Steps
  - Estimated time
  - Estimated cost
  - Tags
  - Allergen notes
- AI-generated recipes must be editable and clearly labeled.

### Cooking assistance
- The assistant must use only the recipe and user context relevant to the request.
- It must not have permission to modify data on its own.
- It must return a proposed change for user confirmation when a change is needed.
- It must avoid unsupported medical, allergen-safety, or food-safety guarantees.

## 8. UX requirements

### Design principles
- Mobile-first, clean, friendly, and low-friction.
- Prioritize the next action: “Generate plan,” “Add to shopping list,” “Start cooking,” “Log meal.”
- Show progress clearly during AI generation.
- Make manual editing easy; AI is an assistant, not a gatekeeper.
- Use plain language and avoid technical nutrition jargon.
- Make budget information visible but not intimidating.

### Core screens
1. Landing page
2. Sign up / sign in
3. Onboarding
4. Dashboard
5. Meal planner
6. Recipe detail
7. Recipe creation/editing
8. Shopping list
9. Budget dashboard
10. Meal tracker
11. AI cooking assistant
12. Recipe search and discovery
13. Public recipe page (Phase 2)
14. User profile
15. Settings

### Accessibility requirements
- Support keyboard navigation.
- Maintain visible focus states.
- Use semantic HTML and meaningful labels.
- Provide alt text for meaningful images.
- Meet WCAG 2.2 AA contrast requirements where practical.
- Ensure core flows work on small mobile screens.

## 9. Data requirements

The app must store:

- User profiles and preferences
- Recipes and ingredients
- Meal plans and planned meals
- Shopping-list items
- Meal logs
- Pantry items
- Recipe shares, likes, and comments (Phase 2)
- AI request metadata

Personal data must be protected with row-level security. Public recipe data must
expose only intended fields. Private meal plans, meal logs, pantry data, and
private recipes must never be accessible to other users.

## 10. Performance requirements

- Initial page load should feel fast on a typical mobile connection.
- Recipe search should return results within 1 second for common queries.
- AI meal-plan generation should show progress within 2 seconds.
- Shopping-list calculations should update immediately after meal or serving changes.
- The app must remain usable during AI generation, allowing users to navigate away without losing saved work.

## 11. Security and privacy requirements

- All user-owned data must be protected by row-level security.
- API keys and service-role credentials must remain server-side only.
- All user inputs must be validated before database writes or AI calls.
- File uploads must validate type, size, and user ownership.
- Public sharing must expose only intended recipe fields.
- The app must provide account deletion and data-export capabilities.
- AI requests must apply rate limits and usage monitoring.
- The app must not claim medical accuracy for nutrition or allergen information.

## 12. Analytics and success metrics

| Metric | Definition | MVP target |
|---|---|---|
| Activation | Percentage of new users who create a meal plan within 24 hours | 40% |
| Time to first plan | Median time from signup to first saved meal plan | Under 5 minutes |
| Weekly planner usage | Percentage of active users who create or edit a plan weekly | 30% |
| Shopping-list usage | Percentage of plans that generate a shopping list | 60% |
| Meal logging | Percentage of active users who log at least one meal weekly | 25% |
| AI plan acceptance | Percentage of AI-generated plans saved without major regeneration | 60% |
| Budget adherence | Percentage of activated plans completed within budget | 50% |
| Recipe sharing | Percentage of active users who share at least one recipe in 30 days | 10% |

## 13. Release plan

### MVP release
- Authentication and onboarding
- Recipe library and recipe creation
- Weekly meal planner
- AI meal-plan generation
- Shopping-list generation
- Budget planner
- Meal tracker
- AI cooking assistant

### Post-MVP release
- Recipe sharing and community: share links, likes, comments, reports (Phase 2)
- Pantry-based suggestions
- Leftover planning
- Recipe URL/text import
- Recipe collections and cookbooks
- Public profiles and follows
- Advanced nutrition tracking
- Family/household sharing
- Grocery price estimates
- Premium subscription

## 14. Open questions

- Should the initial launch support multiple currencies or start with one currency?
- Should users be able to import recipes from URLs at launch, or should this wait until copyright and permissions are addressed?
- Should nutrition estimates be optional at launch or required for all recipes?
- ~~Should public profiles be enabled at launch or introduced with the community phase?~~
  Decided: with the community phase (Phase 2).
- Should the first premium tier focus on longer meal plans, advanced AI planning, or family sharing?

## 15. Edge cases and failure modes

The product must behave predictably when users provide unusual, incomplete,
conflicting, or malicious input.

### 15.1 Meal planning
- Reject invalid date ranges and overlapping active-plan conflicts.
- Preserve meals when a recipe is archived or deleted, using a clear placeholder.
- Ask before changing servings across an existing plan.
- Support one-meal-type plans and empty plans.
- Prevent duplicate generation requests.
- Handle time-zone boundaries and daylight-saving changes consistently.

### 15.2 Recipes and ingredients
- Reject recipes with zero servings, ingredients, or steps.
- Normalize compatible units before merging shopping-list quantities.
- Do not automatically merge similar but distinct ingredients.
- Support optional ingredients, alternatives, fractions, and “to taste.”
- Preserve drafts and warn before losing unsaved edits.
- Prevent divide-by-zero errors during serving scaling.

### 15.3 Budget and shopping
- Distinguish “no price data” from “$0 cost.”
- Warn on partial cost data.
- Allow zero-budget planning with an over-budget warning.
- Reject negative budgets.
- Retain historical currency and pricing policy.
- Let users exclude recipes or individual items from shopping lists.

### 15.4 AI
- Detect contradictory preferences and ask for clarification.
- Prioritize allergies and exclusions over cuisine preferences.
- Reject AI output containing excluded allergens.
- Validate all AI output before saving or display.
- Retry invalid output once, then provide manual fallback.
- Handle rate limits, outages, timeouts, and malformed responses gracefully.
- Require explicit confirmation for any AI-initiated change.
- Treat user-provided text as untrusted data.

### 15.5 Sharing and community (Phase 2)
- Regenerating an unlisted link must invalidate the old link.
- Preserve or clearly communicate changes when a public recipe is edited.
- Prevent duplicate likes and comments on disabled recipes.
- Separate view access from edit access.
- Define public-content handling after account deletion.

### 15.6 Accounts and data
- Define account-linking behavior for duplicate emails across providers.
- Preserve unsaved work during session expiration where feasible.
- Define concurrent-edit behavior for meal plans.
- Provide data export and irreversible account deletion with explicit confirmation.
- Remove or anonymize personal data according to the retention policy.