import { expect, type APIRequestContext, type Page } from "@playwright/test";

/*
 * E2E helpers for the LOCAL Supabase stack only.
 * Emails are read from the local test inbox (Mailpit), never a real mailbox.
 * Accounts use the reserved .test domain and a throwaway password.
 */

export const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
export const TEST_PASSWORD = "e2e-Passw0rd";

export function uniqueEmail(prefix: string) {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}@example.test`;
}

type MailpitSearch = { messages: { ID: string; Subject: string }[] };
type MailpitMessage = { HTML: string; Text: string };

/** Waits for an email to `to` whose subject contains `subject`, and returns its link. */
export async function getEmailLink(
  request: APIRequestContext,
  to: string,
  subject: string,
  baseURL: string,
): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const search = await request.get(`${MAILPIT_URL}/api/v1/search`, {
          params: { query: `to:"${to}" subject:"${subject}"` },
        });
        const { messages } = (await search.json()) as MailpitSearch;
        const message = messages[0];
        if (!message) return false;
        const detail = await request.get(`${MAILPIT_URL}/api/v1/message/${message.ID}`);
        const { HTML } = (await detail.json()) as MailpitMessage;
        const href = HTML.match(/href="([^"]*\/auth\/confirm\?[^"]*)"/)?.[1];
        if (!href) return false;
        link = href.replaceAll("&amp;", "&");
        return true;
      },
      { message: `email "${subject}" to ${to}`, timeout: 20_000 },
    )
    .toBe(true);

  // The template uses the Site URL; point it at whatever host the tests run on.
  const url = new URL(link!);
  return new URL(`${url.pathname}${url.search}`, baseURL).toString();
}

/** Signs up through the UI and confirms the email via the test inbox. Ends on onboarding. */
export async function signUpAndVerify(page: Page, baseURL: string, prefix = "e2e") {
  const email = uniqueEmail(prefix);
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByLabel("Confirm password").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email$/);

  const link = await getEmailLink(page.request, email, "Confirm your MealMate AI account", baseURL);
  await page.goto(link);
  await expect(page).toHaveURL(/\/onboarding\/household$/);
  return { email, password: TEST_PASSWORD };
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** Answers only the required onboarding questions, skipping the optional ones. */
export async function completeRequiredOnboarding(page: Page) {
  // Wait for each step's URL so a click never lands on the previous page.
  const skipTo = async (next: string) => {
    await page.getByRole("link", { name: "Skip this question" }).click();
    await expect(page).toHaveURL(new RegExp(`/onboarding/${next}$`));
  };
  await page.goto("/onboarding/household");
  await page.getByLabel("2 people").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/meals$/);
  await page.getByLabel("Dinner").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/diet$/);
  await skipTo("allergies");
  await skipTo("skill");
  await page.getByLabel(/^Beginner/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/budget$/);
  await skipTo("cuisines");
  await skipTo("done");
  await page.getByRole("button", { name: "Go to my dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}
