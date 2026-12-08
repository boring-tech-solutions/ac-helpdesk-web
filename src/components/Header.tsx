import { navigate, type Route } from "../router";
import { Logo } from "./Logo";

const LAYOUTS: { route: Route; label: string; hint: string }[] = [
  { route: "/", label: "Overview", hint: "1a · KPI row + split lists" },
  { route: "/board", label: "Board", hint: "1b · Pipeline board" },
  { route: "/table", label: "Table", hint: "1c · Stats rail + tabbed table" },
];

export function Header({ route, onNew, onDownload, onSendLink }: {
  route: Route; onNew: () => void; onDownload: () => void; onSendLink: () => void;
}) {
  return (
    <header className={`header header--${route === "/" ? "overview" : route.slice(1)}`}>
      <div className="logo">
        <Logo />
      </div>
      <nav className="switcher" aria-label="Dashboard layout">
        {LAYOUTS.map((l) => (
          <button key={l.route} title={l.hint} aria-current={route === l.route ? "page" : undefined}
            onClick={() => navigate(l.route)}>{l.label}</button>
        ))}
      </nav>
      <div className="header-actions">
        <button className="btn btn-ghost" onClick={onNew}>+ New ticket</button>
        <button className="btn btn-secondary" onClick={onDownload}>
          {route === "/" ? "↓ " : ""}Download report
        </button>
        <button className="btn btn-primary" onClick={onSendLink}>Send form link</button>
      </div>
    </header>
  );
}
