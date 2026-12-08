import { test, expect } from "./fixtures";

// Sample data: 6 New, 3 To do, 5 Reviewed, 2 Gone to Best Buy (16 open).

test("Overview shows the KPIs and both lists", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tickets", exact: true })).toBeVisible();
  await expect(page.locator(".kpi", { hasText: "New this week" }).locator(".kpi-value")).toHaveText("6");
  await expect(page.locator(".kpi", { hasText: "In progress" }).locator(".kpi-value")).toHaveText("10");
  await expect(page.locator(".kpi", { hasText: "Sent to Best Buy" }).locator(".kpi-value")).toHaveText("2");
  await expect(page.locator(".kpi", { hasText: "Avg. time to review" }).locator(".kpi-value")).toHaveText(/^\d+\.\d days$/);
  await expect(page.locator(".new-list li")).toHaveCount(6);
  await expect(page.locator(".tickets tbody tr")).toHaveCount(10);
});

test("Overview filter tabs narrow the in-progress table", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "To do · 3" }).click();
  await expect(page.locator(".tickets tbody tr")).toHaveCount(3);
  await page.getByRole("tab", { name: "Reviewed · 5" }).click();
  await expect(page.locator(".tickets tbody tr")).toHaveCount(5);
  await page.getByRole("tab", { name: "Gone to Best Buy · 2" }).click();
  await expect(page.locator(".tickets tbody tr")).toHaveCount(2);
});

test("Board shows one column per open status with the right counts", async ({ page }) => {
  await page.goto("/board");
  const expected = { New: 6, "To do": 3, Reviewed: 5, "Gone to Best Buy": 2 };
  await expect(page.locator(".column")).toHaveCount(4);
  for (const [status, count] of Object.entries(expected)) {
    await expect(page.locator(`[data-status="${status}"] .ticket-card`)).toHaveCount(count);
  }
});

test("Table shows the status breakdown and switches tabs", async ({ page }) => {
  await page.goto("/table");
  await expect(page.locator(".donut-center b")).toHaveText("16");
  await expect(page.locator(".rail-stats .card", { hasText: "Sent to partners" }).locator("b")).toHaveText("20%");
  await expect(page.locator(".tickets tbody tr")).toHaveCount(6);
  await page.getByRole("tab", { name: /Tickets in progress/ }).click();
  await expect(page.locator(".tickets tbody tr")).toHaveCount(10);
});

test("the layout switcher moves between all three layouts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Board" }).click();
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.locator(".board")).toBeVisible();
  await page.getByRole("button", { name: "Table" }).click();
  await expect(page).toHaveURL(/\/table$/);
  await expect(page.locator(".rail")).toBeVisible();
  await page.getByRole("button", { name: "Overview" }).click();
  await expect(page.locator(".kpis")).toBeVisible();
});

test("Gone to AI no longer appears anywhere", async ({ page }) => {
  for (const path of ["/", "/board", "/table"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Gone to AI");
  }
});

test("the logo is shown", async ({ page }) => {
  await page.goto("/");
  const logo = page.getByRole("img", { name: "Africa Centre" });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});
