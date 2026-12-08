import { IN_PROGRESS_STATUSES, OPEN_STATUSES, PARTNER_STATUSES, PRIORITY_RANK, type SortBy, type Status, type Ticket } from "./types";

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;

export const isOpen = (t: Ticket) => t.status !== "Closed";
export const isInProgress = (t: Ticket) => (IN_PROGRESS_STATUSES as Status[]).includes(t.status);

/** Tickets received in each of the last 12 weeks, oldest first; the last bucket is the last 7 days. */
export function receivedPerWeek(tickets: Ticket[], now = Date.now()): number[] {
  const weeks = Array(12).fill(0);
  for (const t of tickets) {
    const age = now - Date.parse(t.createdAt);
    const i = 11 - Math.floor(age / WEEK);
    if (i >= 0 && i < 12) weeks[i]++;
  }
  return weeks;
}

export function countByStatus(tickets: Ticket[], statuses: Status[] = OPEN_STATUSES) {
  return statuses.map((status) => ({ status, count: tickets.filter((t) => t.status === status).length }));
}

/** Tickets still New that arrived in the last 7 days. */
export const newThisWeek = (tickets: Ticket[], now = Date.now()) =>
  tickets.filter((t) => t.status === "New" && now - Date.parse(t.createdAt) < WEEK).length;

/** Average days from creation to first reaching "Reviewed", over the last 12 weeks. */
export function avgDaysToReview(tickets: Ticket[], now = Date.now()): number | null {
  const days: number[] = [];
  for (const t of tickets) {
    const reviewed = t.statusHistory.find((h) => h.status === "Reviewed");
    if (!reviewed || now - Date.parse(reviewed.at) > 12 * WEEK) continue;
    days.push((Date.parse(reviewed.at) - Date.parse(t.createdAt)) / DAY);
  }
  return days.length ? days.reduce((a, b) => a + b, 0) / days.length : null;
}

/** Share of in-progress tickets that are with a partner (Gone to Best Buy). */
export function sentToPartnersShare(tickets: Ticket[]): number | null {
  const inProgress = tickets.filter(isInProgress);
  if (!inProgress.length) return null;
  return inProgress.filter((t) => PARTNER_STATUSES.includes(t.status)).length / inProgress.length;
}

export const newestFirst = (a: Ticket, b: Ticket) => b.updatedAt.localeCompare(a.updatedAt);
export const newestCreatedFirst = (a: Ticket, b: Ticket) => b.createdAt.localeCompare(a.createdAt);

/**
 * Sorts a list for display. "priority" puts Urgent first and breaks ties by the
 * list's own newest-first order (by creation for New tickets, by update otherwise).
 */
export function sortTickets(tickets: Ticket[], by: SortBy, newest = newestFirst): Ticket[] {
  return [...tickets].sort((a, b) =>
    by === "priority" ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || newest(a, b) : newest(a, b));
}
