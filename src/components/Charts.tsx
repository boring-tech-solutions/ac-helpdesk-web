import { STATUS_COLOR, type Status } from "../types";

/** Small bars with no labels, used inside KPI cards and the stats rail. */
export function MiniBars({ values, color, height = 48 }: { values: number[]; color: string; height?: number }) {
  const max = Math.max(1, ...values);
  return (
    <div className="mini-bars" style={{ height }} role="img" aria-label={`Received per week: ${values.join(", ")}`}>
      {values.map((v, i) => (
        <div key={i} title={`${v}`} style={{ height: `${(v / max) * 100}%`, background: color }} />
      ))}
    </div>
  );
}

/** Bars with the value printed above each one. */
export function LabelledBars({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="labelled-bars" role="img" aria-label={`Received per week: ${values.join(", ")}`}>
      {values.map((v, i) => (
        <div key={i} className="labelled-bar">
          <span>{v}</span>
          <div style={{ height: `${(v / max) * 100}%`, background: color }} />
        </div>
      ))}
    </div>
  );
}

/** One horizontal bar split into status-coloured segments. */
export function StackedBar({ parts, height = 8 }: { parts: { status: Status; count: number }[]; height?: number }) {
  const total = parts.reduce((a, p) => a + p.count, 0);
  return (
    <div className="stacked-bar" style={{ height }} role="img"
      aria-label={parts.map((p) => `${p.status} ${p.count}`).join(", ")}>
      {total > 0 && parts.filter((p) => p.count).map((p) => (
        <div key={p.status} title={`${p.status}: ${p.count}`}
          style={{ flexGrow: p.count, background: STATUS_COLOR[p.status] }} />
      ))}
    </div>
  );
}

export function Donut({ parts, size = 160, thickness = 26, children }: {
  parts: { status: Status; count: number }[]; size?: number; thickness?: number; children?: React.ReactNode;
}) {
  const total = parts.reduce((a, p) => a + p.count, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img"
        aria-label={parts.map((p) => `${p.status} ${p.count}`).join(", ")}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={thickness} />
        {total > 0 && parts.filter((p) => p.count).map((p) => {
          const len = (p.count / total) * c;
          const el = (
            <circle key={p.status} cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke={STATUS_COLOR[p.status]} strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}>
              <title>{`${p.status}: ${p.count}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="donut-center">{children}</div>
    </div>
  );
}
