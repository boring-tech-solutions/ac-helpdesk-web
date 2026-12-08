import { useCallback, useEffect, useState } from "react";
import type { Status, Ticket, TicketType } from "./types";

export type NewTicket = { name: string; email: string; type: TicketType; description: string };

/** Adds one ticket on the server, which gives it the next ID. Used by the dashboard and the public form. */
export async function submitTicket(input: NewTicket): Promise<Ticket> {
  const r = await fetch("/api/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!r.ok) throw new Error((await r.text()) || `Submitting failed (${r.status})`);
  return r.json();
}

/** Loads every ticket from data/tickets.json; each change is saved one ticket at a time. */
export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tickets")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Loading tickets failed (${r.status})`))))
      .then(setTickets)
      .catch((e) => setError(String(e.message ?? e)));
  }, []);

  const setStatus = useCallback((id: string, status: Status) => {
    // Update the screen straight away, then replace it with what the server saved.
    setTickets((current) => current?.map((t) => (t.id === id ? { ...t, status } : t)) ?? current);
    fetch(`/api/tickets/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Saving failed (${r.status})`))))
      .then((saved: Ticket) => setTickets((current) => current?.map((t) => (t.id === id ? saved : t)) ?? current))
      .catch((e) => setError(String(e.message ?? e)));
  }, []);

  const addTicket = useCallback(async (input: NewTicket) => {
    const ticket = await submitTicket(input);
    setTickets((current) => (current ? [ticket, ...current] : [ticket]));
    return ticket;
  }, []);

  return { tickets, error, setStatus, addTicket };
}
