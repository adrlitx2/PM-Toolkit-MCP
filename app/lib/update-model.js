// Stakeholder update: a monthly note for investors or leadership with the headline, wins and misses,
// key metrics against last period and target, risks, decisions needed and asks. Shared by the live
// tool and the MCP server.
import { status as kpiStatus } from "./kpi-model.js";
export const UKEY = "update";
export const validU = (v) => Array.isArray(v?.metrics) && Array.isArray(v?.wins) && Array.isArray(v?.asks);
export const AUDIENCE = ["Investors", "Leadership", "Board", "Team", "Customers"];
export const OVERALL = ["On track", "At risk", "Off track"];
export const LEVEL = ["Low", "Medium", "High"];
export const SAMPLE = () => ({
  title: "Sample: November update from a local moving company (made-up)",
  period: "November", audience: "Investors", overall: "On track", sender: "",
  headline: "Online quotes are live for apartments, and bookings are up for the third month running.",
  wins: [
    { id: "w1", text: "Instant online quotes went live for apartment moves" },
    { id: "w2", text: "Web leads now reach the CRM within a minute" },
  ],
  misses: [
    { id: "m1", text: "Photo quotes for full houses are still off by too much to launch" },
  ],
  metrics: [
    { id: "u1", kpiId: "k1", name: "Booked moves per week", unit: "", dir: "up", prev: 45, current: 49, target: 55, note: "" },
    { id: "u2", kpiId: "k3", name: "Median time to first reply", unit: "min", dir: "down", prev: 210, current: 190, target: 30, note: "Instant quotes should cut this in December" },
    { id: "u3", kpiId: "k4", name: "Five-star review rate", unit: "%", dir: "up", prev: 71, current: 74, target: 75, note: "" },
  ],
  risks: [
    { id: "r1", text: "A second dispatcher is out in January", level: "Medium", plan: "Cross-train the sales coordinator on the crew board" },
  ],
  decisions: [
    { id: "d1", decId: "d3", text: "Price the property manager portal per building or per move", by: "Founder", due: "" },
  ],
  asks: [
    { id: "a1", text: "Introductions to property managers with 50 or more units", who: "Anyone with real estate contacts" },
  ],
  next: [
    { id: "n1", text: "Open instant quotes to houses once accuracy holds for two weeks" },
  ],
});
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
const has = (s) => String(s || "").trim().length > 0;
// Change since last period, and whether it moved the right way.
export function metricRow(m) {
  const prev = +m.prev, cur = +m.current, tgt = +m.target;
  const okPrev = m.prev !== "" && Number.isFinite(prev), okCur = m.current !== "" && Number.isFinite(cur), okTgt = m.target !== "" && Number.isFinite(tgt);
  const delta = okPrev && okCur ? cur - prev : null;
  const better = delta == null || delta === 0 ? null : (m.dir === "down" ? delta < 0 : delta > 0);
  const hit = okCur && okTgt ? (m.dir === "down" ? cur <= tgt : cur >= tgt) : false;
  const share = okPrev && okCur && okTgt && tgt !== prev ? Math.max(0, Math.min(1, (cur - prev) / (tgt - prev))) : null;
  return { ...m, delta, better, hit, share, pct: okPrev && okCur && prev ? (delta / Math.abs(prev)) * 100 : null };
}
export function analyze(u) {
  const metrics = u.metrics.map(metricRow);
  const items = u.wins.length + u.misses.length + u.risks.length + u.decisions.length + u.asks.length + u.next.length;
  const checks = [
    ["Leads with the headline", words(u.headline) >= 6, words(u.headline) >= 6 ? "Readers get the point in one line" : "Write one sentence a busy reader could stop after"],
    ["Shares what went wrong too", u.misses.some((x) => has(x.text)), u.misses.some((x) => has(x.text)) ? "Readers trust updates that include the misses" : "Add at least one miss or lowlight, so the good news is believed"],
    ["Numbers show the trend", metrics.length > 0 && metrics.every((m) => m.delta != null), metrics.length ? (metrics.every((m) => m.delta != null) ? "Every metric has last period's number" : "Give each metric last period's number") : "Add two or three metrics"],
    ["Asks are specific", u.asks.length > 0 && u.asks.every((a) => words(a.text) >= 4 && has(a.who)), u.asks.length ? "Say what you need and who could help" : "Add one ask. Readers want to help and need to know how"],
    ["Decisions have an owner", u.decisions.every((d) => has(d.by)), u.decisions.length ? "Each open decision says who makes it" : "No decisions waiting"],
    ["Short enough to read in two minutes", items <= 14 && u.wins.length <= 5, items <= 14 ? `${items} items in all` : `${items} items. Cut to the ones that change what readers think or do`],
  ];
  const moved = metrics.filter((m) => m.better === true).length, slipped = metrics.filter((m) => m.better === false).length;
  return { metrics, checks, passed: checks.filter((c) => c[1]).length, moved, slipped, items };
}
// Metrics from the KPI dashboard, with the history's second-to-last point as last period.
export function fromKpi(k) {
  return (k?.metrics || []).map((m) => {
    const h = Array.isArray(m.history) ? m.history.filter((x) => Number.isFinite(+x)) : [];
    return { kpiId: m.id, name: m.name, unit: m.unit || "", dir: m.dir === "down" ? "down" : "up", prev: h.length > 1 ? +h[h.length - 2] : +m.baseline, current: +m.current, target: +m.target, note: "", state: kpiStatus(m).state };
  });
}
const nid = () => "x" + Math.random().toString(36).slice(2, 9);
// Pull from the KPI dashboard: add its metrics that aren't here yet and refresh the current number and target of those that are.
export function pullKpi(u, k) {
  const got = fromKpi(k), fresh = new Map(got.map((m) => [m.kpiId, m])), have = new Set(u.metrics.map((m) => m.kpiId).filter(Boolean));
  const add = got.filter((m) => !have.has(m.kpiId)).map(({ state, ...m }) => ({ id: nid(), ...m }));
  return { u: { ...u, metrics: [...u.metrics.map((m) => (m.kpiId && fresh.has(m.kpiId) ? { ...m, current: fresh.get(m.kpiId).current, target: fresh.get(m.kpiId).target } : m)), ...add] }, added: add.length };
}
// Decisions still open in the decision log, as "decisions coming up": the question and who owns it. The log has no decide-by date, so that stays yours.
export function fromDecisions(d) {
  return (d?.items || []).filter((x) => x.status === "proposed" && String(x.name || "").trim()).map((x) => ({ decId: x.id, text: x.name, by: x.owner || "", due: "" }));
}
// Pull from the decision log: add open decisions that aren't here yet (matched by link or by the same question), refresh linked
// ones, and drop linked ones the log now shows as decided or reversed, since they're no longer coming up.
export function pullDecisions(u, d) {
  const open = fromDecisions(d), byId = new Map(open.map((x) => [x.decId, x])), known = new Set((d?.items || []).map((x) => x.id));
  const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  const kept = u.decisions.flatMap((x) => {
    const link = x.decId || open.find((o) => same(o.text, x.text))?.decId;
    if (link && byId.has(link)) return [{ ...x, decId: link, text: byId.get(link).text, by: byId.get(link).by || x.by }];
    return x.decId && known.has(x.decId) ? [] : [x];
  });
  const have = new Set(kept.map((x) => x.decId).filter(Boolean));
  const add = open.filter((o) => !have.has(o.decId)).map((o) => ({ id: nid(), ...o }));
  return { u: { ...u, decisions: [...kept, ...add] }, added: add.length, dropped: u.decisions.length - kept.length };
}
const fmtN = (v) => (Number.isFinite(+v) ? Number(v).toLocaleString("en-US", { maximumFractionDigits: 1 }) : "–");
const unit = (m, v) => `${fmtN(v)}${m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : ""}`;
// Plain email text: subject line, then short sections, ready to paste.
export function emailText(u, a = analyze(u)) {
  const list = (arr, f) => arr.filter((x) => has(x.text)).map((x) => `- ${f(x)}`);
  const lines = [`Subject: ${u.period ? `${u.period} update` : "Monthly update"}: ${u.overall.toLowerCase()}`, "", u.headline, ""];
  const sec = (h, rows) => (rows.length ? [h, ...rows, ""] : []);
  return [...lines,
    ...sec("What went well", list(u.wins, (x) => x.text)),
    ...sec("What didn't", list(u.misses, (x) => x.text)),
    ...sec("Numbers", a.metrics.map((m) => `- ${m.name}: ${unit(m, m.current)}${m.delta != null ? ` (${m.delta > 0 ? "+" : ""}${fmtN(m.delta)} since last ${u.period ? "month" : "period"})` : ""}${Number.isFinite(+m.target) && m.target !== "" ? `, target ${unit(m, m.target)}` : ""}${m.note ? `. ${m.note}` : ""}`)),
    ...sec("Risks", list(u.risks, (x) => `${x.text} (${x.level.toLowerCase()})${x.plan ? `. Plan: ${x.plan}` : ""}`)),
    ...sec("Decisions coming up", list(u.decisions, (x) => `${x.text}${x.by ? `, ${x.by} decides` : ""}${x.due ? ` by ${x.due}` : ""}`)),
    ...sec("How you can help", list(u.asks, (x) => `${x.text}${x.who ? ` (${x.who})` : ""}`)),
    ...sec("Next month", list(u.next, (x) => x.text)),
    ...(u.sender ? [u.sender] : [])].join("\n").trim();
}
