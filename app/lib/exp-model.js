// Experiment planner: a hypothesis, a sample size worked out from baseline and the smallest lift worth finding,
// how many days that takes at your traffic, and a two-proportion test on the results.
import { noneYet, missingOf } from "./checks.js";
export const XKEY = "experiments";
export const validX = (v) => Array.isArray(v?.items);
export const STATUS = [["planned", "Planned"], ["running", "Running"], ["done", "Finished"]];
export const CONF = [[90, "90%"], [95, "95%"], [99, "99%"]];
export const POWER = [[80, "80%"], [90, "90%"]];
const day = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

export const SAMPLE = () => ({
  title: "Sample: tests for a local moving company (made-up numbers)",
  items: [
    { id: "x1", name: "Show a price range on the first screen", change: "showing a price range on the first screen of the quote form", who: "visitors who start a quote", result: "finish the form more often",
      metricId: "", metric: "Quote form completion", baseline: 7, mde: 20, traffic: 600, conf: 95, power: 80, status: "done", start: iso(Date.now() - 30 * day), initId: "s1", nA: 6200, cA: 434, nB: 6150, cB: 520 },
    { id: "x2", name: "One invoice for office moves", change: "offering a single invoice for the whole office move", who: "office managers getting a quote", result: "book more often", metricId: "", metric: "Office quote to booking rate",
      baseline: 20, mde: 20, traffic: 150, conf: 95, power: 80, status: "running", start: iso(Date.now() - 9 * day), initId: "s2", nA: 600, cA: 118, nB: 610, cB: 140 },
    { id: "x3", name: "Text the crew's arrival time", change: "texting customers when the crew is 20 minutes away", who: "booked customers", result: "leave five-star reviews more often", metricId: "k4", metric: "",
      baseline: 62, mde: 5, traffic: 60, conf: 95, power: 80, status: "planned", start: "", initId: "s5", nA: 0, cA: 0, nB: 0, cB: 0 },
  ],
});

// Standard normal helpers: the CDF from an erf approximation and the inverse from Acklam's rational approximation.
export function cdf(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2); return z >= 0 ? (1 + y) / 2 : (1 - y) / 2; }
export function inv(p) {
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
  const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const lo = 0.02425;
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - lo) return -inv(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Visitors needed in each arm to detect a relative lift of mde% on a baseline of baseline%, two-sided.
export function sampleSize(x) {
  const p1 = Math.min(0.99, Math.max(0.001, (+x.baseline || 0) / 100)), p2 = Math.min(0.999, p1 * (1 + (+x.mde || 0) / 100));
  if (p2 <= p1) return Infinity;
  const za = inv(1 - (1 - (+x.conf || 95) / 100) / 2), zb = inv((+x.power || 80) / 100), pb = (p1 + p2) / 2;
  return Math.ceil((za * Math.sqrt(2 * pb * (1 - pb)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2);
}
const PLAN_IN = [["baseline", "baseline rate"], ["mde", "smallest lift worth finding"], ["traffic", "daily visitors"]];
export function plan(x) {
  // A blank baseline, lift or traffic is missing, not zero: there's no sample size to work out yet.
  const missing = missingOf(x, PLAN_IN);
  if (missing.length) return { n: "", days: "", weeks: "", missing };
  const n = sampleSize(x), traffic = +x.traffic || 0;
  const days = traffic > 0 && Number.isFinite(n) ? Math.ceil((2 * n) / traffic) : Infinity;
  return { n, days, weeks: Number.isFinite(days) ? Math.max(1, Math.ceil(days / 7)) : Infinity, missing };
}
export function result(x) {
  const nA = +x.nA || 0, nB = +x.nB || 0, cA = +x.cA || 0, cB = +x.cB || 0;
  if (!nA || !nB) return null;
  const pA = cA / nA, pB = cB / nB, pool = (cA + cB) / (nA + nB);
  const se0 = Math.sqrt(pool * (1 - pool) * (1 / nA + 1 / nB)), z = se0 ? (pB - pA) / se0 : 0, pval = 2 * (1 - cdf(Math.abs(z)));
  const se = Math.sqrt((pA * (1 - pA)) / nA + (pB * (1 - pB)) / nB), zc = inv(1 - (1 - (+x.conf || 95) / 100) / 2);
  const lift = pA ? (pB - pA) / pA : 0, lo = pA ? (pB - pA - zc * se) / pA : 0, hi = pA ? (pB - pA + zc * se) / pA : 0;
  return { pA, pB, lift, lo, hi, pval, sig: pval < 1 - (+x.conf || 95) / 100 };
}
export function verdict(x, p = plan(x), r = result(x)) {
  if (!r) return { key: "none", label: x.status === "planned" ? "Not started" : "No results yet", tone: "mute" };
  const got = Math.min(+x.nA || 0, +x.nB || 0), share = Number.isFinite(p.n) ? got / p.n : 0;
  if (share < 1) return { key: "short", label: x.status === "done" ? "Called before its sample" : `${Math.round(share * 100)}% of the sample`, tone: x.status === "done" ? "warn" : "mute", share };
  if (!r.sig) return { key: "flat", label: "No clear difference", tone: "mute", share };
  return r.lift > 0 ? { key: "win", label: "The change wins", tone: "good", share } : { key: "lose", label: "The change loses", tone: "warn", share };
}

export function analyze(s) {
  const items = s.items.map((x) => { const p = plan(x), r = result(x); return { ...x, p, r, v: verdict(x, p, r) }; });
  const vague = items.filter((x) => ![x.change, x.who, x.result].every((t) => String(t || "").trim()));
  const nometric = items.filter((x) => !x.metricId && !String(x.metric || "").trim());
  const slow = items.filter((x) => x.p.days > 56);
  const early = items.filter((x) => x.v.key === "short" && x.status === "done");
  const checks = noneYet(items.length, "Add an experiment first.", [
    ["Every hypothesis names a change, who and a result", !vague.length, vague.length ? `${vague.map((x) => `“${x.name}”`).join(", ")} ${vague.length > 1 ? "are" : "is"} missing a part` : "Each one says what changes, for whom, and what should happen"],
    ["Every test tracks one metric", !nometric.length, nometric.length ? `Pick a metric for ${nometric.map((x) => `“${x.name}”`).join(", ")}` : "Each test has its success metric named up front"],
    ["Every test has its numbers to plan with", !items.some((x) => x.p.missing.length), items.some((x) => x.p.missing.length) ? items.filter((x) => x.p.missing.length).map((x) => `Add the ${x.p.missing.join(", ")} for “${x.name}”`).join("; ") : "Each test has a baseline, a lift worth finding and its traffic"],
    ["Every test can finish in eight weeks", !slow.length, slow.length ? `${slow.map((x) => `“${x.name}”`).join(", ")} would take ${slow.map((x) => (Number.isFinite(x.p.weeks) ? `${x.p.weeks} weeks` : "forever")).join(", ")}. Test a bigger change or a busier step` : "Nothing waits more than two months for an answer"],
    ["No result called before its sample", !early.length, early.length ? `${early.map((x) => `“${x.name}”`).join(", ")} stopped short, so the result may be noise` : "Every finished test reached its planned sample"],
    ["Running tests have a start date", items.every((x) => x.status === "planned" || String(x.start || "").trim()), items.some((x) => x.status !== "planned" && !String(x.start || "").trim()) ? "Add a start date, so the days to a full sample can be counted" : "Every live test says when it started"],
  ]);
  return { items, checks, wins: items.filter((x) => x.v.key === "win").length, running: items.filter((x) => x.status === "running").length };
}
