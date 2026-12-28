// Data readiness and edge cases: before building on a model, check whether the data it learns from or reads is
// there, current and allowed, how often the odd cases come up and how many examples that takes.
import { analyzeWith, validItems, weighted, r1 } from "./guided-model.js";
export const DKEY = "dataready";
export const validD = validItems;
export const ITEM = ["data source", "data sources"];
export const FIELDS = [
  { id: "data_coverage", label: "Coverage", type: "scale", ask: "How much of the real work does your data cover?", help: "Past examples of the everyday cases and the odd ones, with what the right outcome was.", why: "Counts 40% of readiness, and sets the cold-start risk: high at 2 or less.", labels: ["No data yet", "A few examples", "The common cases", "Most cases", "Everything, odd cases too"] },
  { id: "data_freshness", label: "Freshness", type: "scale", ask: "How current is it?", help: "Does the model see today's prices, rules and records, or a copy from months ago?", why: "Counts 25%. Stale data gives confident answers that are out of date.", labels: ["Old or never updated", "Updated now and then", "Updated monthly", "Updated daily", "Synced in real time"] },
  { id: "privacy_sensitivity", label: "Sensitivity", type: "scale", ask: "How sensitive is it?", help: "Public facts, or personal, health or financial details with rules on who may use them.", why: "Counts 20%, the other way round: more sensitive data is harder to use and needs sign-off.", labels: ["Public", "Internal", "Customer details", "Personal and private", "Regulated (health, finance)"] },
  { id: "edge_case_frequency", label: "Odd cases", type: "scale", ask: "How often do odd cases come up?", help: "Requests that don't fit the usual pattern. 1 is under 1 in 100, 5 is more than 1 in 5.", why: "Counts 15%, the other way round, and sets how many examples you need to see 30 odd cases.", labels: ["Rare, under 1%", "About 1 in 30", "About 1 in 12", "About 1 in 7", "More than 1 in 5"] },
];
// The share of cases that are odd, at the middle of each rating's range, for the example count.
const RATE = [0, 0.005, 0.03, 0.08, 0.15, 0.25];
export const SETTINGS = [
  { id: "w_cov", label: "Weight: coverage", def: 0.4, min: 0, max: 1, step: 0.05 },
  { id: "w_fresh", label: "Weight: freshness", def: 0.25, min: 0, max: 1, step: 0.05 },
  { id: "w_priv", label: "Weight: low sensitivity", def: 0.2, min: 0, max: 1, step: 0.05 },
  { id: "w_edge", label: "Weight: few odd cases", def: 0.15, min: 0, max: 1, step: 0.05 },
  { id: "ready_from", label: "Ready from this score", def: 70, min: 0, max: 100, step: 1 },
  { id: "gaps_from", label: "Ready with gaps from this score", def: 50, min: 0, max: 100, step: 1 },
  { id: "edge_seen", label: "Odd cases to see before you trust it", def: 30, min: 1, max: 1000, step: 1 },
];
export function run(it, S) {
  const cov = +it.data_coverage, fr = +it.data_freshness, pv = +it.privacy_sensitivity, ed = +it.edge_case_frequency;
  const score = r1(weighted([[cov, S.w_cov], [fr, S.w_fresh], [6 - pv, S.w_priv], [6 - ed, S.w_edge]]));
  const cold = cov <= 2 ? "High" : cov === 3 ? "Medium" : "Low";
  const minRows = Math.ceil(S.edge_seen / RATE[ed]);
  const flags = [];
  if (cov <= 2) flags.push("Collect and mark more past examples, odd cases included, before you build.");
  if (fr <= 2) flags.push("Set up a regular sync, so answers don't come from old data.");
  if (pv >= 4) flags.push("Get sign-off on using this data, and mask personal details before the model sees them.");
  if (ed >= 4) flags.push("Write down how each common odd case should be handled, so they can be tested.");
  const verdict = score >= S.ready_from && cov >= 3 ? "Ready" : score >= S.gaps_from ? "Ready with gaps" : "Not ready";
  return { score, scoreMax: 100, scoreLabel: "Readiness", verdict, tone: verdict === "Ready" ? "good" : verdict === "Not ready" ? "bad" : "warn", cold, minRows,
    why: `${cold} cold-start risk. You'd need about ${minRows.toLocaleString("en-US")} examples to see ${S.edge_seen} odd cases.`,
    facts: [["Readiness", `${score} of 100`], ["Cold-start risk", cold], ["Examples to start with", `About ${minRows.toLocaleString("en-US")}`], ["To fix first", flags.length ? String(flags.length) : "Nothing"]], flags };
}
export function summary(rows) {
  const done = rows.filter((r) => r.ready);
  if (!done.length) return "Answer the questions for a data source to see whether it's ready.";
  const by = (v) => done.filter((r) => r.verdict === v).length;
  return `${done.length} data source${done.length > 1 ? "s" : ""} checked: ${by("Ready")} ready, ${by("Ready with gaps")} ready with gaps and ${by("Not ready")} not ready.`;
}
// Readiness as the AI use-case picker's "Data is ready" rating, 1 to 5.
export const toPickerRating = (score) => Math.max(1, Math.min(5, Math.round(score / 20)));
export const HOW = [
  "Rate the data on coverage, freshness, sensitivity and how often odd cases come up, each from 1 to 5. Readiness is their weighted average on a 0 to 100 scale, with sensitivity and odd cases counted the other way round, since more of either makes the data harder to use.",
  "Cold-start risk follows coverage: high at 2 or less, medium at 3, low at 4 or 5. The example count is how many rows you'd need to see about 30 odd cases, at the middle of the rate each rating stands for.",
  "The weights and cutoffs are starting points, not standards. Change them to fit your team.",
];
export const MATH = ["Readiness = (coverage × 0.40 + freshness × 0.25 + (6 − sensitivity) × 0.20 + (6 − odd cases) × 0.15) ÷ total weight × 20", "Cold-start risk: high if coverage ≤ 2, medium if 3, low if 4 or 5", "Examples to start with = 30 ÷ share of odd cases (0.5%, 3%, 8%, 15% or 25%)", "Ready from 70 with coverage 3+, ready with gaps from 50"];
export const SAMPLE = () => ({
  title: "Sample: data behind a moving company's AI ideas (made-up)",
  settings: {},
  items: [
    { id: "d1", name: "Past quotes and final invoices", data_coverage: 4, data_freshness: 4, privacy_sensitivity: 3, edge_case_frequency: 2 },
    { id: "d2", name: "Customer emails asking for quotes", data_coverage: 3, data_freshness: 3, privacy_sensitivity: 4, edge_case_frequency: 3 },
    { id: "d3", name: "Inventory photos from past moves", data_coverage: 2, data_freshness: 2, privacy_sensitivity: 4, edge_case_frequency: 4 },
    { id: "d4", name: "Crew schedules and job times", data_coverage: 4, data_freshness: 5, privacy_sensitivity: 2, edge_case_frequency: 3 },
  ],
});
export const analyze = (s) => analyzeWith({ FIELDS, SETTINGS, run, summary }, s);
