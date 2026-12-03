# MealMate AI — Project Instructions

MealMate AI is a web app for meal planning, grocery budgeting, meal tracking,
recipes, recipe sharing, and AI-assisted cooking.

## Product goal
Help a user plan, shop for, cook, and track meals within a weekly grocery budget.

## Stack
- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase: Postgres, Auth, Storage
- Anthropic Claude API for meal planning and cooking assistance
- Vercel for deployment
- Playwright for end-to-end tests

## Commands
- Install: `npm install`
- Dev server: `npm run dev`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit tests: `npm run test`
- One test file: `npm run test -- path/to/file.test.ts`
- E2E tests: `npm run test:e2e`
- Database migrations: `supabase migration new <name>`, then edit SQL in `supabase/migrations`

## Repository layout
- `src/app` — routes and pages
- `src/components` — reusable UI components
- `src/lib` — clients, helpers, validation, Claude integration
- `src/lib/ai` — Claude prompts, schemas, and API wrappers
- `src/server` — server actions and database queries
- `supabase/migrations` — SQL migrations
- `tests` — unit and integration tests
- `e2e` — Playwright tests
- `docs` — PRD, data model, architecture, security

## Non-negotiable rules
1. Never commit secrets, API keys, service-role keys, or `.env` files.
2. Use server-side API routes or server actions for Claude API calls.
3. Never expose the Anthropic API key or Supabase service-role key to the browser.
4. Validate every user input with Zod before database writes or AI calls.
5. Use Supabase Row Level Security for every user-owned table.
6. Require authentication for personal data: plans, logs, pantry, budgets, private recipes.
7. AI must return structured JSON matching a Zod schema; reject and retry invalid output.
8. Never present nutrition, allergen, or medical information as medical advice.
9. Clearly label AI-generated recipes as “AI-generated” and make them editable.
10. Do not scrape copyrighted recipe websites. Support user-created recipes and properly authorized imports only.
11. Keep `CLAUDE.md` under 200 lines; put detailed specifications in `docs/`.
12. Before declaring work complete, run typecheck, lint, unit tests, and relevant E2E tests.

## Coding conventions
- TypeScript strict mode.
- Functional React components; no class components.
- Use server components by default; use client components only for interactivity.
- Use descriptive names: `createMealPlan`, `mergeShoppingList`, `calculateBudget`.
- Prefer small, testable functions.
- Use optimistic UI only where failure can be recovered safely.
- Accessibility: keyboard navigation, visible focus, semantic HTML, alt text for images.

## Definition of done
- Feature works on mobile and desktop.
- Types pass.
- Lint passes.
- Unit tests pass.
- Relevant E2E flow passes.
- Database changes include a migration and RLS policies.
- No secrets in code or logs.
- UI states handled: loading, empty, error, permission denied.
- UI must follow docs/Design.md: use only its color, type, spacing and component tokens, and meet its accessibility rules.