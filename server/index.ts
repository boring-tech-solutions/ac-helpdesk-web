import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import { ticketsHandler } from "./ticketsFile.ts";

/**
 * Production server: serves the built app from dist/ and the ticket API.
 *
 * Environment:
 *   PORT                 port to listen on (default 3000)
 *   DASHBOARD_PASSWORD   required unless DASHBOARD_LOGIN=off. Protects the dashboard and reading/changing tickets.
 *   DASHBOARD_LOGIN      "off" removes the login entirely (default: on)
 *   DASHBOARD_USER       sign-in name for the dashboard (default "admin")
 *   SEED_DATA            "true" fills an empty ticket list with sample tickets (default: start empty)
 *   TICKETS_FILE         where tickets are stored (default data/tickets.json); keep it on a persistent disk
 *
 * The request form (/submit, its files, and POST /api/tickets) stays public.
 */
const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const port = Number(process.env.PORT ?? 3000);
const user = process.env.DASHBOARD_USER ?? "admin";
const password = process.env.DASHBOARD_PASSWORD;
// DASHBOARD_LOGIN=off opens the dashboard to anyone with the address. It has to be asked for explicitly.
const loginOff = process.env.DASHBOARD_LOGIN === "off";
if (loginOff) {
  console.warn("DASHBOARD_LOGIN=off: the dashboard and every ticket are open to anyone with the address.");
} else if (!password) {
  console.error("DASHBOARD_PASSWORD is not set. Set it, or set DASHBOARD_LOGIN=off to run without a login.");
  process.exit(1);
}

// A real deployment starts empty. Set SEED_DATA=true to fill an empty list with the sample tickets from
// data/seed.json instead; it never touches a list that already has tickets.
const dataFile = path.resolve(root, process.env.TICKETS_FILE ?? "data/tickets.json");
const seed = process.env.SEED_DATA === "true";
if (seed && fs.existsSync(dataFile) && JSON.parse(fs.readFileSync(dataFile, "utf8")).length === 0) fs.rmSync(dataFile);
if (!seed && !fs.existsSync(dataFile)) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, "[]");
}

const tickets = ticketsHandler(root);

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".json": "application/json", ".woff2": "font/woff2",
};

function same(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function signedIn(req: http.IncomingMessage) {
  const header = req.headers.authorization ?? "";
  if (!header.startsWith("Basic ")) return false;
  const [u, ...rest] = Buffer.from(header.slice(6), "base64").toString().split(":");
  return same(u, user) && same(rest.join(":"), password!);
}

/** A file inside dist/, or null. Never leaves dist/. */
function staticFile(urlPath: string) {
  const file = path.join(dist, path.normalize(decodeURIComponent(urlPath)));
  if (!file.startsWith(dist + path.sep)) return null;
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}

http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const isApi = pathname === "/api/tickets" || pathname.startsWith("/api/tickets/");
  const file = isApi ? null : staticFile(pathname);

  // Public: the request form, the built files it needs (not the HTML pages), and creating a ticket.
  const isAsset = file !== null && !file.endsWith(".html");
  const isPublic = pathname === "/submit" || isAsset || (isApi && pathname === "/api/tickets" && req.method === "POST");
  if (!loginOff && !isPublic && !signedIn(req)) {
    res.statusCode = 401;
    res.setHeader("WWW-Authenticate", 'Basic realm="Africa Centre helpdesk", charset="UTF-8"');
    res.end("Sign in required");
    return;
  }

  if (isApi) {
    req.url = pathname.slice("/api/tickets".length) + url.search;
    tickets(req, res);
    return;
  }
  // Built files, or index.html for every page route (the app does its own routing).
  const send = file ?? path.join(dist, "index.html");
  res.setHeader("Content-Type", TYPES[path.extname(send)] ?? "application/octet-stream");
  if (send.includes(`${path.sep}assets${path.sep}`)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  fs.createReadStream(send).pipe(res);
}).listen(port, () => console.log(`Helpdesk listening on :${port}`));
