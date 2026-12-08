import { STATUS_COLOR, type Status } from "../types";

export function Pill({ status }: { status: Status }) {
  return (
    <span className="pill" style={{ ["--c" as string]: STATUS_COLOR[status] }}>
      <span className="pill-dot" />
      {status}
    </span>
  );
}

export function Swatch({ status }: { status: Status }) {
  return <span className="swatch" style={{ background: STATUS_COLOR[status] }} />;
}
