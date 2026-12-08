import { STATUS_COLOR, type Priority, type SortBy, type Status } from "../types";

export function Pill({ status }: { status: Status }) {
  return (
    <span className="pill" style={{ ["--c" as string]: STATUS_COLOR[status] }}>
      <span className="pill-dot" />
      {status}
    </span>
  );
}

export function Swatch({ status }: { status: Status }) {
  return <span className="swatch" style={{ background: STATUS_COLOR[status] }} />;
}

/** Normal is the default, so it stays quiet; the others stand out. */
export function PriorityTag({ priority }: { priority: Priority }) {
  return <span className={`prio prio--${priority.toLowerCase()}`}>{priority}</span>;
}

export function SortSwitch({ value, onChange }: { value: SortBy; onChange: (v: SortBy) => void }) {
  return (
    <div className="seg seg--sort" role="group" aria-label="Sort tickets">
      <span className="seg-label">Sort</span>
      {(["newest", "priority"] as const).map((v) => (
        <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>
          {v === "newest" ? "Newest" : "Priority"}
        </button>
      ))}
    </div>
  );
}
