import { useEffect } from "react";
import { STATUSES, type Status, type Ticket } from "../types";
import { dateTime } from "../format";
import { Pill } from "./Pill";

export function TicketPanel({ ticket, onClose, onStatus }: {
  ticket: Ticket; onClose: () => void; onStatus: (s: Status) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="panel" role="dialog" aria-label={`Ticket ${ticket.id}`} onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <span className="mono">{ticket.id}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </div>
        <h2>{ticket.name}</h2>
        <p className="muted">{ticket.type}</p>

        <label className="field">
          <span>Status</span>
          <select value={ticket.status} onChange={(e) => onStatus(e.target.value as Status)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>

        <dl className="details">
          <dt>Email</dt><dd><a href={`mailto:${ticket.email}`}>{ticket.email}</a></dd>
          <dt>Received</dt><dd>{dateTime(ticket.createdAt)}</dd>
          <dt>Updated</dt><dd>{dateTime(ticket.updatedAt)}</dd>
          <dt>Description</dt><dd className="desc">{ticket.description || "—"}</dd>
        </dl>

        <h3>History</h3>
        <ol className="history">
          {[...ticket.statusHistory].reverse().map((h, i) => (
            <li key={i}><Pill status={h.status} /><span className="muted">{dateTime(h.at)}</span></li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
