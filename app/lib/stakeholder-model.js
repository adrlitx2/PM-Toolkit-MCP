// Stakeholder map: where each person sits on influence and interest, and how much the people with a say
// back each initiative. Shared by the tool page and the MCP server.
import { unset } from "./checks.js";
export const SHKEY = "stakeholders";
export const validSH = (v) => Array.isArray(v?.people);
const DAY = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10), daysAgo = (n) => iso(Date.now() - n * DAY);
export const SAMPLE = () => ({
  title: "Sample: who has a say in the moving company's plans (made-up roles)",
  people: [
    { id: "h1", name: "Owner", role: "Signs off on spend", inf: 5, int: 4, st: { s1: 2, s2: 1, s3: 1, s4: 0, s6: 2 }, moves: "Cash back within a quarter", prev: 1, prevOn: daysAgo(30) },
    { id: "h2", name: "Sales lead", role: "Runs the quote team", inf: 4, int: 5, st: { s1: 2, s2: 1, s3: -1, s4: 0, s6: 1 }, moves: "Fewer quotes redone by hand", prev: 0, prevOn: daysAgo(30) },
    { id: "h3", name: "Dispatch lead", role: "Owns the daily crew schedule", inf: 4, int: 4, st: { s1: 1, s2: 2, s3: 0, s4: -1, s6: -1 }, moves: "No surprises on the morning schedule", prev: 1, prevOn: daysAgo(30) },
    { id: "h4", name: "Crew chiefs", role: "Lead each moving crew", inf: 2, int: 3, st: { s2: 1, s4: -1 }, moves: "Less paperwork at the truck", prev: 0, prevOn: daysAgo(45) },
    { id: "h5", name: "Finance", role: "Watches cash and contracts", inf: 3, int: 2, st: { s1: 1, s3: -2, s6: -1 }, moves: "Contracts it can read before signing", prev: -1, prevOn: daysAgo(30) },
    { id: "h6", name: "Outside IT contractor", role: "Maintains the CRM", inf: 2, int: 2, st: { s1: -1, s3: -1 }, moves: "Keeping the CRM work" },
  ],
});
export const STANCE = [[-2, "Opposed", "#b42318"], [-1, "Skeptical", "#c2410c"], [0, "Neutral", "#8a9199"], [1, "Supportive", "#3fa796"], [2, "Champion", "#0f8f7e"]];
// Someone with a blank influence or interest isn't placed on the map until it's set.
export const placed = (p) => !unset(p.inf) && !unset(p.int);
export const quad = (p) => (!placed(p) ? "Not placed yet" : p.inf >= 3 ? (p.int >= 3 ? "Manage closely" : "Keep satisfied") : (p.int >= 3 ? "Keep informed" : "Monitor"));
export const avg = (p) => { const v = Object.values(p.st || {}); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };

// -100 (everyone with a say is opposed) to +100 (everyone champions it), weighted by influence.
export function alignment(people, id) {
  let num = 0, den = 0;
  people.forEach((p) => { if (p.st && id in p.st) { num += p.inf * p.st[id]; den += p.inf * 2; } });
  return den ? (num / den) * 100 : null;
}
export function talkFirst(people, cols) {
  return cols.flatMap((c, ci) => people.filter((p) => !unset(p.inf) && p.st && c.id in p.st && p.st[c.id] < 1).map((p) => ({ p, c, w: p.inf * (2 - p.st[c.id]) * (cols.length - ci) })))
    .sort((a, b) => b.w - a.w).slice(0, 4);
}


// Stance over time: their overall stance at your last check against today's average across initiatives.
// Half a step or more either way counts as a change. A blank last check means there's nothing to compare yet.
export function shift(p) {
  const v = Object.values(p.st || {});
  if (unset(p.prev) || !v.length) return { label: "", d: null };
  const d = avg(p) - +p.prev;
  return { label: d >= 0.5 ? "Warming" : d <= -0.5 ? "Cooling" : "Holding", d };
}
