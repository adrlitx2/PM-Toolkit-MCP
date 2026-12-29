// KPI data and status math, shared so the PRD and solution tree can send metrics here.
import { missingOf } from "./checks.js";
export const KKEY = "kpi";
export const validK = (v) => Array.isArray(v?.metrics);

const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const daysAhead = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

export const KSAMPLE = () => ({
  title: "Sample: sales and dispatch health (made-up numbers)",
  metrics: [
    { id: "k1", name: "Booked moves per week", unit: "", dir: "up", baseline: 40, target: 55, current: 49, start: daysAgo(45), due: daysAhead(45), owner: "Sales", history: [40, 41, 43, 42, 45, 47, 48, 49], weight: 5, north: true, source: "" },
    { id: "k2", name: "Web leads missing from CRM", unit: "%", dir: "down", baseline: 8, target: 0, current: 5, start: daysAgo(30), due: daysAhead(30), owner: "Product", history: [8, 8, 7, 6, 6, 5], weight: 3, north: false, source: "" },
    { id: "k3", name: "Median time to first reply", unit: "min", dir: "down", baseline: 240, target: 30, current: 190, start: daysAgo(60), due: daysAhead(10), owner: "Sales", history: [240, 235, 220, 210, 200, 195, 190], weight: 4, north: false, source: "" },
    { id: "k4", name: "Five-star review rate", unit: "%", dir: "up", baseline: 62, target: 75, current: 74, start: daysAgo(80), due: daysAhead(10), owner: "Operations", history: [62, 64, 66, 69, 71, 73, 74], weight: 2, north: false, source: "" },
  ],
  usage: USAMPLE(),
});

// Progress is how far from baseline to target you've come. Pace compares that with how much of the time window has gone.
// A blank baseline, target or current reading is missing, not zero: the metric waits as "Needs data".
export const KPI_IN = [["baseline", "baseline"], ["target", "target"], ["current", "current value"]];
export function status(m, today = new Date()) {
  const missing = missingOf(m, KPI_IN);
  if (missing.length) return { progress: NaN, elapsed: null, pace: null, state: "Needs data", health: NaN, missing };
  const span = (+m.target || 0) - (+m.baseline || 0);
  const progress = span === 0 ? 1 : ((+m.current || 0) - (+m.baseline || 0)) / span;
  const s = Date.parse(m.start), e = Date.parse(m.due);
  // Before its start date a metric has no pace yet, so it waits as "Not started" instead of reading as behind.
  if (Number.isFinite(s) && Number.isFinite(e) && e > s && today < s && progress < 1) return { progress, elapsed: 0, pace: null, state: "Not started", health: NaN, missing };
  const elapsed = Number.isFinite(s) && Number.isFinite(e) && e > s ? Math.max(0.02, Math.min(1, (today - s) / (e - s))) : null;
  const pace = elapsed == null ? null : progress / elapsed;
  let state;
  if (progress >= 1) state = "Hit";
  else if (pace == null) state = progress >= 0.5 ? "On track" : "No dates";
  else if (pace >= 0.9) state = "On track";
  else if (pace >= 0.6) state = "At risk";
  else state = "Off track";
  if (progress < 0) state = "Off track";
  const health = progress >= 1 ? 100 : pace == null ? Math.max(0, progress) * 100 : Math.max(0, Math.min(1, pace)) * 100;
  return { progress, elapsed, pace, state, health, missing };
}
// Weighted health of the metrics that have their numbers and have started. A blank weight counts as 1, as it always has.
export function overall(metrics) {
  const ok = metrics.filter((m) => !Number.isNaN(status(m).health));
  const w = ok.reduce((a, m) => a + (+m.weight || 1), 0) || 1;
  return ok.reduce((a, m) => a + status(m).health * (+m.weight || 1), 0) / w;
}

// Feature usage: daily use counts by feature. Compares the latest period with the one before, shows each
// feature's share of all uses and its trend, and flags features that almost nobody touches.
export const USAGE_DEF = () => ({ period: 7, floor: 3, rows: [] });
const sampleUsage = () => {
  const feats = [["Instant quote", 140, 1.04], ["Photo quote", 60, 1.12], ["Crew arrival texts", 90, 0.99], ["Online booking", 75, 1.02], ["Move checklist", 6, 0.9], ["Referral link", 3, 1]];
  const rows = [];
  for (let d = 13; d >= 0; d--) for (const [f, base, g] of feats) rows.push([daysAgo(d), f, Math.max(0, Math.round(base * Math.pow(g, (13 - d) / 7) * (1 + 0.08 * Math.sin(d * 1.7 + f.length))))]);
  return rows;
};
export const USAMPLE = () => ({ period: 7, floor: 3, rows: sampleUsage() });
// Read pasted rows of date, feature, count (in any column order, with or without a header; commas or tabs).
export function parseUsage(text) {
  const out = [], bad = [];
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const [i, l] of lines.entries()) {
    const cells = l.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((c) => c.trim().replace(/^"|"$/g, ""));
    const date = cells.find((c) => /^\d{4}-\d{2}-\d{2}$/.test(c));
    const num = cells.find((c) => c !== date && /^-?\d+(\.\d+)?$/.test(c.replace(/[, ]/g, "")));
    const name = cells.find((c) => c !== date && c !== num && c);
    if (date && num != null && name) out.push([date, name.slice(0, 80), Math.max(0, +num.replace(/[, ]/g, ""))]);
    else if (i > 0 || date) bad.push(i + 1);
  }
  return { rows: out, bad };
}
export function usageOf(u) {
  const per = Math.max(1, Math.min(90, Math.round(+u?.period || 7))), floor = Math.max(0, +u?.floor || 0);
  const rows = (u?.rows || []).filter((r) => Array.isArray(r) && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && r[1] && Number.isFinite(+r[2]));
  if (!rows.length) return { per, floor, features: [], total: 0, prevTotal: 0, last: "", barely: [] };
  const last = rows.reduce((m, r) => (r[0] > m ? r[0] : m), rows[0][0]);
  const dayN = (d) => Math.round((Date.parse(last) - Date.parse(d)) / 864e5);
  const by = new Map();
  for (const [d, f, n] of rows) {
    const k = dayN(d); if (k < 0) continue;
    if (!by.has(f)) by.set(f, { name: f, now: 0, prev: 0, daily: {} });
    const x = by.get(f);
    if (k < per) x.now += +n; else if (k < per * 2) x.prev += +n;
    if (k < 28) x.daily[k] = (x.daily[k] || 0) + +n;
  }
  const total = [...by.values()].reduce((t, x) => t + x.now, 0), prevTotal = [...by.values()].reduce((t, x) => t + x.prev, 0);
  const features = [...by.values()].map((x) => {
    const share = total ? (x.now / total) * 100 : 0;
    const change = x.prev ? ((x.now - x.prev) / x.prev) * 100 : null;
    const trend = change == null ? (x.now ? "New" : "None") : change >= 10 ? "Growing" : change <= -10 ? "Falling" : "Steady";
    const spark = Array.from({ length: Math.min(28, per * 2) }, (_, i) => x.daily[Math.min(28, per * 2) - 1 - i] || 0);
    return { name: x.name, now: x.now, prev: x.prev, share, change, trend, spark, barely: !x.now || share < floor };
  }).sort((a, b) => b.now - a.now);
  return { per, floor, features, total, prevTotal, last, barely: features.filter((f) => f.barely) };
}
