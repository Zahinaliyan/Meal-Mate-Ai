# Skills

This document defines reusable capabilities Claude should apply when working on MealMate AI.

## Skill: Build a feature end to end
When asked to implement a feature:
1. Read the relevant section of `docs/PRD.md`, `docs/Data.md`, and `docs/Architecture.md`.
2. Identify affected database tables, API routes, UI pages, and tests.
3. Create or update the database migration first.
4. Implement server-side validation and authorization.
5. Build the UI with loading, empty, error, and success states.
6. Add unit tests for business logic.
7. Add a Playwright test for the primary user flow.
8. Run typecheck, lint, unit tests, and E2E tests.
9. Summarize changed files, database changes, and remaining risks.

## Skill: Create a database migration
- Use additive migrations where possible.
- Include `created_at` and `updated_at` timestamps.
- Use UUID primary keys.
- Use foreign keys with explicit delete behavior.
- Enable RLS on every table containing user data.
- Add indexes for foreign keys and common query filters.
- Never store plaintext secrets, full payment-card data, or unnecessary personal data.
- Include rollback guidance in the migration header when a destructive change is unavoidable.

## Skill: Build an AI feature
- Define the input schema with Zod.
- Define the output schema with Zod.
- Call Claude from a server route or server action only.
- Use structured outputs or a strict tool schema so output has a guaranteed shape.
- Sanitize and validate all AI output before saving or displaying it.
- Set sensible limits: maximum meals per request, maximum recipe length, token budget, and timeout.
- Provide a retry with a narrower prompt if validation fails.
- Never let AI output directly execute code, modify database rows, or bypass authorization.
- Show users when content is AI-generated.
- Log model name, request type, latency, token usage, and validation outcome without logging sensitive user content.

## Skill: Build a budget calculation
- Calculate recipe cost from ingredient quantities and user-entered or reference prices.
- Calculate cost per serving as `total recipe cost / servings`.
- Calculate planned grocery total by merging ingredients across planned meals.
- Do not double-count the same ingredient when quantities and units match.
- Normalize units before merging: grams, kilograms, milliliters, liters, pieces, tablespoons, teaspoons.
- Show both estimated total and remaining budget.
- Warn when planned cost exceeds budget, but never prevent the user from saving a plan.

## Skill: Build a shopping list
- Merge duplicate ingredients across recipes.
- Preserve distinct forms when appropriate: “chicken breast” versus “ground chicken.”
- Round quantities sensibly for shopping, while retaining exact recipe quantities.
- Group by aisle: produce, meat, dairy, pantry, frozen, bakery, household, other.
- Allow users to check off, edit, delete, and add items.
- Keep the list linked to its meal plan version.

## Skill: Review security
Before completing authentication, database, file-upload, sharing, or AI work:
- Confirm RLS is enabled and policies use the authenticated user ID.
- Confirm private data cannot be read or modified by another user.
- Confirm public sharing exposes only intended fields.
- Confirm uploads validate MIME type, extension, and file size.
- Confirm no service-role key reaches client code.
- Confirm rate limits protect AI endpoints and authentication endpoints.
- Confirm error messages do not leak stack traces, SQL, or internal IDs.

## Skill: Test a user flow
For each feature, test:
- Happy path
- Unauthenticated access
- Another user attempting to access private data
- Invalid input
- Empty state
- AI failure or invalid AI response
- Budget overflow
- Mobile viewport
- Keyboard navigation