// Velocity and release forecast: log what each sprint committed, finished and had added mid-sprint,
// read a steady velocity from the last few sprints, and forecast when the rest of the backlog lands
// as a best, likely and worst case. Shared by the live tool and the MCP server.
import { noneYet } from "./checks.js";
export const VKEY = "velocity";
export const validV = (v) => Array.isArray(v?.sprints);
const day = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const SAMPLE = () => ({
  title: "Sample: online quotes team, last six sprints (made-up)",
  window: 3, weeks: 2, start: iso(Date.now() + 3 * day), useBacklog: true, remaining: 39,
  sprints: [
    { id: "v1", name: "Sprint 1", committed: 20, done: 13, added: 3 },
    { id: "v2", name: "Sprint 2", committed: 18, done: 15, added: 2 },
    { id: "v3", name: "Sprint 3", committed: 18, done: 17, added: 0 },
    { id: "v4", name: "Sprint 4", committed: 17, done: 14, added: 4 },
    { id: "v5", name: "Sprint 5", committed: 18, done: 18, added: 1 },
    { id: "v6", name: "Sprint 6", committed: 19, done: 12, added: 3 },
  ],
});
const num = (v) => Math.max(0, Number.isFinite(+v) ? +v : 0);
const mean = (a) => (a.length ? a.reduce((t, x) => t + x, 0) / a.length : 0);
// Sprints needed to burn `left` points at `pace` a sprint, or null when the pace can't finish it.
// More than 500 sprints counts as never: at that pace the plan needs rethinking, not a date.
const need = (left, pace) => { if (left <= 0) return 0; const n = pace > 0 ? Math.ceil(left / pace - 1e-9) : null; return n != null && n <= 500 ? n : null; };
// The date a forecast lands: the last day of that sprint, counting from the next sprint's start.
export function landsOn(start, weeks, n) {
  const t = Date.parse(start);
  if (!Number.isFinite(t) || !n) return ""; // no points left means no sprint to land in
  const w = Math.min(8, Math.max(1, Math.round(+weeks) || 2));
  return iso(t + (n * w * 7 - 1) * day);
}

// remaining: the backlog's points when the tool reads the backlog, otherwise the number typed in.
export function analyze(v, backlogPoints) {
  const all = v.sprints.filter((s) => s.committed !== "" || s.done !== "").map((s) => ({ ...s, committed: num(s.committed), done: num(s.done), added: num(s.added) }));
  const k = Math.min(all.length, Math.max(1, Math.round(+v.window) || 3));
  const win = all.slice(-k);
  const done = win.map((s) => s.done);
  const avg = mean(done), lo = done.length ? Math.min(...done) : 0, hi = done.length ? Math.max(...done) : 0;
  const sd = done.length > 1 ? Math.sqrt(mean(done.map((x) => (x - avg) ** 2))) : 0;
  const cv = avg ? sd / avg : 0;
  const committed = win.reduce((t, s) => t + s.committed, 0), finished = win.reduce((t, s) => t + s.done, 0);
  const kept = committed ? finished / committed : 0;
  const added = mean(win.map((s) => s.added));
  const half = Math.floor(all.length / 2);
  const early = mean(all.slice(0, half).map((s) => s.done)), late = mean(all.slice(half).map((s) => s.done));
  const trend = all.length < 4 || !early ? "Not enough history" : late > early * 1.1 ? "Rising" : late < early * 0.9 ? "Falling" : "Steady";
  const remaining = v.useBacklog && Number.isFinite(backlogPoints) ? backlogPoints : num(v.remaining);
  const best = need(remaining, hi), likely = need(remaining, avg), worst = need(remaining, lo);
  const growth = added > 0 ? need(remaining, avg - added) : likely;
  const fc = { best, likely, worst, growth };
  const dates = Object.fromEntries(Object.entries(fc).map(([n, s]) => [n, landsOn(v.start, v.weeks, s)]));
  const checks = [...noneYet(all.length, "Log a sprint first.", [
    ["Three or more sprints of history", all.length >= 3, all.length >= 3 ? `${all.length} sprints logged` : "A forecast from one or two sprints is a guess"],
    ["Velocity is steady", all.length >= 2 && cv <= 0.2, cv <= 0.2 ? `Finished points vary by about ${Math.round(cv * 100)}% sprint to sprint` : `Finished points swing about ${Math.round(cv * 100)}%, so lean on the worst case`],
    ["The team finishes what it commits", kept >= 0.8, `${Math.round(kept * 100)}% of committed points got done in the last ${k} sprint${k > 1 ? "s" : ""}`],
    ["Scope added mid-sprint is small", added <= avg * 0.15, added ? `About ${Math.round(added * 10) / 10} points a sprint get added after planning` : "Nothing gets added after planning"],
  ]),
    ["The rest of the backlog is sized", remaining > 0, remaining > 0 ? `${remaining} points left to forecast` : "Size the backlog to get a forecast"],
  ];
  return { sprints: all, window: k, avg, lo, hi, cv, kept, added, trend, remaining, forecast: fc, dates, checks, passed: checks.filter((c) => c[1]).length };
}

// Points nobody gave aren't zero points. Without them, the commitment and added-scope checks move to not_checked
// instead of reading as a fail or a pass. Takes what analyze returned and gives back the fields that change.
export function gaps(v, a) {
  if (!a.sprints.length) return {};
  const win = v.sprints.filter((s) => s.committed !== "" || s.done !== "").slice(-a.window), has = (k) => (s) => s[k] !== "" && s[k] != null;
  const com = win.filter(has("committed")), points = com.reduce((t, s) => t + num(s.committed), 0), KEEP = "The team finishes what it commits", ADD = "Scope added mid-sprint is small", not = [];
  let { checks, kept, added } = a;
  if (!points) { checks = checks.filter((c) => c[0] !== KEEP); kept = null; not.push(`${KEEP}: ${com.length ? "the committed points add up to 0" : "no committed points were given"}`); }
  else if (com.length < win.length) {
    kept = com.reduce((t, s) => t + num(s.done), 0) / points;
    checks = checks.map((c) => (c[0] === KEEP ? [KEEP, kept >= 0.8, `${Math.round(kept * 100)}% of committed points got done, counting the ${com.length} of the last ${win.length} sprints that had committed points`] : c));
  }
  if (!win.some(has("added"))) { checks = checks.filter((c) => c[0] !== ADD); added = null; not.push(`${ADD}: no added points were given`); }
  return { kept, added, checks, passed: checks.filter((c) => c[1]).length, ...(not.length ? { not_checked: not } : {}) };
}

// Points left after each future sprint at a given pace, for the release burndown.
export function burn(remaining, pace, n) {
  const out = [remaining];
  for (let i = 1; i <= n; i++) out.push(Math.max(0, remaining - pace * i));
  return out;
}
