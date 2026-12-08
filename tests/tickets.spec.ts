import { test, expect, isPriorityOrder, savedTicket, savedTickets } from "./fixtures";

test("changing status and priority in the panel is saved", async ({ page }) => {
  await page.goto("/");
  await page.locator(".tickets tbody tr", { hasText: "Samuel Tesfaye" }).click();
  const panel = page.locator(".panel");
  await expect(panel.locator("h2")).toHaveText("Samuel Tesfaye");

  await panel.getByLabel("Status").selectOption("Reviewed");
  await panel.getByLabel("Priority").selectOption("Urgent");
  await expect(panel.locator(".history li").first()).toContainText("Reviewed");
  await expect.poll(() => savedTicket("AC-1056")).toMatchObject({ status: "Reviewed", priority: "Urgent" });

  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await page.reload();
  const row = page.locator(".tickets tbody tr", { hasText: "Samuel Tesfaye" });
  await expect(row.locator(".pill")).toHaveText("Reviewed");
  await expect(row.locator(".prio")).toHaveText("Urgent");
});

test("closing a ticket removes it from the lists", async ({ page }) => {
  await page.goto("/");
  await page.locator(".tickets tbody tr", { hasText: "Zainab Sesay" }).click();
  await page.locator(".panel").getByLabel("Status").selectOption("Closed");
  await page.keyboard.press("Escape");
  await expect(page.locator(".tickets tbody tr", { hasText: "Zainab Sesay" })).toHaveCount(0);
  await expect(page.locator(".kpi", { hasText: "In progress" }).locator(".kpi-value")).toHaveText("9");
});

test("+ New ticket creates a New ticket with the chosen priority", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "+ New ticket" }).click();
  const dialog = page.getByRole("dialog", { name: "New ticket" });
  await dialog.getByLabel("Name").fill("Walk-in Visitor");
  await dialog.getByLabel("Email").fill("walkin@example.com");
  await dialog.getByLabel("Type").selectOption("Tech support");
  await dialog.getByLabel("Priority").selectOption("High");
  await dialog.getByLabel("Description").fill("Phone won't connect to Wi-Fi");
  await dialog.getByRole("button", { name: "Create ticket" }).click();

  await expect(page.getByRole("status")).toHaveText("Created AC-1063");
  await expect(page.locator(".new-list li").first()).toContainText("Walk-in Visitor");
  await expect.poll(() => savedTicket("AC-1063")).toMatchObject({ status: "New", priority: "High" });
});

test("sorting by priority orders every list, on every layout, and is remembered", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Priority", exact: true }).click();
  const newList = await page.locator(".new-list .prio").allInnerTexts();
  expect(newList[0]).toBe("Urgent");
  expect(isPriorityOrder(newList)).toBe(true);
  expect(isPriorityOrder(await page.locator(".tickets tbody .prio").allInnerTexts())).toBe(true);

  await page.goto("/table");
  await expect(page.getByRole("button", { name: "Priority", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(isPriorityOrder(await page.locator(".tickets tbody .prio").allInnerTexts())).toBe(true);

  await page.goto("/board");
  await expect(page.locator(".ticket-card").first()).toBeVisible();
  for (const col of await page.locator(".column").all()) {
    expect(isPriorityOrder(await col.locator(".prio").allInnerTexts())).toBe(true);
  }
});

test("sorting by newest puts the most recent ticket first", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Newest" }).click();
  await expect(page.locator(".new-list li").first()).toContainText("Amara Okafor");
});

test("Download report gives a CSV of every ticket", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".new-list li").first()).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Download report/ }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^africa-centre-tickets-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = (await import("node:fs")).readFileSync((await download.path())!, "utf8").trim().split("\n");
  expect(csv[0]).toBe("ID,Name,Email,Type,Priority,Status,Received,Updated,Description");
  expect(csv).toHaveLength(savedTickets().length + 1);
});
