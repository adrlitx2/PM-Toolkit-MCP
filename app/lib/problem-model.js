// Problem statements: who, what they need, why, and how we'd know. Scored for strength (how painful
// and how proven) and checked for quality before anyone proposes a solution.
import { missingOf } from "./checks.js";
export const PSKEY = "problems";
export const validPS = (v) => Array.isArray(v?.items);
export const SAMPLE = () => ({
  title: "Sample: problems a local moving company could solve (made-up)",
  items: [
    { id: "q1", who: "People booking a local move online", need: "get a firm price within minutes", when: "right after they send a quote request from our website", why: "they book whoever replies first, and most of our web leads wait hours for a quote", today: "they ask two or three other movers and book whoever answers first", source: "Web lead log and sales call notes", status: "Validated", metric: "Quote-to-booking rate, from 22% to 30%", idea: "an instant online quote", size: 4, sev: 5, ev: 4, fit: 5 },
    { id: "q2", who: "Our dispatchers", need: "see every crew's day in one place", when: "when a job runs long or a crew calls in sick", why: "they piece the day together from three spreadsheets and catch double bookings late", today: "they call each crew lead and update three spreadsheets by hand", source: "Interviews with both dispatchers", status: "Researching", metric: "Double bookings per month, from 4 to 0", idea: "a shared crew board", size: 2, sev: 4, ev: 3, fit: 3 },
    { id: "q3", who: "Customers", need: "an app that tracks the truck", when: "", why: "", today: "", source: "", status: "New", metric: "", idea: "", size: 3, sev: 2, ev: 2, fit: 3 },
  ],
});
// Where each problem stands. A working list moves from a hunch to a fix.
export const STATUS = ["New", "Researching", "Validated", "Solving", "Parked"];
export const statusOf = (p) => (STATUS.includes(p.status) ? p.status : "New");
export const SOLUTION = /\b(app|apps|button|feature|dashboard|platform|software|plugin|integration|chatbot|portal|ai)\b|\b(build|add|launch|ship|integrate|automate)\s/i;
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
export function checks(p) {
  return [
    ["Names who it's for", words(p.who) >= 2],
    ["States a need, not a solution", words(p.need) >= 2 && !SOLUTION.test(p.need)],
    ["Says why it matters", words(p.why) >= 5],
    ["Rests on some evidence", +p.ev >= 3],
    ["Has a number to beat", words(p.metric) >= 2 && /\d/.test(p.metric)],
  ];
}
const n = (v) => (Math.max(1, Math.min(5, +v || 1)) - 1) / 4;
export function analyze(p) {
  const c = checks(p), passed = c.filter((x) => x[1]).length;
  // Blank ratings are missing, not a guess: the problem waits as "Needs data" with no strength.
  const missing = missingOf(p, [["size", "how many it affects"], ["sev", "how bad it is"], ["ev", "evidence"], ["fit", "fit"]]);
  if (missing.length) return { ...p, checks: c, passed, ready: false, strength: "", pain: "", zone: "Needs data", missing };
  const strength = (n(p.size) * 0.3 + n(p.sev) * 0.3 + n(p.ev) * 0.25 + n(p.fit) * 0.15) * 100;
  const pain = (n(p.size) + n(p.sev)) / 2;
  const zone = pain >= 0.5 ? (n(p.ev) >= 0.5 ? "Solve now" : "Research first") : (n(p.ev) >= 0.5 ? "Keep an eye on" : "Park it");
  return { ...p, checks: c, passed, ready: passed === c.length, strength, pain, zone, missing };
}
const lc = (s) => String(s || "").trim().replace(/^./, (c) => c.toLowerCase());
const end = (s) => String(s || "").trim().replace(/[.!?]+$/, "");
// A need written as a thing ("an app that...") rather than an action reads as "need X", not "need a way to X".
const isThing = (s) => /^(a|an|the|some|more|better)\b/i.test(String(s || "").trim());
export function statement(p) {
  const need = end(lc(p.need)) || "[need]";
  const one = /^(a|an|one|each|every)\s/i.test(String(p.who || "").trim());
  const when = end(lc(p.when));
  return `${end(p.who) || "[Who]"} need${one ? "s" : ""} ${isThing(p.need) ? "" : "a way to "}${need}${when ? (/^(when|after|before|while|during|right|as|if|every|each|on|at|in)\b/i.test(when) ? " " : " when ") + when : ""} because ${end(lc(p.why)) || "[why]"}.`;
}
// What they do about it now. A painful workaround is some of the best evidence a problem is real.
export function workaround(p) { const t = end(lc(p.today)); return t ? `Today, ${t}.` : ""; }
export function hmw(p) { return `How might we ${isThing(p.need) ? "give" : "help"} ${end(lc(p.who)) || "[who]"} ${end(lc(p.need)) || "[need]"}?`; }
export function hypothesis(p) { return `If we build ${end(p.idea) || "[idea]"}, then ${end(lc(p.who)) || "[who]"} will ${isThing(p.need) ? "have" : "be able to"} ${end(lc(p.need)) || "[need]"}. We'll know it worked when ${end(lc(p.metric)) || "[metric]"} improves.`; }
// Older saved copies of the sample had metrics with no number. Update those exact lines only.
const OLD_METRIC = { "Quote-to-booking rate": "q1", "Double bookings per month": "q2" };
export function fillMetrics(k) {
  const base = Object.fromEntries(SAMPLE().items.map((p) => [p.id, p]));
  let changed = false;
  const items = k.items.map((p) => {
    let q = OLD_METRIC[p.metric] === p.id ? ((changed = true), { ...p, metric: base[p.id].metric }) : p;
    // Sample rows saved before the context fields existed get them once, only while untouched.
    const b = base[q.id];
    if (b && q.when === undefined && q.today === undefined && q.who === b.who && q.need === b.need) { changed = true; q = { ...q, when: b.when, today: b.today, source: b.source, status: b.status }; }
    return q;
  });
  return changed ? { ...k, items } : k;
}
