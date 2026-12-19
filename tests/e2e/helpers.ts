import { expect, type Locator, type Page } from "@playwright/test";
import {
  DEMO_ACCOUNTS,
  DEMO_PASSWORD,
  type Role,
} from "../../src/lib/backend/types";

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

export const ACCOUNTS = Object.fromEntries(
  DEMO_ACCOUNTS.map((account) => [account.role, account])
) as Record<Role, DemoAccount>;

export { DEMO_PASSWORD };

/** A short, unique-enough suffix so tests can run repeatedly against the same store. */
export function unique(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${stamp}${rand}`;
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}@example.test`;
}

/** Returns `YYYY-MM-DDTHH:mm` for a local datetime input, `days` from now. */
export function futureDateTimeInput(days = 7): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Returns `YYYY-MM-DD`, `days` from today. */
export function isoDate(days = 0): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export async function signIn(
  page: Page,
  role: Role,
  options: { redirectTo?: string } = {}
): Promise<void> {
  const query = options.redirectTo
    ? `?redirectTo=${encodeURIComponent(options.redirectTo)}`
    : "";
  await page.goto(`/login${query}`);
  await page.getByTestId(`demo-account-${role}`).click();
  await expect(page.locator("#email")).toHaveValue(ACCOUNTS[role].email);
  await expect(page.locator("#password")).toHaveValue(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const expected = options.redirectTo ?? "/dashboard";
  await page.waitForURL((url) => url.pathname + url.search === expected);
}

export async function signInWithCredentials(
  page: Page,
  email: string,
  password: string,
  options: { redirectTo?: string; demoShortcut?: Role } = {}
): Promise<void> {
  const query = options.redirectTo
    ? `?redirectTo=${encodeURIComponent(options.redirectTo)}`
    : "";
  await page.goto(`/login${query}`);
  if (options.demoShortcut) {
    await page.getByTestId(`demo-account-${options.demoShortcut}`).click();
  }
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export async function signOut(page: Page): Promise<void> {
  await page.locator('header button[aria-haspopup="menu"]').click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL((url) => url.pathname === "/login");
}

/** Checks the pathname, or pathname + search when `search` is supplied. */
export async function expectPath(
  page: Page,
  pathname: string,
  search = ""
): Promise<void> {
  await page.waitForURL((url) => url.pathname === pathname && url.search === search);
}

export async function expectDenied(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expectPath(page, "/dashboard", "?denied=1");
  await expect(
    page.getByText("That page isn't available for your role")
  ).toBeVisible();
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow, "page should not scroll horizontally").toBeLessThanOrEqual(1);
}

export async function openDialog(
  page: Page,
  trigger: Locator | ReturnType<Page["getByRole"]>,
  title: string
): Promise<Locator> {
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: title });
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function expectSuccess(page: Page, message?: string): Promise<void> {
  const status = page.locator('[role="status"]').filter({ hasText: message ?? "" }).first();
  await expect(status).toBeVisible();
}
