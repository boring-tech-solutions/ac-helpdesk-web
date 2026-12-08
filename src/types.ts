export const TYPES = ["Device request", "Tech support", "Program enquiry"] as const;
export type TicketType = (typeof TYPES)[number];

/** Board order. "Closed" tickets leave every board and list but still count in the charts. */
export const STATUSES = ["New", "To do", "Reviewed", "Gone to AI", "Gone to Best Buy", "Closed"] as const;
export type Status = (typeof STATUSES)[number];
export const OPEN_STATUSES = STATUSES.filter((s) => s !== "Closed");
export const IN_PROGRESS_STATUSES = OPEN_STATUSES.filter((s) => s !== "New");
export const PARTNER_STATUSES: Status[] = ["Gone to AI", "Gone to Best Buy"];

export const STATUS_COLOR: Record<Status, string> = {
  New: "var(--navy)",
  "To do": "var(--grey)",
  Reviewed: "var(--green)",
  "Gone to AI": "var(--purple)",
  "Gone to Best Buy": "var(--orange)",
  Closed: "var(--ink-3)",
};

export interface Ticket {
  id: string;
  name: string;
  email: string;
  type: TicketType;
  description: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  statusHistory: { status: Status; at: string }[];
}
