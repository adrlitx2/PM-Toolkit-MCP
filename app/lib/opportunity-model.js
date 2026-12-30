// Opportunity scoring: how important each need is and how well it is met, as a 0 to 20 score.
// Shared by the tool page and the MCP server.
import { C } from "./report.js";

export const OKEY = "opportunity";
export const validOp = (v) => Array.isArray(v?.items);

const DAY = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10);
export const today = () => iso(Date.now());
const ago = (n) => iso(Date.now() - n * DAY);

export const SAMPLE = () => ({
  title: "Sample: what customers need from a moving company (made-up surveys)",
  items: [
    { id: "p1", srcId: "o1", name: "Get a reply before I book someone else", imp: 88, sat: 25, n: 40, asked: ago(21) },
    { id: "p2", srcId: "o2", name: "Know the quote won't change on moving day", imp: 80, sat: 35, n: 40, asked: ago(21) },
    { id: "p3", srcId: "o3", name: "Know when the crew will show up", imp: 65, sat: 45, n: 40, asked: ago(21) },
    { id: "p4", name: "Book without a phone call", imp: 48, sat: 30, n: 40, asked: ago(21) },
    { id: "p5", name: "See reviews from people like me", imp: 40, sat: 62, n: 40, asked: ago(21) },
    { id: "p6", name: "Pay online after the move", imp: 30, sat: 70, n: 12, asked: ago(240) },
  ],
});

// Inputs are top-two-box percentages: share of people who rated it 4 or 5 out of 5.
// A need without both shares isn't scored, so a blank never reads as "Served" or "Urgent".
const given = (v) => v !== "" && v != null && Number.isFinite(+v);
// Where the shares came from: how many people answered and when. It never changes a score or a
// zone; it says how far to trust them. Fewer than 30 answers or a survey older than 180 days is flagged.
export const MIN_N = 30, OLD_DAYS = 180;
const margin = (pct, n) => Math.round(196 * Math.sqrt((pct / 100) * (1 - pct / 100) / n));
export function source(it, now) {
  const t = typeof now === "string" ? now : today();
  const n = given(it.n) && +it.n > 0 ? Math.round(+it.n) : null, asked = /^\d{4}-\d{2}-\d{2}$/.test(it.asked || "") ? it.asked : "";
  const age = asked ? Math.round((new Date(t) - new Date(asked)) / DAY) : null;
  const notes = [];
  if (!n) notes.push("how many people answered isn't given");
  else if (n < MIN_N) notes.push(`only ${n} people answered, so treat it as a hint`);
  if (!asked) notes.push("when it was asked isn't given");
  else if (age > OLD_DAYS) notes.push(`asked ${Math.round(age / 30)} months ago`);
  const pm = (v) => (n && given(v) ? margin(Math.max(0, Math.min(100, +v)), n) : null);
  return { n, asked, ageDays: age, margin: { imp: pm(it.imp), sat: pm(it.sat) }, notes };
}

// "now" is a YYYY-MM-DD date; anything else (like an index from .map) means today.
export function analyze(it, now) {
  const src = source(it, now);
  const missing = [!given(it.imp) && "share who rate it important", !given(it.sat) && "share who are satisfied"].filter(Boolean);
  if (missing.length) return { ...it, impS: 0, satS: 0, gap: 0, score: 0, zone: "Needs data", missing, src };
  const imp = Math.max(0, Math.min(100, +it.imp || 0)) / 10, sat = Math.max(0, Math.min(100, +it.sat || 0)) / 10;
  const gap = Math.max(imp - sat, 0), score = imp + gap;
  const zone = score >= 15 ? "Urgent" : score >= 10 ? "Underserved" : sat > imp + 1 ? "Overserved" : "Served";
  return { ...it, impS: imp, satS: sat, gap, score, zone, src };
}
export const ZONES = [
  ["Urgent", C.bad, "Very important and badly served. Work here first."],
  ["Underserved", C.a, "Important and not met yet. A real opening."],
  ["Served", "#8a9199", "Roughly as good as people need."],
  ["Overserved", "#3b6fd6", "Better than people need. A place to save cost."],
  ["Needs data", "#b3b9c0", "Missing a survey share, so it isn't scored yet."],
];
