# Security and Privacy — MealMate AI

## Principles
- Collect the minimum personal data needed.
- Give users control over their data.
- Apply least-privilege access everywhere.
- Treat AI output as untrusted until validated.
- Never expose privileged credentials to the browser.

## Authentication
- Use Supabase Auth.
- Support email/password and OAuth providers.
- Require email verification before accessing personal data.
- Enforce strong password requirements for email accounts.
- Invalidate sessions on password change.
- Add rate limiting and lockout protection for repeated failed logins.

## Authorization
- Enable Row Level Security on every table containing user-owned data.
- Policies must restrict select, insert, update, and delete operations to the owning user unless sharing rules explicitly allow otherwise.
- Public recipes must expose only intended fields.
- Unlisted recipes must require a non-guessable share token.
- Comments, likes, and shares must validate both recipe visibility and user permissions.

Supabase recommends enabling RLS and granting only the privileges each role needs; without RLS policies, clients holding a project’s publishable key may be able to read or write every row. [16][21][30]

## API and secrets
- Store `ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and other secrets only in server-side environment variables.
- Never place secrets in client components, public repositories, logs, or browser storage.
- Rotate exposed keys immediately.
- Use separate keys for development, staging, and production.
- Restrict service-role access to trusted server-side code only.

## Input validation
- Validate all inputs with Zod on the server, even if the client validates them.
- Enforce maximum lengths for titles, descriptions, comments, ingredient names, and AI prompts.
- Restrict uploads to allowed image types and a reasonable maximum size.
- Generate a new filename and store uploads in a user-scoped path.
- Do not trust client-supplied user IDs, prices, nutrition values, or ownership fields.

## AI safety
- Use structured outputs with a strict schema for meal plans, recipes, and assistant responses. [19][20][26]
- Validate every AI response before saving or rendering it.
- Limit AI-generated recipe length and ingredient count.
- Prevent prompt injection from user recipe text from changing authorization rules or executing actions.
- Treat recipe text, comments, and imported content as untrusted data.
- Require explicit user confirmation before AI modifies a saved recipe or meal plan.
- Label AI-generated recipes and AI-assisted responses clearly.
- Do not make medical, allergy, or food-safety guarantees.
- Include prominent food-safety guidance for meat, seafood, eggs, and perishable foods.

## Privacy
- Clearly explain what data is collected: profile preferences, meal plans, recipes, logs, pantry items, and AI interactions.
- Let users view, export, correct, and delete their data.
- Separate sensitive health or allergy information from public profile data.
- Do not publish allergies, health conditions, or private meal history.
- Do not use private user recipes or meal logs to train models without explicit opt-in consent.
- Minimize data sent to Claude: send only the fields needed for the request.
- Provide a privacy policy, terms of service, and cookie/analytics consent where required.

## Abuse prevention
- Rate-limit:
  - Authentication attempts
  - Recipe creation
  - AI plan generation
  - AI chat requests
  - File uploads
  - Comment creation
- Add CAPTCHA or equivalent protection only where necessary to avoid harming legitimate users.
- Moderate public comments and reported recipes.
- Block spam, malicious links, and impersonation.
- Maintain an audit log for privileged administrative actions.

## File uploads
- Accept only common image formats, such as JPEG, PNG, WebP, and AVIF.
- Validate MIME type, file extension, and actual file signature where feasible.
- Set a maximum upload size, such as 5 MB.
- Serve images through a CDN with appropriate caching headers.
- Strip or avoid executable content; never allow users to upload HTML or SVG that can execute scripts in the app domain.

## Testing and monitoring
- Write RLS tests for:
  - Owner access
  - Another user’s denied access
  - Public read access
  - Unlisted token access
  - Update and delete restrictions
- Test AI endpoints for malformed output, oversized input, rate limits, and unauthorized access.
- Monitor failed logins, unusual AI usage, upload failures, and permission-denied events.
- Alert on sudden spikes in AI cost, failed validations, or unauthorized access attempts.
- Conduct dependency and secret scanning in CI.