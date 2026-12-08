import { test, expect, boardCard, column, dragTo, savedTicket } from "./fixtures";

test("Send form link copies the form's address and shows it", async ({ page, browserName, context }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Send form link" }).click();
  const toast = page.getByRole("status");
  await expect(toast).toContainText("Form link copied");
  await expect(toast.getByRole("link")).toHaveAttribute("href", /\/submit$/);
  // Only Chromium lets a test read the clipboard back.
  if (browserName === "chromium") {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/submit$/);
  }
});

test("the request form creates a New ticket at Normal priority", async ({ page }) => {
  await page.goto("/submit");
  await expect(page.getByLabel("Priority")).toHaveCount(0);
  await page.getByLabel("Your name").fill("Form Visitor");
  await page.getByLabel("Email").fill("visitor@example.com");
  await page.getByLabel("What do you need?").selectOption("Program enquiry");
  await page.getByLabel("Details").fill("When is the next coding workshop?");
  await page.getByRole("button", { name: "Send request" }).click();

  await expect(page.getByRole("heading", { name: "Thank you, we've got it" })).toBeVisible();
  await expect(page.locator(".public-done .mono")).toHaveText("AC-1063");
  expect(savedTicket("AC-1063")).toMatchObject({ name: "Form Visitor", status: "New", priority: "Normal" });

  await page.goto("/");
  await expect(page.locator(".new-list li").first()).toContainText("Form Visitor");
});

test("the request form needs a name and a valid email", async ({ page }) => {
  await page.goto("/submit");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("heading", { name: "How can we help?" })).toBeVisible();
  expect(savedTicket("AC-1063")).toBeUndefined();
});

test("a dashboard opened earlier doesn't erase a form submission when it changes a status", async ({ page, context }) => {
  await page.goto("/board");
  await expect(boardCard(page, "Yusuf Bello")).toBeVisible();

  const form = await context.newPage();
  await form.goto("/submit");
  await form.getByLabel("Your name").fill("Late Arrival");
  await form.getByLabel("Email").fill("late@example.com");
  await form.getByRole("button", { name: "Send request" }).click();
  await expect(form.locator(".public-done")).toBeVisible();

  await dragTo(page, boardCard(page, "Yusuf Bello"), column(page, "To do"));
  await expect.poll(() => savedTicket("AC-1058")?.status).toBe("To do");
  expect(savedTicket("AC-1063")?.name).toBe("Late Arrival");
});
