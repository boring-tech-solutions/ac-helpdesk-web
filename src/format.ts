const MIN = 60_000, HOUR = 60 * MIN;

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const daysAgo = (iso: string, now: Date) => Math.round((dayStart(now) - dayStart(new Date(iso))) / (24 * HOUR));
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "12 min ago", "3 h ago", "Yesterday", "Dec 4": for brand-new tickets. */
export function ago(iso: string, now = new Date()): string {
  const ms = now.getTime() - Date.parse(iso);
  if (ms < MIN) return "Just now";
  if (ms < HOUR) return `${Math.floor(ms / MIN)} min ago`;
  if (daysAgo(iso, now) === 0) return `${Math.floor(ms / HOUR)} h ago`;
  if (daysAgo(iso, now) === 1) return "Yesterday";
  return shortDate(iso);
}

/** "Today", "Yesterday", "Dec 4": for when a ticket last changed. */
export function day(iso: string, now = new Date()): string {
  const n = daysAgo(iso, now);
  return n === 0 ? "Today" : n === 1 ? "Yesterday" : shortDate(iso);
}

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function downloadCsv(rows: Record<string, string>[], filename: string) {
  const cols = Object.keys(rows[0] ?? {});
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c] ?? "")).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
