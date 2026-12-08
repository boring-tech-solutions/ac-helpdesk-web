import { useEffect, useState } from "react";

export type Route = "/" | "/board" | "/table" | "/submit";
const ROUTES: Route[] = ["/", "/board", "/table", "/submit"];
const current = (): Route => (ROUTES as string[]).includes(location.pathname) ? (location.pathname as Route) : "/";

export function navigate(route: Route) {
  history.pushState(null, "", route);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function useRoute(): Route {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const on = () => setRoute(current());
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return route;
}
