import { useState } from "react";
import type { SortBy, Ticket } from "../types";
import { avgDaysToReview, countByStatus, isInProgress, isOpen, receivedPerWeek, sentToPartnersShare, sortTickets } from "../stats";
import { Donut, MiniBars } from "../components/Charts";
import { SortSwitch, Swatch } from "../components/Pill";
import { TicketTable } from "../components/TicketTable";

/** Layout 1c: stats rail + tabbed table. */
export function TableView({ tickets, onOpen, sort, onSort }: {
  tickets: Ticket[]; onOpen: (id: string) => void; sort: SortBy; onSort: (s: SortBy) => void;
}) {
  const [tab, setTab] = useState<"new" | "progress">("new");
  const counts = countByStatus(tickets);
  const fresh = sortTickets(tickets.filter((t) => t.status === "New"), sort);
  const inProgress = sortTickets(tickets.filter(isInProgress), sort);
  const avg = avgDaysToReview(tickets);
  const share = sentToPartnersShare(tickets);

  return (
    <main className="rail-layout">
      <aside className="rail">
        <h2 className="eyebrow">Status breakdown</h2>
        <Donut parts={counts}>
          <b>{tickets.filter(isOpen).length}</b><span>open tickets</span>
        </Donut>
        <ul className="legend">
          {counts.map((c) => <li key={c.status}><Swatch status={c.status} />{c.status}<b>{c.count}</b></li>)}
        </ul>

        <h2 className="eyebrow">Received per week</h2>
        <MiniBars values={receivedPerWeek(tickets)} color="var(--navy)" height={72} />
        <div className="rail-axis small muted"><span>12 wks ago</span><span>This week</span></div>

        <div className="rail-stats">
          <div className="card"><b>{avg === null ? "—" : `${avg.toFixed(1)}d`}</b><span>Avg. to review</span></div>
          <div className="card"><b>{share === null ? "—" : `${Math.round(share * 100)}%`}</b><span>Sent to partners</span></div>
        </div>
      </aside>

      <section className="rail-main">
        <div className="tabs-row">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === "new"} onClick={() => setTab("new")}>
              New tickets <span className="badge">{fresh.length}</span>
            </button>
            <button role="tab" aria-selected={tab === "progress"} onClick={() => setTab("progress")}>
              Tickets in progress <span className="badge">{inProgress.length}</span>
            </button>
          </div>
          <SortSwitch value={sort} onChange={onSort} />
        </div>
        <TicketTable tickets={tab === "new" ? fresh : inProgress} onOpen={onOpen} variant="soft" relative={tab === "new"} />
      </section>
    </main>
  );
}
