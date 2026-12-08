import { useState } from "react";

/** The Africa Centre logo from public/logo.png, or the name as text if the file is missing. */
export function Logo({ height = 44 }: { height?: number }) {
  const [ok, setOk] = useState(true);
  return ok
    ? <img className="logo-img" src="/logo.png" alt="Africa Centre" style={{ height }} onError={() => setOk(false)} />
    : <span className="logo-text">Africa <b>Centre</b></span>;
}
