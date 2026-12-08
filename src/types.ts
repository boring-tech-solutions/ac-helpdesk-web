export const TYPES = ["Device request", "Tech support", "Program enquiry"] as const;
export type TicketType = (typeof TYPES)[number];

/** Board order. "Closed" tickets leave every board and list but still count in the charts. */
export const STATUSES = ["New", "To do", "Reviewed", "Gone to Best Buy", "Closed"] as const;
export type Status = (typeof STATUSES)[number];
export const OPEN_STATUSES = STATUSES.filter((s) => s !== "Closed");
export const IN_PROGRESS_STATUSES = OPEN_STATUSES.filter((s) => s !== "New");
export const PARTNER_STATUSES: Status[] = ["Gone to Best Buy"];

export const STATUS_COLOR: Record<Status, string> = {
  New: "var(--navy)",
  "To do": "var(--grey)",
  Reviewed: "var(--green)",
  "Gone to Best Buy": "var(--orange)",
  Closed: "var(--ink-3)",
};

/** Most urgent first: this is the order "Sort by priority" uses. */
export const PRIORITIES = ["Urgent", "High", "Normal", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_RANK: Record<Priority, number> = { Urgent: 0, High: 1, Normal: 2, Low: 3 };

export type SortBy = "newest" | "priority";

export interface Ticket {
  id: string;
  name: string;
  email: string;
  type: TicketType;
  description: string;
  status: Status;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
  statusHistory: { status: Status; at: string }[];
}
