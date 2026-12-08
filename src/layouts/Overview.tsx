import { useState } from "react";
import { IN_PROGRESS_STATUSES, type SortBy, type Status, type Ticket } from "../types";
import { avgDaysToReview, countByStatus, isInProgress, newestCreatedFirst, newThisWeek, receivedPerWeek, sortTickets } from "../stats";
import { ago } from "../format";
import { MiniBars, StackedBar } from "../components/Charts";
import { TicketTable } from "../components/TicketTable";
import { PriorityTag, SortSwitch } from "../components/Pill";

/** Layout 1a: KPI row + split lists. */
export function Overview({ tickets, onOpen, sort, onSort }: {
  tickets: Ticket[]; onOpen: (id: string) => void; sort: SortBy; onSort: (s: SortBy) => void;
}) {
  const [filter, setFilter] = useState<Status | "All">("All");
  const fresh = sortTickets(tickets.filter((t) => t.status === "New"), sort, newestCreatedFirst);
  const inProgress = sortTickets(tickets.filter(isInProgress), sort);
  const avg = avgDaysToReview(tickets);
  const shown = filter === "All" ? inProgress : inProgress.filter((t) => t.status === filter);

  return (
    <main className="page">
      <div className="page-title">
        <h1>Tickets</h1>
        <div className="title-tools">
          <SortSwitch value={sort} onChange={onSort} />
          <span className="muted">Last 12 weeks</span>
        </div>
      </div>

      <section className="kpis">
        <div className="card kpi">
          <span className="kpi-label">New this week</span>
          <span className="kpi-value">{newThisWeek(tickets)}</span>
          <MiniBars values={receivedPerWeek(tickets)} color="var(--navy-soft)" />
        </div>
        <div className="card kpi">
          <span className="kpi-label">In progress</span>
          <span className="kpi-value">{inProgress.length}</span>
          <StackedBar parts={countByStatus(tickets, IN_PROGRESS_STATUSES)} />
          <span className="kpi-foot">Split by status</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Sent to Best Buy</span>
          <span className="kpi-value">{tickets.filter((t) => t.status === "Gone to Best Buy").length}</span>
          <span className="kpi-foot">Awaiting partner response</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Avg. time to review</span>
          <span className="kpi-value">{avg === null ? "—" : `${avg.toFixed(1)} days`}</span>
          <span className="kpi-foot">From submission to Reviewed</span>
        </div>
      </section>

      <section className="split">
        <div className="card list-card">
          <div className="card-head"><h2>New tickets</h2><span className="badge">{fresh.length}</span></div>
          <ul className="new-list">
            {fresh.map((t) => (
              <li key={t.id}>
                <button onClick={() => onOpen(t.id)}>
                  <span className="new-top"><span className="strong">{t.name}</span><span className="muted small">{ago(t.createdAt)}</span></span>
                  <span className="new-bottom small"><span><span className="mono">{t.id}</span> <span className="muted">{t.type}</span></span><PriorityTag priority={t.priority} /></span>
                </button>
              </li>
            ))}
            {!fresh.length && <li className="empty">No new tickets.</li>}
          </ul>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Tickets in progress</h2>
            <div className="seg" role="tablist">
              {(["All", ...IN_PROGRESS_STATUSES] as const).map((s) => (
                <button key={s} role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}>
                  {s} · {s === "All" ? inProgress.length : inProgress.filter((t) => t.status === s).length}
                </button>
              ))}
            </div>
          </div>
          <TicketTable tickets={shown} onOpen={onOpen} />
        </div>
      </section>
    </main>
  );
}
