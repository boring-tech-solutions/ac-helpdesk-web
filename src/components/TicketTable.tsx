import type { Ticket } from "../types";
import { ago, day } from "../format";
import { Pill, PriorityTag } from "./Pill";

export function TicketTable({ tickets, onOpen, variant = "plain", relative = false }: {
  tickets: Ticket[]; onOpen: (id: string) => void; variant?: "plain" | "soft"; relative?: boolean;
}) {
  return (
    <table className={`tickets tickets--${variant}`}>
      <thead>
        <tr><th>ID</th><th>Name</th><th>Type</th><th>Priority</th><th>Status</th><th>Updated</th></tr>
      </thead>
      <tbody>
        {tickets.map((t) => (
          <tr key={t.id} tabIndex={0} onClick={() => onOpen(t.id)}
            onKeyDown={(e) => e.key === "Enter" && onOpen(t.id)}>
            <td className="mono">{t.id}</td>
            <td className="strong">{t.name}</td>
            <td className="muted">{t.type}</td>
            <td><PriorityTag priority={t.priority} /></td>
            <td><Pill status={t.status} /></td>
            <td className="muted">{relative ? ago(t.updatedAt) : day(t.updatedAt)}</td>
          </tr>
        ))}
        {!tickets.length && <tr><td colSpan={6} className="empty">No tickets here.</td></tr>}
      </tbody>
    </table>
  );
}
