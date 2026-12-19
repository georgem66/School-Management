import { expect, test } from "@playwright/test";

test("landing page renders and local links resolve", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/EduManage/);
  await expect(
    page.getByRole("heading", { level: 1, name: /The operating system for modern schools/i })
  ).toBeVisible();
  await expect(page.getByText("Sample preview").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Start your school" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore the live demo" })).toBeVisible();

  for (const id of ["modules", "portals", "open-source", "faq"]) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }

  // Footer / header links to auth and legal pages should be real, working routes.
  await page.getByRole("link", { name: "Privacy", exact: true }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy notice" })).toBeVisible();

  await page.goto("/terms");
  await expect(page.getByRole("heading", { level: 1, name: "Terms of use" })).toBeVisible();

  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Sign in to EduManage" })).toBeVisible();

  await page.goto("/signup");
  await expect(page.getByRole("heading", { level: 1, name: "Bring your school online" })).toBeVisible();

  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { level: 1, name: "Reset your password" })).toBeVisible();

  await page.goto("/reset-password");
  await expect(page.getByRole("heading", { level: 1, name: "Choose a new password" })).toBeVisible();
});

test("unauthenticated dashboard visits redirect to login with a safe return path", async ({ page }) => {
  await page.goto("/dashboard/students?q=x");
  await expect(page).toHaveURL(
    (url) => url.pathname === "/login" && url.searchParams.get("redirectTo") === "/dashboard/students?q=x"
  );
  // Demo quick-fill returns the visitor to the page they originally asked for.
  await page.getByTestId("demo-account-admin").click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/dashboard/students" && url.search === "?q=x");
  await expect(page.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1, name: "School overview" })).toBeVisible();
});

test("login rejects bad credentials and demo accounts sign in and out", async ({ page, context }) => {
  await page.goto("/login");
  await page.locator("#email").fill("admin@demo.com");
  await page.locator("#password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "don't match" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByTestId("demo-account-admin").click();
  await expect(page.locator("#email")).toHaveValue("admin@demo.com");
  await expect(page.locator("#password")).toHaveValue("demo1234");
  // Password can be revealed with the toggle.
  await page.getByRole("button", { name: /show password/i }).click();
  await expect(page.locator("#password")).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: /hide password/i }).click();
  await expect(page.locator("#password")).toHaveAttribute("type", "password");

  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/dashboard");
  await expect(page.getByRole("heading", { level: 1, name: "School overview" })).toBeVisible();

  const cookies = await context.cookies();
  const sessionCookie = cookies.find((cookie) => cookie.name === "edumanage_demo_session");
  expect(sessionCookie).toBeTruthy();
  expect(sessionCookie?.httpOnly).toBe(true);
  expect(sessionCookie?.sameSite).toBe("Lax");

  // Signed-in visitors are sent away from auth pages.
  await page.goto("/login");
  await page.waitForURL((url) => url.pathname === "/dashboard");

  await page.locator('header button[aria-haspopup="menu"]').click();
  await expect(page.getByRole("menuitem", { name: "Account & security" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL((url) => url.pathname === "/login");

  // Session cookie is cleared and the dashboard is protected again.
  await page.goto("/dashboard");
  await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("redirectTo") === "/dashboard");
});

test("invalid confirmation links and the demo password reset flow show clear guidance", async ({ page }) => {
  await page.goto("/login?error=link");
  await expect(page.getByText(/invalid or has expired/i)).toBeVisible();

  await page.goto("/forgot-password");
  await expect(page.getByText(/Demo Mode does not send email/i).first()).toBeVisible();
  await page.locator("#forgotEmail").fill("admin@demo.com");
  await page.getByRole("button", { name: "Send reset instructions" }).click();
  await expect(
    page
      .locator('[role="status"]')
      .filter({ hasText: /change your password from Account/i })
  ).toBeVisible();

  await page.goto("/reset-password");
  await expect(page.getByText(/Password reset links are only issued/i)).toBeVisible();
  await page.getByRole("link", { name: "Go to sign in" }).click();
  await page.waitForURL((url) => url.pathname === "/login");
});
