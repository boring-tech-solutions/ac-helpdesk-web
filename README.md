# Africa Centre Tickets: UI MVP

A throwaway MVP of the Africa Centre ticket dashboard, built to let the client
compare three dashboard layouts from the design PDF:

- **Overview** (`/`): layout 1a, KPI row + split lists
- **Board** (`/board`): layout 1b, pipeline board (drag cards between columns to change status)
- **Table** (`/table`): layout 1c, stats rail + tabbed table
- **Request form** (`/submit`): the public page behind "Send form link"

Use the switcher in the header to move between the layouts. All three show the same data.

There is **no database, no sign-in and no backend server**. Everything is saved to one JSON file.

## Run it

```sh
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

## Where the data lives

- `data/tickets.json`: the live data. Every change (new ticket, status change, drag on the board)
  is saved to this file, one ticket at a time, so changes from different browser tabs never
  overwrite each other. It is git-ignored because it will hold real people's names and emails.
- `data/seed.json`: sample data (the 16 open tickets from the design, plus 252 closed tickets so the
  weekly charts have 12 weeks of history). If `data/tickets.json` doesn't exist, it is created from
  this file, with dates shifted so the sample looks fresh.
- **To reset to the sample data**, stop the app and delete `data/tickets.json`.
- `npm run seed` regenerates `data/seed.json`.

Saving works only under `npm run dev`: the save step is a small plugin inside Vite's
development server (`server/ticketsFile.ts`), not a production backend.

## What's in the MVP

- Statuses: New, To do, Reviewed, Gone to Best Buy, plus **Closed**, which removes a ticket from
  the boards and lists but still counts it in the weekly charts.
- Priorities: Urgent, High, Normal, Low. New tickets start at Normal; change it in the ticket panel
  or when adding a ticket with **+ New ticket**. The public form can't set a priority.
- **Sort: Newest / Priority** on every layout. Priority puts Urgent first, then newest within each
  priority. The choice is remembered and applies to all three layouts.
- Clicking any ticket opens a side panel with its details, status history and a status control.
- **Send form link** copies the link to the request form (`/submit`). Anyone who opens it can send a
  request, which arrives as a New ticket. The form never shows anyone else's tickets.
- **+ New ticket** adds a ticket by hand, for requests that arrive by phone or in person.
- On the **Board**, drag a card to another column to change its status. It works with a mouse,
  a trackpad or a touch screen.
- **Download report** downloads every ticket as a CSV file.

## Tests

End-to-end tests drive the real app in Chromium, Firefox and WebKit (Safari's engine) with
[Playwright](https://playwright.dev).

```sh
npx playwright install   # once: downloads the three browsers
npm test                 # run every test in every browser
npm run test:ui          # watch and debug tests in Playwright's UI
npx playwright test --project=chromium   # one browser only
```

- The tests start their own copy of the app on port 5199, so they can run while `npm run dev` is open.
- They use their own data file (`.e2e/tickets.json`), reset to the sample data before every test.
  **Your `data/tickets.json` is never touched.**
- When a test fails, `npm run test:report` and the trace in `test-results/` show what happened, step by step.

## Not for real use yet

There is no sign-in: anyone who can open the dashboard can see every ticket. Use it to demo the
design, not to collect real requests on the open internet.

## Logo

The Africa Centre logo is `public/logo.png`, shown in the header and on the request form.
Replace that file to change it; if it's missing, the name is shown as text instead.

## Deploying (a DigitalOcean Droplet that already hosts another site)

The app is one Node server (`server/index.ts`) that serves the built site and `/api/tickets`, storing tickets in a JSON file on a Docker volume. The dashboard needs the password; the request form at `/submit` stays public. It runs on `127.0.0.1:3010`, and your existing web server proxies a subdomain to it.

1. DNS: add an **A record** for `helpdesk` (so `helpdesk.portf.tech`) pointing at the Droplet's IP.
2. On the Droplet: `git clone https://github.com/marwasabon/ac-helpdesk-web && cd ac-helpdesk-web`
3. `cp .env.example .env`, then set a long random `DASHBOARD_PASSWORD`.
4. `docker compose up -d --build`
5. Tell your web server about the subdomain.

   **Caddy** (add to its Caddyfile, then `caddy reload`; HTTPS is automatic):
   ```
   helpdesk.portf.tech {
       reverse_proxy 127.0.0.1:3010
   }
   ```
   **nginx** (new file in `/etc/nginx/sites-available/helpdesk`, symlink into `sites-enabled`, then `nginx -t && systemctl reload nginx && certbot --nginx -d helpdesk.portf.tech`):
   ```
   server {
       server_name helpdesk.portf.tech;
       location / {
           proxy_pass http://127.0.0.1:3010;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

Update later with `git pull && docker compose up -d --build`. Tickets live in the `tickets` volume and survive rebuilds. Back them up with `docker compose cp app:/data/tickets.json .`.

Locally: `npm run build`, then `DASHBOARD_PASSWORD=... npm start`.
