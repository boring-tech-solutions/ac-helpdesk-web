import { test, expect, boardCard, column, dragTo, savedTicket } from "./fixtures";

test("dragging a card to another column changes its status and survives a reload", async ({ page }) => {
  await page.goto("/board");
  await dragTo(page, boardCard(page, "Kwame Mensah"), column(page, "Reviewed"));

  await expect(page.getByRole("status")).toContainText("AC-1061 moved to Reviewed");
  await expect(page.locator(".panel")).toHaveCount(0);
  await expect(column(page, "Reviewed").locator(".ticket-card", { hasText: "Kwame Mensah" })).toBeVisible();
  await expect.poll(() => savedTicket("AC-1061")?.status).toBe("Reviewed");

  await page.reload();
  await expect(column(page, "Reviewed").locator(".ticket-card", { hasText: "Kwame Mensah" })).toBeVisible();
  await expect(column(page, "New").locator(".ticket-card", { hasText: "Kwame Mensah" })).toHaveCount(0);
});

test("the drop column is highlighted while dragging", async ({ page }) => {
  await page.goto("/board");
  const from = (await boardCard(page, "Kwame Mensah").boundingBox())!;
  const to = (await column(page, "To do").boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + 60, { steps: 12 });
  await expect(column(page, "To do")).toHaveClass(/column--over/);
  await expect(page.locator(".drop-slot")).toHaveText("Move to To do");
  await page.mouse.up();
  await expect(column(page, "To do")).not.toHaveClass(/column--over/);
});

test("Escape cancels a drag", async ({ page }) => {
  await page.goto("/board");
  const from = (await boardCard(page, "Fatima Abdi").boundingBox())!;
  const to = (await column(page, "To do").boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + 60, { steps: 12 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(column(page, "New").locator(".ticket-card", { hasText: "Fatima Abdi" })).toBeVisible();
  expect(savedTicket("AC-1060")?.status).toBe("New");
});

test("dropping a card back on its own column changes nothing", async ({ page }) => {
  await page.goto("/board");
  await dragTo(page, boardCard(page, "Fatima Abdi"), column(page, "New"));
  await expect(column(page, "New").locator(".ticket-card", { hasText: "Fatima Abdi" })).toBeVisible();
  expect(savedTicket("AC-1060")?.statusHistory).toHaveLength(1);
});

test("a plain click on a card opens the ticket panel", async ({ page }) => {
  await page.goto("/board");
  await boardCard(page, "Fatima Abdi").click();
  await expect(page.locator(".panel h2")).toHaveText("Fatima Abdi");
});
