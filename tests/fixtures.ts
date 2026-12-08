import { test as base, expect, type Locator, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { TEST_DATA_FILE } from "../playwright.config";

const file = path.resolve(import.meta.dirname, "..", TEST_DATA_FILE);

type Saved = { id: string; name: string; status: string; priority: string; statusHistory: { status: string }[] };

/**
 * What is actually saved to the data file right now. The file only appears once
 * a page has asked for tickets; before that, nothing has been saved.
 */
export function savedTickets(): Saved[] {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
}
export const savedTicket = (id: string) => savedTickets().find((t) => t.id === id);

/** Every test starts from a fresh copy of the sample data. */
export const test = base.extend<{ freshData: void }>({
  freshData: [async ({}, use) => {
    fs.rmSync(file, { force: true });
    await use();
  }, { auto: true }],
});
export { expect };

export const RANK: Record<string, number> = { Urgent: 0, High: 1, Normal: 2, Low: 3 };
export const isPriorityOrder = (ps: string[]) => ps.every((p, i) => i === 0 || RANK[ps[i - 1]] <= RANK[p]);

/** Drags with real pointer moves, the way a person does (and the way the board listens for). */
export async function dragTo(page: Page, card: Locator, target: Locator) {
  const from = (await card.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + 80, from.y + 40, { steps: 4 });
  await page.mouse.move(to.x + 60, to.y + 60, { steps: 12 });
  await page.mouse.up();
}

export const column = (page: Page, status: string) => page.locator(`[data-status="${status}"]`);
export const boardCard = (page: Page, name: string) => page.locator(".ticket-card", { hasText: name });
