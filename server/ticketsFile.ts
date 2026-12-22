import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const TYPES = ["Device request", "Tech support", "Program enquiry"];
const STATUSES = ["New", "To do", "Reviewed", "Gone to Best Buy", "Closed"];
const PRIORITIES = ["Urgent", "High", "Normal", "Low"];

/** Collects a request body; any error thrown by `then` becomes a 400. */
function readBody(req: IncomingMessage, then: (body: string) => void, res: ServerResponse) {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    try {
      then(body);
    } catch (e) {
      res.statusCode = 400;
      res.end(e instanceof Error ? e.message : String(e));
    }
  });
}

/**
 * The ticket API: a plain Node request handler (used by the Vite dev server and by server/index.ts) that keeps
 * every ticket in one JSON file. GET returns them all, POST adds one, and
 * PATCH changes one ticket's status. Nothing ever rewrites the list from a
 * browser's copy, so changes from different tabs can't overwrite each other.
 *
 * On first run the file is created from data/seed.json, with every timestamp
 * shifted so the seed looks as fresh today as on the day it was generated.
 */
export function ticketsHandler(root: string) {
  const dataDir = path.join(root, "data");
  // TICKETS_FILE lets the end-to-end tests use their own copy and leave the real data alone.
  const file = process.env.TICKETS_FILE ? path.resolve(root, process.env.TICKETS_FILE) : path.join(dataDir, "tickets.json");
  const seedFile = path.join(dataDir, "seed.json");

  function ensureFile() {
    if (fs.existsSync(file)) return;
    const seed = JSON.parse(fs.readFileSync(seedFile, "utf8")) as {
      generatedAt: string;
      tickets: Record<string, unknown>[];
    };
    const shift = Date.now() - Date.parse(seed.generatedAt);
    const move = (iso: string) => new Date(Date.parse(iso) + shift).toISOString();
    const tickets = seed.tickets.map((t: any) => ({
      ...t,
      createdAt: move(t.createdAt),
      updatedAt: move(t.updatedAt),
      statusHistory: t.statusHistory.map((h: any) => ({ ...h, at: move(h.at) })),
    }));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(tickets, null, 2));
  }

  function write(tickets: unknown[]) {
    // Write to a temp file first so a crash never leaves half a file.
    fs.writeFileSync(file + ".tmp", JSON.stringify(tickets, null, 2));
    fs.renameSync(file + ".tmp", file);
  }

  // `req.url` is relative to /api/tickets (the Vite middleware strips the prefix; server/index.ts does too).
  return (req: IncomingMessage, res: ServerResponse) => {
        try {
          ensureFile();
          if (req.method === "GET") {
            res.setHeader("Content-Type", "application/json");
            res.end(fs.readFileSync(file, "utf8"));
            return;
          }
          if (req.method === "POST") {
            readBody(req, (body) => {
              const input = JSON.parse(body);
              const str = (k: string) => (typeof input[k] === "string" ? input[k].trim() : "");
              if (!str("name") || !str("email") || !TYPES.includes(str("type"))) {
                throw new Error("Name, email and a valid type are required");
              }
              const tickets = JSON.parse(fs.readFileSync(file, "utf8")) as { id: string }[];
              const next = Math.max(1000, ...tickets.map((t) => Number(t.id.slice(3)) || 0)) + 1;
              const at = new Date().toISOString();
              const ticket = {
                id: `AC-${next}`, name: str("name"), email: str("email"), type: str("type"),
                description: str("description"), status: "New",
                priority: PRIORITIES.includes(str("priority")) ? str("priority") : "Normal",
                createdAt: at, updatedAt: at,
                statusHistory: [{ status: "New", at }],
              };
              write([ticket, ...tickets]);
              res.statusCode = 201;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(ticket));
            }, res);
            return;
          }
          // PATCH /api/tickets/AC-1061 { status?, priority? }: change one ticket, so a dashboard tab that
          // loaded earlier can never overwrite tickets added since (for example from the form).
          if (req.method === "PATCH") {
            readBody(req, (body) => {
              const id = decodeURIComponent((req.url ?? "").replace(/^\//, ""));
              const { status, priority } = JSON.parse(body);
              if (status !== undefined && !STATUSES.includes(status)) throw new Error("Unknown status");
              if (priority !== undefined && !PRIORITIES.includes(priority)) throw new Error("Unknown priority");
              const tickets = JSON.parse(fs.readFileSync(file, "utf8")) as any[];
              const ticket = tickets.find((t) => t.id === id);
              if (!ticket) { res.statusCode = 404; res.end("No such ticket"); return; }
              const at = new Date().toISOString();
              let changed = false;
              if (status !== undefined && ticket.status !== status) {
                Object.assign(ticket, { status, statusHistory: [...ticket.statusHistory, { status, at }] });
                changed = true;
              }
              if (priority !== undefined && ticket.priority !== priority) {
                ticket.priority = priority;
                changed = true;
              }
              if (changed) {
                ticket.updatedAt = at;
                write(tickets);
              }
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(ticket));
            }, res);
            return;
          }
          res.statusCode = 405;
          res.end();
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
  };
}

/** Vite dev server: the same handler, mounted at /api/tickets. */
export function ticketsFile(root: string): Plugin {
  const handler = ticketsHandler(root);
  return {
    name: "tickets-file",
    configureServer(server) {
      server.middlewares.use("/api/tickets", handler);
    },
  };
}
