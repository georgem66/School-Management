import { expect, test } from "@playwright/test";
import {
  expectDenied,
  expectPath,
  futureDateTimeInput,
  signIn,
  unique,
} from "./helpers";

test.describe("Teacher portal", () => {
  test("teacher gets a scoped workspace and is blocked from admin, finance and reporting areas", async ({
    page,
  }) => {
    await signIn(page, "teacher");
    await expect(
      page.getByRole("heading", { level: 1, name: "Your teaching desk" })
    ).toBeVisible();
    await expect(page.getByText("Students taught")).toBeVisible();
    await expect(page.getByText("Your classes", { exact: true }).first()).toBeVisible();

    const sidebar = page.locator("aside");
    await expect(sidebar.getByRole("link", { name: "My classes" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Students" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Fees" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "People" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Reports" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Settings" })).toHaveCount(0);

    // My classes only shows classes assigned to this teacher.
    await sidebar.getByRole("link", { name: "My classes" }).click();
    await expectPath(page, "/dashboard/classes");
    await expect(page.getByRole("heading", { level: 1, name: "My classes" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Algebra II/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Physics Foundations/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Pre-Algebra/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Literature & Composition/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /World History/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Creative Writing/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New class" })).toHaveCount(0);

    await page.getByRole("link", { name: /Algebra II/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Algebra II" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit class" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Manage roster" })).toHaveCount(0);
    await expect(page.getByText("Thandiwe Dlamini").first()).toBeVisible();

    // Teacher can browse the student directory but cannot manage records or see fee data.
    await page.goto("/dashboard/students");
    await expect(page.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();
    await expect(page.locator("#main").getByText("Thandiwe Dlamini").first()).toBeVisible();
    await expect(page.locator("#main").getByText("Liam Whitfield").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Add student" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Edit / })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(0);

    for (const path of ["/dashboard/fees", "/dashboard/reports", "/dashboard/settings", "/dashboard/people"]) {
      await expectDenied(page, path);
    }
  });

  test("teacher takes attendance for an own class and sees only their classes in the register", async ({
    page,
  }) => {
    await signIn(page, "teacher");
    await page.goto("/dashboard/attendance");
    await expect(page.getByRole("heading", { level: 1, name: "Attendance" })).toBeVisible();

    const classSelect = page.locator("#register-class");
    const options = await classSelect.locator("option").allTextContents();
    expect(options.join(" | ")).toContain("Algebra II");
    expect(options.join(" | ")).toContain("Physics Foundations");
    expect(options.join(" | ")).toContain("Pre-Algebra");
    expect(options.join(" | ")).not.toContain("Literature & Composition");
    expect(options.join(" | ")).not.toContain("World History");

    const algebraId = await classSelect
      .locator("option")
      .evaluateAll((els) => els.find((el) => el.textContent?.includes("Algebra II"))?.getAttribute("value"));
    expect(algebraId).toBeTruthy();

    await classSelect.selectOption(algebraId!);
    await page.locator("#register-date").fill("2025-08-15");
    await page.getByRole("button", { name: "Load register" }).click();
    await page.waitForURL((url) => url.searchParams.get("date") === "2025-08-15");

    await expect(page.getByRole("heading", { name: "Take the register" })).toBeVisible();
    await page.getByRole("button", { name: "Mark all present" }).click();
    const thandiwe = page.getByRole("group", { name: "Attendance for Thandiwe Dlamini" });
    await thandiwe.getByRole("button", { name: "Tardy" }).click();
    await expect(thandiwe.getByRole("button", { name: "Tardy" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Save register" }).click();
    await expect(
      page.locator('[role="status"]').filter({ hasText: "Attendance saved." })
    ).toBeVisible();

    // Saved values survive a reload.
    await page.reload();
    await expect(
      page
        .getByRole("group", { name: "Attendance for Thandiwe Dlamini" })
        .getByRole("button", { name: "Tardy" })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page
        .getByRole("group", { name: "Attendance for Liam Whitfield" })
        .getByRole("button", { name: "Present" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("teacher creates, edits and deletes an assignment for an own class", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/dashboard/assignments");
    await expect(page.getByRole("heading", { level: 1, name: "Assignments" })).toBeVisible();

    const title = unique("Teacher task");
    const renamed = `${title} revised`;
    await page.getByRole("button", { name: "New assignment" }).click();
    let dialog = page.getByRole("dialog", { name: "Set an assignment" });
    await expect(dialog).toBeVisible();

    const classSelect = dialog.locator("#assignment-class");
    const optionTexts = await classSelect.locator("option").allTextContents();
    expect(optionTexts.join(" | ")).toContain("Algebra II");
    expect(optionTexts.join(" | ")).not.toContain("Literature & Composition");
    const algebraId = await classSelect
      .locator("option")
      .evaluateAll((els) => els.find((el) => el.textContent?.includes("Algebra II"))?.getAttribute("value"));
    await classSelect.selectOption(algebraId!);
    await dialog.locator("#assignment-title").fill(title);
    await dialog.locator("#assignment-description").fill("Read chapter 4 and show all working.");
    await dialog.locator("#assignment-due").fill(futureDateTimeInput(10));
    await dialog.locator("#assignment-points").fill("40");
    await dialog.getByRole("button", { name: "Post assignment" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(title, { exact: true })).toBeVisible();

    await page.getByRole("button", { name: `Edit ${title}` }).click();
    dialog = page.getByRole("dialog", { name: "Edit assignment" });
    await expect(dialog).toBeVisible();
    await dialog.locator("#assignment-title").fill(renamed);
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(renamed, { exact: true })).toBeVisible();
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: `Delete ${renamed}` }).click();
    dialog = page.getByRole("dialog", { name: `Delete “${renamed}”?` });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete assignment" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(renamed, { exact: true })).toHaveCount(0);
  });

  test("teacher announcements can target only students and parents, and authors can delete their own", async ({
    page,
  }) => {
    await signIn(page, "teacher");
    await page.goto("/dashboard/messages");
    await expect(page.getByRole("heading", { level: 1, name: "Messages" })).toBeVisible();
    await page.locator("#tab-announcements").click();

    const title = unique("Teacher notice");
    await page.getByRole("button", { name: "New announcement" }).click();
    const dialog = page.getByRole("dialog", { name: "Post an announcement" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: "Students" })).toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: "Parents" })).toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: "Teachers" })).toHaveCount(0);
    await expect(dialog.getByRole("checkbox", { name: "Administrators" })).toHaveCount(0);

    await dialog.locator("#announcement-title").fill(title);
    await dialog.locator("#announcement-body").fill("Bring your lab notebooks to Thursday's lesson.");
    await dialog.locator("#announcement-priority").selectOption("high");
    await dialog.getByRole("button", { name: "Post announcement" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await expect(page.getByText("High priority").first()).toBeVisible();

    await page.getByRole("button", { name: `Delete announcement ${title}` }).click();
    const confirm = page.getByRole("dialog", { name: `Delete “${title}”?` });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Delete announcement" }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
  });
});

test.describe("Student portal", () => {
  test("student sees only their own record, classes, work and fees and cannot open admin areas", async ({
    page,
  }) => {
    await signIn(page, "student");
    await expect(
      page.getByRole("heading", { level: 1, name: "Your school day" })
    ).toBeVisible();

    const sidebar = page.locator("aside");
    await expect(sidebar.getByRole("link", { name: "My record" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Students", exact: true })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Fees" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "People" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Reports" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Settings" })).toHaveCount(0);

    for (const path of ["/dashboard/people", "/dashboard/reports", "/dashboard/settings"]) {
      await expectDenied(page, path);
    }

    // My record lists only this student.
    await page.goto("/dashboard/students");
    await expect(page.getByRole("heading", { level: 1, name: "My record" })).toBeVisible();
    await expect(page.locator("#main").getByText("Thandiwe Dlamini").first()).toBeVisible();
    await expect(page.locator("#main").getByText("Liam Whitfield")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add student" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Edit / })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(0);

    await page.getByRole("link", { name: /View Thandiwe Dlamini/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Thandiwe Dlamini" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Classes" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Assignments" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent attendance" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fees" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit details" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Link guardian" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Remove", exact: true })).toHaveCount(0);
    await expect(page.getByText("Naledi Dlamini").first()).toBeVisible();

    // Another student's record is not reachable by URL.
    const otherStudent = await page.goto("/dashboard/students/st-02");
    expect(otherStudent?.status()).toBe(404);

    await page.goto("/dashboard/fees");
    await expect(page.getByRole("heading", { level: 1, name: "My fees" })).toBeVisible();
    await expect(page.getByText("Term 2 Tuition").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Assign fee" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Export CSV" })).toHaveCount(0);
    await expect(page.getByText("Liam Whitfield")).toHaveCount(0);

    await page.goto("/dashboard/assignments");
    await expect(page.getByRole("heading", { level: 1, name: "My assignments" })).toBeVisible();
    await expect(page.getByText("Quadratic Functions Problem Set")).toBeVisible();
    await expect(page.getByText("Newton's Laws Lab Report")).toBeVisible();
    await expect(page.getByText("Short Story Workshop Draft")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New assignment" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Edit / })).toHaveCount(0);

    await page.goto("/dashboard/attendance");
    await expect(page.getByRole("heading", { level: 1, name: "My attendance" })).toBeVisible();
    await expect(page.getByText("Attendance rate").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark all present" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Attendance history" })).toBeVisible();

    await page.goto("/dashboard/classes");
    await expect(page.getByRole("heading", { level: 1, name: "My classes" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Algebra II/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /World History/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Pre-Algebra/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New class" })).toHaveCount(0);

    await page.goto("/dashboard/messages");
    await expect(page.getByRole("heading", { level: 1, name: "Messages" })).toBeVisible();
    const inboxMessage = page
      .getByRole("region", { name: "Inbox messages" })
      .getByRole("button", { name: /Great work on your essay draft/ });
    await expect(inboxMessage).toBeVisible();
    await inboxMessage.click();
    await expect(
      page
        .getByRole("region", { name: "Message", exact: true })
        .getByText(/your opening paragraph in the comparative essay draft is excellent/i)
    ).toBeVisible();
    await page.locator("#tab-announcements").click();
    await expect(page.getByRole("heading", { name: "Welcome back — Term 2 key dates" })).toBeVisible();
    await expect(page.getByText("Staff meeting — Friday 15:00")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New announcement" })).toHaveCount(0);
  });
});

test.describe("Parent portal", () => {
  test("parent sees only linked children and cannot manage records or open admin areas", async ({
    page,
  }) => {
    await signIn(page, "parent");
    await expect(
      page.getByRole("heading", { level: 1, name: "Family overview" })
    ).toBeVisible();

    const sidebar = page.locator("aside");
    await expect(sidebar.getByRole("link", { name: "My children" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Students", exact: true })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Fees" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "People" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Reports" })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Settings" })).toHaveCount(0);

    for (const path of ["/dashboard/people", "/dashboard/reports", "/dashboard/settings"]) {
      await expectDenied(page, path);
    }

    await page.goto("/dashboard/students");
    await expect(page.getByRole("heading", { level: 1, name: "My children" })).toBeVisible();
    await expect(page.locator("#main").getByText("Thandiwe Dlamini").first()).toBeVisible();
    await expect(page.locator("#main").getByText("Liam Whitfield")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add student" })).toHaveCount(0);

    await page.getByRole("link", { name: /View Thandiwe Dlamini/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Thandiwe Dlamini" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fees" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit details" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Link guardian" })).toHaveCount(0);

    const otherStudent = await page.goto("/dashboard/students/st-02");
    expect(otherStudent?.status()).toBe(404);

    await page.goto("/dashboard/fees");
    await expect(page.getByRole("heading", { level: 1, name: "Fees" })).toBeVisible();
    await expect(page.getByText("Term 2 Tuition").first()).toBeVisible();
    await expect(page.getByText("Thandiwe Dlamini").first()).toBeVisible();
    await expect(page.getByText("Liam Whitfield")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Assign fee" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Export CSV" })).toHaveCount(0);

    await page.goto("/dashboard/assignments");
    await expect(page.getByRole("heading", { level: 1, name: "Assignments" })).toBeVisible();
    await expect(page.getByText("Quadratic Functions Problem Set")).toBeVisible();
    await expect(page.getByText("Short Story Workshop Draft")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "New assignment" })).toHaveCount(0);

    await page.goto("/dashboard/attendance");
    await expect(page.getByRole("heading", { level: 1, name: "Attendance" })).toBeVisible();
    await expect(page.getByText("Attendance rate").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark all present" })).toHaveCount(0);

    await page.goto("/dashboard/messages");
    await expect(
      page
        .getByRole("region", { name: "Inbox messages" })
        .getByRole("button", { name: /Question about Thandiwe's math progress/ })
        .first()
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Inbox messages" })
        .getByRole("button", { name: /Update to Liam's contact details/ })
    ).toHaveCount(0);
  });
});
