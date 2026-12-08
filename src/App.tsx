import { useEffect, useState } from "react";
import { useTickets } from "./store";
import { useRoute, type Route } from "./router";
import { downloadCsv } from "./format";
import { Header } from "./components/Header";
import { TicketPanel } from "./components/TicketPanel";
import { NewTicketDialog } from "./components/NewTicketDialog";
import { Overview } from "./layouts/Overview";
import { Board } from "./layouts/Board";
import { TableView } from "./layouts/TableView";
import { PublicForm } from "./layouts/PublicForm";

export function App() {
  const route = useRoute();
  // The public form is separate so it never loads anyone's tickets.
  return route === "/submit" ? <PublicForm /> : <Dashboard route={route} />;
}

type Toast = { text: string; link?: string };

/** Copies text, falling back to a hidden textarea where the Clipboard API isn't allowed. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

function Dashboard({ route }: { route: Route }) {
  const { tickets, error, setStatus, addTicket } = useTickets();
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.link ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const open = tickets?.find((t) => t.id === openId);

  const download = () => tickets && downloadCsv(
    tickets.map((t) => ({
      ID: t.id, Name: t.name, Email: t.email, Type: t.type, Status: t.status,
      Received: t.createdAt, Updated: t.updatedAt, Description: t.description,
    })),
    `africa-centre-tickets-${new Date().toISOString().slice(0, 10)}.csv`,
  );

  const sendLink = async () => {
    const link = `${location.origin}/submit`;
    await copy(link);
    setToast({ text: "Form link copied", link });
  };

  const moveTicket = (id: string, status: Parameters<typeof setStatus>[1]) => {
    const t = tickets?.find((x) => x.id === id);
    if (!t || t.status === status) return;
    setStatus(id, status);
    setToast({ text: `${t.id} moved to ${status}` });
  };

  return (
    <div className="app">
      <Header route={route} onNew={() => setCreating(true)} onDownload={download} onSendLink={sendLink} />

      {error && <div className="error" role="alert">{error}</div>}
      {!tickets && !error && <p className="loading">Loading tickets…</p>}
      {tickets && route === "/" && <Overview tickets={tickets} onOpen={setOpenId} />}
      {tickets && route === "/board" && <Board tickets={tickets} onOpen={setOpenId} onStatus={moveTicket} />}
      {tickets && route === "/table" && <TableView tickets={tickets} onOpen={setOpenId} />}

      {open && <TicketPanel ticket={open} onClose={() => setOpenId(null)} onStatus={(s) => setStatus(open.id, s)} />}
      {creating && (
        <NewTicketDialog onCancel={() => setCreating(false)}
          onCreate={async (input) => {
            const t = await addTicket(input);
            setCreating(false);
            setToast({ text: `Created ${t.id}` });
          }} />
      )}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.link && <a href={toast.link} target="_blank" rel="noreferrer" className="toast-link">{toast.link}</a>}
        </div>
      )}
    </div>
  );
}
