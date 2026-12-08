// Generates data/seed.json: the 16 open tickets from the design PDF, plus
// closed tickets spread over the last 12 weeks so the weekly charts have data.
// Deterministic: the same output every run, apart from generatedAt.
import fs from "node:fs";

let s = 42;
const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rand() * a.length)];

const now = Date.now();
const MIN = 60_000, H = 60 * MIN, D = 24 * H;
const iso = (t) => new Date(t).toISOString();

const descriptions = {
  "Device request": [
    "I need a laptop for my college applications.",
    "Requesting a tablet for online classes.",
    "My laptop broke and I need a replacement for school.",
  ],
  "Tech support": [
    "I can't log in to my email account.",
    "My laptop is very slow and keeps freezing.",
    "The Wi-Fi keeps disconnecting on my device.",
  ],
  "Program enquiry": [
    "I'd like to know more about the coding program.",
    "When does the next youth tech workshop start?",
    "How do I sign up for the mentorship program?",
  ],
};
const email = (name) => name.toLowerCase().replace(/[^a-z ]/g, "").replace(" ", ".") + "@example.com";

// Priorities for the open sample tickets, so "Sort by priority" has something to show.
const PRIORITY = { 1062: "Urgent", 1061: "High", 1058: "Low", 1056: "High", 1055: "Urgent", 1051: "Low", 1049: "High", 1047: "Urgent", 1044: "Low" };

function ticket(id, name, type, path, createdAt, updatedAt) {
  // Spread the status changes evenly between creation and the last update.
  const statusHistory = path.map((status, i) => ({
    status,
    at: iso(i === 0 ? createdAt : createdAt + ((updatedAt - createdAt) * i) / (path.length - 1)),
  }));
  return {
    id, name, email: email(name), type, description: pick(descriptions[type]),
    status: path.at(-1), priority: PRIORITY[id.slice(3)] ?? "Normal", createdAt: iso(createdAt), updatedAt: iso(updatedAt), statusHistory,
  };
}

const PATHS = {
  New: ["New"],
  "To do": ["New", "To do"],
  Reviewed: ["New", "To do", "Reviewed"],
  "Gone to Best Buy": ["New", "To do", "Reviewed", "Gone to Best Buy"],
};

// [id, name, type, status, created (ms ago), updated (ms ago)], as in the PDF.
const open = [
  [1062, "Amara Okafor", "Device request", "New", 12 * MIN, 12 * MIN],
  [1061, "Kwame Mensah", "Tech support", "New", 48 * MIN, 48 * MIN],
  [1060, "Fatima Abdi", "Device request", "New", 2 * H, 2 * H],
  [1059, "Thandiwe Ncube", "Program enquiry", "New", 3 * H, 3 * H],
  [1058, "Yusuf Bello", "Device request", "New", 5 * H, 5 * H],
  [1057, "Grace Achieng", "Tech support", "New", 26 * H, 26 * H],
  [1056, "Samuel Tesfaye", "Device request", "To do", 3 * D, 2 * H],
  [1055, "Ngozi Eze", "Tech support", "Reviewed", 3.5 * D, 3 * H],
  [1054, "Abdoulaye Diallo", "Device request", "Gone to Best Buy", 5 * D, 5 * H],
  [1052, "Lindiwe Dlamini", "Program enquiry", "Reviewed", 6 * D, 27 * H],
  [1051, "Chidi Nwosu", "Device request", "To do", 6.5 * D, 29 * H],
  [1049, "Aisha Kamara", "Tech support", "Reviewed", 7 * D, 4 * D],
  [1047, "Joseph Mwangi", "Device request", "Gone to Best Buy", 9 * D, 4 * D + 2 * H],
  [1046, "Halima Yusuf", "Device request", "Reviewed", 9.5 * D, 5 * D],
  [1044, "Kofi Asante", "Tech support", "Reviewed", 10 * D, 6 * D],
  [1043, "Zainab Sesay", "Device request", "To do", 11 * D, 6 * D + 3 * H],
].map(([id, name, type, status, c, u]) => ticket(`AC-${id}`, name, type, PATHS[status], now - c, now - u));

const first = ["Adaeze", "Baraka", "Chiamaka", "Desta", "Efua", "Femi", "Gift", "Hassan", "Imani", "Jabari",
  "Kemi", "Lerato", "Malik", "Nia", "Obinna", "Precious", "Rashid", "Sade", "Tendai", "Uche", "Wanjiru", "Zola"];
const last = ["Adeyemi", "Banda", "Chukwu", "Diop", "Eshete", "Fofana", "Gueye", "Habte", "Juma", "Kariuki",
  "Lungu", "Moyo", "Nkosi", "Osei", "Phiri", "Sow", "Toure", "Wekesa"];

// Tickets received per week, oldest first, as in the PDF's chart.
const perWeek = [14, 18, 11, 22, 19, 25, 17, 28, 24, 31, 26, 33];
const closed = [];
perWeek.forEach((count, i) => {
  const weekStart = now - (12 - i) * 7 * D;
  const openThisWeek = open.filter((t) => Date.parse(t.createdAt) >= weekStart && Date.parse(t.createdAt) < weekStart + 7 * D).length;
  for (let n = 0; n < count - openThisWeek; n++) {
    const created = weekStart + rand() * 7 * D;
    const type = pick(Object.keys(descriptions));
    const reviewed = created + (0.5 + rand() * 2.6) * D;
    const toPartner = type === "Device request" && rand() < 0.6;
    const path = ["New", "To do", "Reviewed", ...(toPartner ? ["Gone to Best Buy"] : []), "Closed"];
    const end = Math.min(now - 30 * MIN, reviewed + (toPartner ? 3 + rand() * 4 : 0.5 + rand()) * D);
    if (end <= created) continue;
    const t = ticket("", `${pick(first)} ${pick(last)}`, type, path, created, end);
    // Place "Reviewed" at its real review time so the average is meaningful.
    t.statusHistory[1].at = iso(created + (Math.min(reviewed, end) - created) / 2);
    t.statusHistory[2].at = iso(Math.min(reviewed, end));
    closed.push(t);
  }
});
closed.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
closed.forEach((t, i) => (t.id = `AC-${String(700 + i).padStart(4, "0")}`));

fs.writeFileSync("data/seed.json", JSON.stringify({ generatedAt: iso(now), tickets: [...open, ...closed] }, null, 2));
console.log(`Wrote ${open.length} open and ${closed.length} closed tickets to data/seed.json`);
