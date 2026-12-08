import { useState } from "react";
import { TYPES, type Ticket, type TicketType } from "../types";
import { submitTicket } from "../store";
import { Logo } from "../components/Logo";

const empty = { name: "", email: "", type: TYPES[0] as TicketType, description: "" };

/** The page behind "Send form link": anyone with the link can raise a ticket. It never loads other tickets. */
export function PublicForm() {
  const [form, setForm] = useState(empty);
  const [sent, setSent] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setSent(await submitTicket(form));
      setForm(empty);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="public">
      <div className="public-card card">
        <div className="public-logo"><Logo height={52} /></div>
        {sent ? (
          <div className="public-done">
            <h1>Thank you, we've got it</h1>
            <p>Your reference is <span className="mono strong">{sent.id}</span>. Someone from Africa Centre will be in touch at <b>{sent.email}</b>.</p>
            <button className="btn btn-secondary" onClick={() => setSent(null)}>Submit another request</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h1>How can we help?</h1>
            <p className="muted">Tell us what you need and we'll get back to you.</p>
            <label className="field"><span>Your name</span><input required autoComplete="name" value={form.name} onChange={set("name")} /></label>
            <label className="field"><span>Email</span><input required type="email" autoComplete="email" value={form.email} onChange={set("email")} /></label>
            <label className="field"><span>What do you need?</span>
              <select value={form.type} onChange={set("type")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <label className="field"><span>Details</span><textarea rows={5} value={form.description} onChange={set("description")} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary public-submit" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
