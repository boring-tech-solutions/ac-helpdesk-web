import { useState } from "react";
import { PRIORITIES, TYPES, type Priority, type TicketType } from "../types";

export function NewTicketDialog({ onCancel, onCreate }: {
  onCancel: () => void;
  onCreate: (t: { name: string; email: string; type: TicketType; description: string; priority: Priority }) => Promise<void>;
}) {
  const [form, setForm] = useState({ name: "", email: "", type: TYPES[0] as TicketType, priority: "Normal" as Priority, description: "" });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <div className="overlay overlay--center" onClick={onCancel}>
      <form className="dialog" role="dialog" aria-label="New ticket" onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onCreate({ ...form, name: form.name.trim(), email: form.email.trim() })
            .catch((err) => setError(err instanceof Error ? err.message : String(err)));
        }}>
        <h2>New ticket</h2>
        <label className="field"><span>Name</span><input required autoFocus value={form.name} onChange={set("name")} /></label>
        <label className="field"><span>Email</span><input required type="email" value={form.email} onChange={set("email")} /></label>
        <label className="field"><span>Type</span>
          <select value={form.type} onChange={set("type")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label className="field"><span>Priority</span>
          <select value={form.priority} onChange={set("priority")}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
        </label>
        <label className="field"><span>Description</span><textarea rows={4} value={form.description} onChange={set("description")} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary">Create ticket</button>
        </div>
      </form>
    </div>
  );
}
