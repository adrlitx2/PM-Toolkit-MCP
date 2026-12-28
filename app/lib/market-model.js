// Market sizing, built bottom-up: customers in each segment × what one is worth a year gives TAM,
// the share you can serve gives SAM, and the share you can realistically win gives SOM.
// Segments are also ranked on a weighted score so you know where to start. Feature ROI reads this.
import { noneYet } from "./checks.js";
export const MKEY = "market";
export const validM = (v) => Array.isArray(v?.items) && v?.weights && typeof v.weights === "object";

export const CRIT = [
  { k: "size", label: "Size you can win", hint: "Set by the numbers: the segment's share of what you can win" },
  { k: "growth", label: "Growing", hint: "The segment is getting bigger, not shrinking" },
  { k: "access", label: "Easy to reach", hint: "You know where these buyers are and can get in front of them cheaply" },
  { k: "fit", label: "Fits what you sell", hint: "What you offer today solves their problem without a big rebuild" },
];
export const DEFAULT_W = { size: 35, growth: 20, access: 25, fit: 20 };
export const MAX_WIN = 15; // percent of a serviceable segment won in the horizon before it reads as aggressive

export const SAMPLE = () => ({
  title: "Sample: a moving company's market in one metro area (made-up)",
  years: 3, topDown: 200000000,
  weights: { ...DEFAULT_W },
  items: [
    { id: "m1", name: "Local household moves", customers: 85000, value: 1400, serve: 60, win: 3, growth: 3, access: 4, fit: 5, source: "Households that move a year × share that hire movers" },
    { id: "m2", name: "Long-distance household moves", customers: 12000, value: 5500, serve: 100, win: 2, growth: 3, access: 3, fit: 3, source: "Out-of-area moves a year from the county's figures" },
    { id: "m3", name: "Property managers", customers: 2500, value: 18000, serve: 70, win: 4, growth: 4, access: 3, fit: 4, source: "Licensed property management firms in the area" },
    { id: "m4", name: "Office moves", customers: 4000, value: 9000, serve: 60, win: 3, growth: 2, access: 2, fit: 3, source: "Businesses that relocate a year" },
    { id: "m5", name: "Senior moves", customers: 6000, value: 2200, serve: 60, win: 5, growth: 5, access: 3, fit: 4, source: "" },
  ],
});

const n5 = (v) => Math.max(1, Math.min(5, +v || 1));
const blank = (v) => v === "" || v == null || typeof v === "boolean" || !Number.isFinite(+v);
const pct = (v) => Math.max(0, Math.min(100, +v || 0)) / 100;
// Revenue climbs toward the full SOM over the horizon, slower at first.
export const ramp = (years) => Array.from({ length: Math.max(1, +years || 3) }, (_, k) => Math.pow((k + 1) / Math.max(1, +years || 3), 1.4));

export function analyze(s) {
  const base = s.items.map((it) => {
    // A blank count, price or share isn't zero: the segment is marked "Needs data" and sorted last.
    const missing = [["customers", "customer count"], ["value", "value per customer a year"], ["serve", "share you can serve"], ["win", "share you plan to win"], ["growth", "growth rating"], ["access", "access rating"], ["fit", "fit rating"]].filter(([k]) => blank(it[k])).map(([, l]) => l);
    const customers = Math.max(0, +it.customers || 0), value = Math.max(0, +it.value || 0);
    const tam = customers * value, samN = customers * pct(it.serve), sam = samN * value, somN = samN * pct(it.win), som = somN * value;
    return { ...it, customers, value, tam, samN, sam, somN, som, growth: blank(it.growth) ? "" : n5(it.growth), access: blank(it.access) ? "" : n5(it.access), fit: blank(it.fit) ? "" : n5(it.fit), missing, ...(missing.length ? { status: "Needs data" } : {}) };
  });
  const maxSom = Math.max(1, ...base.map((i) => i.som));
  const w = s.weights, wsum = CRIT.reduce((t, c) => t + (+w[c.k] || 0), 0) || 1;
  const items = base.map((i) => {
    const r = { size: i.som / maxSom, growth: (i.growth - 1) / 4, access: (i.access - 1) / 4, fit: (i.fit - 1) / 4 };
    return { ...i, score: i.missing.length ? "" : (CRIT.reduce((t, c) => t + r[c.k] * (+w[c.k] || 0), 0) / wsum) * 100 };
  }).sort((a, b) => !!a.missing.length - !!b.missing.length || (+b.score || 0) - (+a.score || 0));
  const sum = (k) => items.reduce((t, i) => t + i[k], 0);
  const tam = sum("tam"), sam = sum("sam"), som = sum("som"), samN = sum("samN"), somN = sum("somN");
  const years = Math.max(1, +s.years || 3);
  const byYear = ramp(years).map((f) => som * f);
  const top = items.filter((i) => !i.missing.length).sort((a, b) => b.som - a.som)[0];
  const topShare = som ? (top?.som || 0) / som : 0;
  const hot = items.filter((i) => +i.win > MAX_WIN);
  const td = +s.topDown || 0, ratio = td && tam ? tam / td : 0;
  const gaps = items.filter((i) => i.missing.length);
  const checks = noneYet(items.length, "Add a segment first.", [
    ["Every segment has its numbers", !gaps.length, gaps.length ? `Add ${gaps.map((i) => `the ${i.missing.join(", ")} for “${i.name}”`).join("; ")}. Until then it counts as zero and sits last` : "Each segment has a count, a value and both shares"],
    ["Every count has a source", items.length > 0 && items.every((i) => (i.source || "").trim()),
      items.some((i) => !(i.source || "").trim()) ? `Say where the customer count for ${items.filter((i) => !(i.source || "").trim()).map((i) => `“${i.name}”`).join(", ")} comes from` : "Each segment says where its customer count comes from"],
    ["The share you plan to win is realistic", !hot.length,
      hot.length ? `${hot.map((i) => `“${i.name}”`).join(", ")} plans to win more than ${MAX_WIN}% in ${years} years, which few teams manage` : `No segment plans to win more than ${MAX_WIN}% of what you can serve`],
    ["No one segment carries the plan", topShare <= 0.6,
      topShare > 0.6 ? `“${top.name}” is ${Math.round(topShare * 100)}% of what you can win. If it slips, the plan does too` : "What you can win is spread across segments"],
    ["Top-down agrees with bottom-up", !!td && ratio >= 0.5 && ratio <= 2,
      !td ? "Add a top-down figure, like an industry report's market size, to check the bottom-up total against" : ratio < 0.5 || ratio > 2 ? `The bottom-up total is ${ratio > 1 ? `${ratio.toFixed(1)}× the` : `${(1 / ratio).toFixed(1)}× smaller than the`} top-down figure. Check the customer counts and the value of one customer` : "The two totals are within 2× of each other"],
    ["Every segment has a value per customer", items.length > 0 && items.every((i) => +i.value > 0), items.some((i) => !(+i.value > 0)) ? "Add what a customer spends in a year, or the segment counts for nothing" : "Each segment says what a customer is worth"],
  ]);
  return { items, tam, sam, som, samN, somN, years, byYear, top, topShare, checks, best: items[0], td, ratio };
}
// For Feature ROI: the yearly revenue you can win and the customers you can serve in each segment.
export const segments = (s) => analyze(s).items.map((i) => ({ id: i.id, name: i.name, samN: i.samN, somN: i.somN, som: i.som }));
