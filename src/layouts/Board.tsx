import { useEffect, useRef, useState } from "react";
import { OPEN_STATUSES, STATUS_COLOR, type SortBy, type Status, type Ticket } from "../types";
import { countByStatus, newestCreatedFirst, newestFirst, receivedPerWeek, sortTickets } from "../stats";
import { ago, day } from "../format";
import { LabelledBars, StackedBar } from "../components/Charts";
import { PriorityTag, SortSwitch, Swatch } from "../components/Pill";

type Drag = {
  ticket: Ticket;
  /** Where the pointer went down, to tell a click from a drag. */
  startX: number; startY: number;
  /** Pointer offset inside the card, so the card doesn't jump under the pointer. */
  offsetX: number; offsetY: number;
  width: number;
  x: number; y: number;
  moving: boolean;
  over: Status | null;
};

const columnAt = (x: number, y: number) =>
  (document.elementFromPoint(x, y)?.closest("[data-status]") as HTMLElement | null)?.dataset.status as Status | undefined;

/**
 * Layout 1b: pipeline board. Drag a card to another column to change its status.
 * Uses pointer events rather than the browser's drag-and-drop, so it works the
 * same with a mouse, a trackpad or a finger, in every browser.
 */
export function Board({ tickets, onOpen, onStatus, sort, onSort }: {
  tickets: Ticket[]; onOpen: (id: string) => void; onStatus: (id: string, s: Status) => void;
  sort: SortBy; onSort: (s: SortBy) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const suppressClick = useRef(false);
  const counts = countByStatus(tickets);

  // Refs let the window listeners read the latest values without re-subscribing.
  const dragRef = useRef(drag);
  dragRef.current = drag;
  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;
  const dragging = drag !== null;

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const moving = d.moving || Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5;
      setDrag({ ...d, moving, x: e.clientX, y: e.clientY, over: moving ? columnAt(e.clientX, e.clientY) ?? null : null });
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d?.moving) return;
      // The click that follows this pointerup must not open the panel. If the pointer ended
      // outside the card, no click comes at all, so clear the flag right after.
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 0);
      const target = columnAt(e.clientX, e.clientY);
      if (target && target !== d.ticket.status) onStatusRef.current(d.ticket.id, target);
    };
    const cancel = () => setDrag(null);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && cancel();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape);
    };
  }, [dragging]);

  const startDrag = (t: Ticket) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    setDrag({
      ticket: t, startX: e.clientX, startY: e.clientY, offsetX: e.clientX - r.left, offsetY: e.clientY - r.top,
      width: r.width, x: e.clientX, y: e.clientY, moving: false, over: null,
    });
  };

  const card = (t: Ticket, status: Status) => (
    <>
      <span className="ticket-card-top"><span className="mono small">{t.id}</span><PriorityTag priority={t.priority} /></span>
      <span className="strong">{t.name}</span>
      <span className="ticket-card-foot small muted">
        <span>{t.type}</span><span>{status === "New" ? ago(t.createdAt) : day(t.updatedAt)}</span>
      </span>
    </>
  );

  return (
    <main className={drag?.moving ? "is-dragging" : undefined}>
      <section className="band">
        <div>
          <div className="band-head"><h2>Tickets received per week</h2><span>Last 12 weeks</span></div>
          <LabelledBars values={receivedPerWeek(tickets)} color="var(--orange)" />
        </div>
        <div>
          <div className="band-head"><h2>Where tickets are now</h2></div>
          <StackedBar parts={counts} height={10} />
          <ul className="legend legend--2col">
            {counts.map((c) => (
              <li key={c.status}><Swatch status={c.status} />{c.status}<b>{c.count}</b></li>
            ))}
          </ul>
        </div>
      </section>

      <div className="board-hint">
        <span className="muted small">Drag a card to another column to change its status.</span>
        <SortSwitch value={sort} onChange={onSort} />
      </div>
      <section className="board">
        {OPEN_STATUSES.map((status) => {
          const col = sortTickets(tickets.filter((t) => t.status === status), sort,
            status === "New" ? newestCreatedFirst : newestFirst);
          const isTarget = drag?.moving && drag.over === status && drag.ticket.status !== status;
          return (
            <div key={status} data-status={status} className={`column ${isTarget ? "column--over" : ""}`}
              style={{ ["--c" as string]: STATUS_COLOR[status] }}>
              <div className="column-head">
                <h3>{status === "New" ? "New tickets" : status}</h3><span className="muted">{col.length}</span>
              </div>
              {col.map((t) => (
                <button key={t.id}
                  className={`card ticket-card ${drag?.moving && drag.ticket.id === t.id ? "ticket-card--placeholder" : ""}`}
                  onPointerDown={startDrag(t)}
                  onClick={() => {
                    if (suppressClick.current) { suppressClick.current = false; return; }
                    onOpen(t.id);
                  }}>
                  {card(t, status)}
                </button>
              ))}
              {isTarget && <div className="drop-slot">Move to {status}</div>}
            </div>
          );
        })}
      </section>

      {drag?.moving && (
        <div className="card ticket-card ticket-card--ghost" aria-hidden
          style={{ width: drag.width, left: drag.x - drag.offsetX, top: drag.y - drag.offsetY }}>
          {card(drag.ticket, drag.ticket.status)}
        </div>
      )}
    </main>
  );
}
