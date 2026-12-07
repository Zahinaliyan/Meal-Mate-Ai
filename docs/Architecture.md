# Architecture — MealMate AI

## 1. Overview

MealMate AI is a responsive web application that helps users plan meals,
manage grocery budgets, discover and save recipes, track meals, share recipes,
and receive AI-powered cooking assistance.

The architecture prioritizes:

- Fast, mobile-first user experience
- Secure user-owned data
- Reliable AI-generated meal plans and recipes
- Clear separation between AI suggestions and user-confirmed actions
- Simple deployment and maintainability

## 2. Technology choices

| Layer | Technology | Reason |
|---|---|---|
| Frontend | Next.js App Router, React, TypeScript | Server rendering, routing, server actions, strong typing |
| Styling | Tailwind CSS | Fast, consistent responsive UI |
| Forms and validation | React Hook Form + Zod | Shared validation between client and server |
| Database | Supabase Postgres | Relational data, auth integration, RLS |
| Authentication | Supabase Auth | Email/password and OAuth authentication |
| File storage | Supabase Storage | Recipe and profile images |
| AI | Anthropic Claude API | Meal planning, recipes, substitutions, cooking help |
| Hosting | Vercel | Next.js deployment and serverless functions |
| Testing | Vitest + Testing Library + Playwright | Unit, component, and end-to-end testing |
| Observability | Vercel Analytics, structured logs, Sentry | Product and error monitoring |

## 3. System architecture

```text
+-------------------+
|     Browser       |
| Next.js React UI  |
+---------+---------+
          |
          | HTTPS
          v
+-------------------+
|    Vercel /       |
|    Next.js App    |
|  Server Components|
|  Server Actions   |
|  Route Handlers   |
+---------+---------+
          |
          +----------------------+----------------------+
          |                      |                      |
          v                      v                      v
+-------------------+  +-------------------+  +-------------------+
|    Supabase       |  |  Anthropic Claude |  | External services |
| Auth / Postgres / |  |      API          |  | Email, analytics, |
| Storage / RLS     |  |                   |  | future grocery    |
+-------------------+  +-------------------+  +-------------------+
```

## 4. Application layers

### 4.1 Presentation layer

The presentation layer contains React components and routes.

Responsibilities:
- Render pages and components
- Capture user input
- Display loading, empty, error, and success states
- Trigger server actions or API routes
- Display AI-generated content clearly

Rules:
- Use React Server Components by default.
- Use Client Components only when interaction is required.
- Do not place secrets, database credentials, or service-role keys in client components.
- Do not fetch private data directly from client components.
- Use accessible, semantic HTML.

### 4.2 Application layer

The application layer contains server actions, route handlers, and business
services.

Responsibilities:
- Authenticate users
- Authorize access to resources
- Validate input
- Execute business rules
- Call the database through the data-access layer
- Call Claude through the AI service
- Return typed results to the UI

Rules:
- Every server action must verify the authenticated user and object ownership.
- Every route handler must validate request size, method, authentication, and input.
- Business logic must not live directly in React components.
- Server actions must return structured, typed results rather than raw exceptions.

Next.js treats exported Server Actions as public HTTP endpoints, so authorization must be enforced inside each action rather than relying on hidden UI. [66]

### 4.3 Domain layer

The domain layer contains pure business logic.

Responsibilities:
- Calculate recipe cost and cost per serving
- Merge and normalize shopping-list ingredients
- Calculate planned grocery total and remaining budget
- Scale ingredient quantities
- Validate meal-plan constraints
- Determine budget status
- Generate plan summaries

Rules:
- Domain functions must be pure and independently testable.
- Domain functions must not call the database, Claude, or network services.
- Domain functions must accept typed inputs and return typed outputs.

Examples:

```ts
calculateRecipeCost(ingredients, priceMap)
calculateCostPerServing(totalCost, servings)
scaleIngredientQuantity(quantity, fromServings, toServings)
mergeShoppingListItems(items)
calculateBudgetStatus(plannedTotal, budget)
```

### 4.4 Data-access layer

The data-access layer contains all Supabase queries.

Responsibilities:
- Read and write recipes, plans, meals, shopping lists, logs, and pantry items
- Apply filters, pagination, and sorting
- Return typed domain objects
- Encapsulate database-specific logic

Rules:
- UI components must not call Supabase directly.
- Server actions must call data-access functions.
- Use the authenticated Supabase client for user-scoped operations.
- Use the service-role client only for trusted server-side administrative jobs.
- Every table containing user-owned data must have RLS enabled.

Supabase supports server-side rendering with Next.js and recommends separate browser and server clients; server components, server actions, and route handlers run only on the server. [59][60][65]

## 5. Directory structure

```text
mealmate-ai/
├── CLAUDE.md
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── Data.md
│   ├── Architecture.md
│   ├── Security.md
│   └── Skills.md
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── sign-in/
│   │   │   ├── sign-up/
│   │   │   └── forgot-password/
│   │   ├── (app)/
│   │   │   ├── dashboard/
│   │   │   ├── planner/
│   │   │   ├── recipes/
│   │   │   ├── shopping-list/
│   │   │   ├── budget/
│   │   │   ├── tracker/
│   │   │   ├── assistant/
│   │   │   └── settings/
│   │   ├── api/
│   │   │   ├── ai/
│   │   │   │   ├── meal-plan/
│   │   │   │   ├── recipe/
│   │   │   │   └── cooking-assistant/
│   │   │   └── webhooks/
│   │   ├── r/
│   │   │   └── [shareToken]/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/
│   │   ├── planner/
│   │   ├── recipes/
│   │   ├── shopping/
│   │   ├── budget/
│   │   ├── tracker/
│   │   └── assistant/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   └── admin.ts
│   │   ├── ai/
│   │   │   ├── claude-client.ts
│   │   │   ├── prompts/
│   │   │   ├── schemas/
│   │   │   └── usage.ts
│   │   ├── validation/
│   │   ├── utils/
│   │   └── constants.ts
│   ├── server/
│   │   ├── actions/
│   │   │   ├── recipes.ts
│   │   │   ├── meal-plans.ts
│   │   │   ├── shopping-list.ts
│   │   │   ├── meal-logs.ts
│   │   │   └── pantry.ts
│   │   ├── services/
│   │   │   ├── recipe-service.ts
│   │   │   ├── planner-service.ts
│   │   │   ├── shopping-list-service.ts
│   │   │   ├── budget-service.ts
│   │   │   ├── meal-log-service.ts
│   │   │   ├── pantry-service.ts
│   │   │   └── sharing-service.ts
│   │   └── data/
│   │       ├── recipes.ts
│   │       ├── meal-plans.ts
│   │       ├── shopping-list.ts
│   │       ├── meal-logs.ts
│   │       └── pantry.ts
│   └── types/
├── supabase/
│   ├── migrations/
│   └── seed/
├── tests/
├── e2e/
└── package.json
```

## 6. Data flow

### 6.1 Create a meal plan

```text
User submits preferences
        |
        v
Client-side validation (Zod)
        |
        v
Server Action: generateMealPlan
        |
        +--> Authenticate user
        |
        +--> Validate input and rate limit
        |
        +--> Load profile, pantry, favorites, existing recipes
        |
        +--> Build constrained AI prompt
        |
        +--> Call Claude with structured output schema
        |
        +--> Validate AI JSON with Zod
        |
        +--> Calculate costs and shopping-list preview
        |
        +--> Save draft meal plan and planned meals
        |
        v
User reviews and edits plan
```

### 6.2 Generate a shopping list

```text
User opens meal plan
        |
        v
Server Action: getShoppingList
        |
        +--> Authenticate user
        |
        +--> Load planned meals and recipes
        |
        +--> Scale ingredient quantities by servings
        |
        +--> Normalize units
        |
        +--> Merge matching ingredients
        |
        +--> Remove selected pantry items
        |
        +--> Group by grocery aisle
        |
        +--> Calculate estimated cost
        |
        v
Display shopping list
```

### 6.3 Ask the cooking assistant

```text
User asks a question
        |
        v
Route Handler: /api/ai/cooking-assistant
        |
        +--> Authenticate user
        |
        +--> Validate question and rate limit
        |
        +--> Load only relevant recipe and user context
        |
        +--> Call Claude
        |
        +--> Validate response
        |
        +--> Return answer and optional proposed changes
        |
        v
User reviews proposed change
        |
        v
User explicitly confirms
        |
        v
Server Action applies confirmed change
```

The assistant must never directly modify a recipe or meal plan. It may propose
a change, but only an explicit user confirmation triggers the write.

## 7. AI architecture

### 7.1 AI service boundaries

All Claude calls occur in server-side code:

- `src/lib/ai/claude-client.ts`
- `src/app/api/ai/*`
- `src/server/actions/*`

The browser never receives or stores the Anthropic API key.

### 7.2 AI request types

| Request type | Input | Output | Persistence |
|---|---|---|---|
| Meal-plan generation | Preferences, days, budget, pantry, exclusions | Meal plan and shopping-list draft | Draft plan |
| Recipe generation | Ingredients, diet, cuisine, time, skill | Recipe draft | Draft recipe |
| Recipe modification | Recipe, requested change | Proposed edited recipe | Requires confirmation |
| Ingredient substitution | Recipe, missing ingredient, preferences | Substitution options | Optional chat history |
| Cooking help | Recipe, question, servings | Answer and safety notes | Optional chat history |
| Pantry meal ideas | Pantry items, preferences, budget | Meal suggestions | Ephemeral |

### 7.3 Structured output

Use a strict schema for every AI response that will be saved or rendered as
structured data.

Example meal-plan response schema:

```json
{
  "plan": [
    {
      "date": "2026-12-07",
      "meal_type": "dinner",
      "title": "Lemon Garlic Chicken with Rice",
      "servings": 4,
      "estimated_cost": 12.5,
      "estimated_cost_per_serving": 3.13,
      "prep_minutes": 15,
      "cook_minutes": 30,
      "tags": ["high-protein", "weeknight"],
      "ingredients": [
        {
          "name": "chicken breast",
          "quantity": 600,
          "unit": "g",
          "preparation": "cubed",
          "optional": false,
          "aisle": "meat"
        }
      ],
      "steps": [
        "Season the chicken.",
        "Cook the rice.",
        "Combine and serve."
      ],
      "allergens": [],
      "budget_note": "Uses pantry rice"
    }
  ],
  "shopping_list": [
    {
      "name": "chicken breast",
      "quantity": 600,
      "unit": "g",
      "aisle": "meat",
      "estimated_price": 7.5
    }
  ],
  "estimated_total_cost": 38.25,
  "budget_status": "within_budget",
  "warnings": []
}
```

Claude structured outputs constrain responses to a defined schema, making the
output valid and parseable for downstream processing. [31][37]

### 7.4 Validation and fallback

For every AI response:

1. Parse the response.
2. Validate it with Zod.
3. Reject missing required fields, invalid units, invalid dates, negative quantities, and unknown enum values.
4. Retry once with a more constrained prompt if validation fails.
5. If retry fails, return a safe error and allow manual planning.
6. Never save partially valid AI output.
7. Never trust AI-generated allergen, nutrition, or food-safety information without user review.

### 7.5 Streaming

Use streaming for the cooking assistant to improve perceived responsiveness.

- Stream assistant text incrementally to the browser.
- Do not stream unvalidated structured data directly into persistent storage.
- Validate the complete response before applying any proposed change.
- Use Claude’s streaming support for incremental text, tool use, and thinking deltas. [69][70]

## 8. Authentication architecture

### 8.1 Supabase Auth

Use Supabase Auth with the `@supabase/ssr` package because the application
stores sessions in cookies and uses Next.js server rendering.

Supabase documents two client types for Next.js:
- Browser client for client-side interactions
- Server client for Server Components, Server Actions, and Route Handlers [60][65]

### 8.2 Session flow

```text
Browser
  -> Supabase Auth
  -> Session cookie
  -> Next.js middleware refreshes session where needed
  -> Server Component / Server Action reads session
  -> Supabase RLS applies user-scoped access
```

### 8.3 Protected routes

Use middleware or server-side checks to protect:

- `/dashboard`
- `/planner` (and `/planner/new`, `/planner/[planId]`)
- `/recipes` (and `/recipes/new`, `/recipes/[id]`, `/recipes/[id]/edit`): only the user's own recipes
- `/shopping-list`
- `/budget`
- `/tracker`
- `/assistant`
- `/settings`

Public routes:

- `/`
- `/r/[shareToken]` unlisted recipe links (Phase 2)
- Public recipe discovery and detail pages (Phase 2, under a path other than `/recipes`)

## 9. Database architecture

### 9.1 Core entities

```text
users_profiles
  ├── recipes
  │     ├── recipe_ingredients
  │     ├── recipe_shares     (Phase 2)
  │     ├── recipe_likes      (Phase 2)
  │     └── recipe_comments   (Phase 2)
  ├── meal_plans
  │     ├── planned_meals
  │     └── shopping_list_items
  ├── meal_logs
  └── pantry_items
```

### 9.2 Ownership model

Every personal record includes an owner reference:

- `users_profiles.id`
- `meal_plans.owner_id`
- `recipes.owner_id`
- `meal_logs.user_id`
- `pantry_items.user_id`

Row Level Security must enforce ownership at the database level. The application
must also check ownership in server code to provide clear errors and prevent
unnecessary database work.

### 9.3 Recipe visibility

| Visibility | Who can view | Searchable | Share link |
|---|---|---|---|
| Private | Owner only | No | No |
| Unlisted | Anyone with valid share token | No | Yes |
| Public | Anyone | Yes | Yes |

`recipes.visibility` is the single source of truth for who can view a recipe.
Share tokens (`recipe_shares`) are Phase 2; until then, unlisted behaves as private.

## 10. Key algorithms

### 10.1 Ingredient merging

```text
For each planned meal:
  Load recipe ingredients
  Scale quantity by planned servings / recipe servings
  Add item to candidate list

Normalize units:
  g <-> kg
  ml <-> l
  tsp <-> tbsp where appropriate

Group candidates by:
  normalized ingredient name
  unit family
  preparation only when necessary

Merge quantities for exact matches
Flag ambiguous matches for user review
Group final items by grocery aisle
```

### 10.2 Budget calculation

```text
recipe_cost = sum(ingredient quantity * ingredient unit price)
cost_per_serving = recipe_cost / recipe servings
planned_total = sum(estimated price of shopping-list items that are not pantry items)
remaining_budget = weekly_budget - planned_total          (may be negative)

budget_status (checked in this order; amounts compared in whole cents):
  no_budget          if weekly_budget is not set
  price_unavailable  if the list has items and none has a price
  on_track           if budget = 0 and planned_total = 0
  over_budget        if budget = 0 and planned_total > 0
  on_track           if planned_total <  80% of budget
  near_budget        if planned_total <= budget   (80% to 100%, both ends included)
  over_budget        if planned_total >  budget
partial = true when some (not all) items have no price; the status uses the
priced items and the UI says "Partial estimate".
```

The previous formula checked `<= budget` before `<= budget * 0.9`, so
`near_budget` could never be returned. The function is
`calculateBudgetStatus` in `src/lib/budget/budget-status.ts` (pure, unit-tested).
A budget status is a warning only; it never blocks saving or cooking a plan.

If ingredient prices are unavailable, the calculation must return
`price_unavailable`, not zero.

### 10.3 Serving scaling

```text
new_quantity = original_quantity * (new_servings / original_servings)
```

The system must:
- Reject zero or negative servings
- Round displayed shopping quantities sensibly
- Preserve exact recipe quantities internally
- Handle fractional results cleanly

## 11. Error handling

| Failure | User experience | System behavior |
|---|---|---|
| Invalid form input | Field-level validation message | Do not call database or AI |
| Unauthenticated action | Redirect to sign-in | No data exposure |
| Unauthorized action | “You do not have access” | Log authorization failure |
| AI validation failure | “We could not create a valid plan. Try again.” | Retry once, log validation failure |
| Claude rate limit | “AI requests are temporarily limited. Try again shortly.” | Respect `retry-after` when present |
| Claude outage | “AI is unavailable. You can still create a manual plan.” | Disable AI CTA temporarily |
| Database error | Generic error message | Log server-side details |
| Upload failure | Specific validation message | Reject unsafe or oversized file |
| Budget overflow | Warning, not blocking | Allow user to save plan |

Claude’s error documentation distinguishes rate-limit and spend-cap conditions;
a spend-cap-related 429 may not include `retry-after` and should not be retried automatically. [46][48]

## 12. Caching and performance

### 12.1 Caching strategy

| Data | Cache approach |
|---|---|
| Public recipe pages | Short-term cache, revalidate on update |
| Recipe search results | Paginated, no long-lived cache for personalized results |
| User dashboard | No shared cache; user-specific server rendering |
| Meal plans | No shared cache; fetch on demand |
| Shopping list | Recalculate after plan changes |
| Static assets | CDN cache |
| AI responses | Do not cache personalized responses by default |

### 12.2 Performance rules

- Paginate recipe search results.
- Use database indexes on owner, date, visibility, title, and tags.
- Limit the number of recipes and ingredients sent to Claude.
- Run expensive AI generation asynchronously with progress feedback.
- Use optimistic UI only for reversible actions.
- Avoid loading all recipes into the client.
- Keep client JavaScript bundles small.

## 13. Observability

### 13.1 Product events

Track:

- `sign_up_completed`
- `onboarding_completed`
- `meal_plan_created`
- `meal_plan_generated`
- `meal_plan_saved`
- `shopping_list_generated`
- `meal_logged`
- `recipe_created`
- `recipe_shared`
- `ai_assistant_question_asked`
- `ai_change_confirmed`
- `budget_warning_shown`

### 13.2 Operational metrics

Monitor:

- AI request latency
- AI token usage
- AI validation failure rate
- AI regeneration rate
- Claude error rate
- Database query latency
- Server-action error rate
- Authentication failure rate
- Upload failure rate
- Page performance

### 13.3 Logging rules

Log:
- Request type
- User ID
- Model name
- Latency
- Token usage
- Validation outcome
- Error code

Do not log by default:
- Full allergy profiles
- Private meal plans
- Full recipe content
- Raw AI chat transcripts
- API keys
- Session tokens

## 14. Deployment architecture

### 14.1 Environments

| Environment | Purpose | Database | AI keys |
|---|---|---|---|
| Local | Development | Local Supabase or development project | Development key |
| Preview | Pull-request testing | Preview database | Development key |
| Staging | Pre-production validation | Staging database | Staging key |
| Production | Live users | Production database | Production key |

### 14.2 Deployment flow

```text
Developer push
  -> GitHub pull request
  -> Automated checks:
      typecheck
      lint
      unit tests
      E2E tests
      dependency audit
      secret scan
  -> Preview deployment
  -> Manual review
  -> Merge to main
  -> Production deployment
```

### 14.3 Database migrations

- Every schema change requires a migration.
- Migrations must be reviewed before production deployment.
- Additive changes are preferred.
- Destructive changes require a documented backup and rollback plan.
- RLS policies must be included with table creation.

## 15. Future architecture considerations

### 15.1 Background jobs
Use a queue or scheduled jobs for:
- Weekly plan reminders
- Grocery-list digest emails
- Recipe import processing
- Image processing
- AI batch generation

### 15.2 Real-time collaboration
If household sharing is added, use Supabase Realtime for:
- Shared shopping-list updates
- Meal-plan changes
- Presence indicators

### 15.3 Recipe import
Use a controlled ingestion pipeline:
- Accept only authorized sources
- Extract structured recipe data
- Attribute the source
- Require user review before publishing
- Respect robots, terms of service, and copyright

### 15.4 Grocery integrations
If grocery pricing or delivery is added:
- Use official APIs and authorized integrations
- Store only necessary location and store preferences
- Do not store payment credentials directly
- Use a payment provider for any checkout flow