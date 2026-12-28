// Pricing: a Van Westendorp price-sensitivity survey gives the range buyers accept, and a Good, Better,
// Best tier plan is checked against it. The blended price can set a segment's yearly value in market sizing.
import { unset } from "./checks.js";
export const PRKEY = "pricing";
export const validPr = (v) => typeof v?.survey === "string" && Array.isArray(v?.tiers);

// Made-up answers from 32 property managers about a monthly portal subscription, in dollars:
// too cheap to trust, a bargain, getting expensive, too expensive to consider.
const ANSWERS = [
  [40, 90, 220, 350], [50, 100, 250, 400], [30, 80, 180, 300], [60, 120, 280, 450], [45, 95, 230, 380], [50, 110, 260, 420],
  [35, 75, 200, 320], [70, 140, 300, 500], [40, 85, 210, 340], [55, 115, 270, 430], [25, 70, 170, 280], [60, 130, 290, 480],
  [45, 100, 240, 390], [50, 105, 250, 410], [40, 90, 200, 330], [65, 125, 300, 460], [30, 80, 190, 310], [55, 110, 260, 400],
  [45, 95, 220, 360], [50, 100, 240, 390], [35, 85, 210, 350], [75, 150, 320, 520], [40, 90, 230, 370], [60, 120, 270, 440],
  [50, 100, 250, 400], [45, 90, 220, 360], [55, 115, 280, 450], [30, 75, 180, 290], [50, 105, 240, 380], [40, 95, 230, 370],
  [65, 130, 290, 470], [45, 100, 250, 400],
];
export const SAMPLE = () => ({
  title: "Sample: pricing a portal for property managers, per month (made-up survey)",
  survey: ANSWERS.map((r) => r.join(", ")).join("\n"),
  tiers: [
    { id: "t1", name: "Starter", price: 99, mix: 45, has: "Book and track moves, one property" },
    { id: "t2", name: "Pro", price: 199, mix: 40, has: "Up to 25 properties, tenant move-in scheduling, invoices" },
    { id: "t3", name: "Portfolio", price: 449, mix: 15, has: "Unlimited properties, dedicated coordinator, damage claims desk" },
  ],
});

export function parse(text) {
  const rows = [], bad = [];
  String(text || "").split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l, i) => {
    const n = l.split(/[,;\t ]+/).map((x) => +x.replace(/[$€£]/g, "")).filter((x) => Number.isFinite(x));
    if (n.length === 4 && n[0] < n[1] && n[1] < n[2] && n[2] < n[3] && n[0] >= 0) rows.push(n); else bad.push(i + 1);
  });
  return { rows, bad };
}
// The share of answers on each side of a price, for the four questions.
function curves(rows, prices) {
  const N = rows.length || 1, share = (f) => prices.map((p) => rows.filter((r) => f(r, p)).length / N);
  return {
    tooCheap: share((r, p) => r[0] >= p), cheap: share((r, p) => r[1] >= p),
    exp: share((r, p) => r[2] <= p), tooExp: share((r, p) => r[3] <= p),
  };
}
// Where two curves cross, found on a fine grid of prices.
function cross(prices, a, b) {
  for (let i = 1; i < prices.length; i++) {
    const d0 = a[i - 1] - b[i - 1], d1 = a[i] - b[i];
    if (d0 === 0) return prices[i - 1];
    if (Math.sign(d0) !== Math.sign(d1)) return prices[i - 1] + (prices[i] - prices[i - 1]) * (d0 / (d0 - d1));
  }
  return null;
}
export function analyze(s) {
  const { rows, bad } = parse(s.survey);
  const lo = rows.length ? Math.min(...rows.map((r) => r[0])) : 0, hi = rows.length ? Math.max(...rows.map((r) => r[3])) : 100;
  const step = Math.max(0.5, (hi - lo) / 240), prices = [];
  for (let p = lo; p <= hi + 1e-9; p += step) prices.push(+p.toFixed(2));
  const c = curves(rows, prices), notCheap = c.cheap.map((v) => 1 - v), notExp = c.exp.map((v) => 1 - v);
  const pmc = rows.length ? cross(prices, c.tooCheap, notCheap) : null;
  const pme = rows.length ? cross(prices, c.tooExp, notExp) : null;
  const opp = rows.length ? cross(prices, c.tooCheap, c.tooExp) : null;
  const ipp = rows.length ? cross(prices, c.cheap, c.exp) : null;
  // A tier with a blank price or share isn't a $0 tier: it's listed last and left out of the math until filled in.
  const all = [...s.tiers].map((t) => ({ ...t, price: unset(t.price) ? "" : Math.max(0, +t.price || 0), mix: unset(t.mix) ? "" : Math.max(0, +t.mix || 0) }));
  const unpriced = all.filter((t) => t.price === "" || t.mix === "");
  const priced = all.filter((t) => !unpriced.includes(t)).sort((a, b) => a.price - b.price);
  const tiersAll = [...priced, ...unpriced];
  const tiers = priced;
  const mixSum = tiers.reduce((t, x) => t + x.mix, 0);
  const blended = mixSum ? tiers.reduce((t, x) => t + x.price * x.mix, 0) / mixSum : 0;
  const inRange = (p) => p !== "" && pmc != null && pme != null && p >= pmc && p <= pme;
  const steps = tiers.slice(1).map((t, i) => ({ from: tiers[i], to: t, x: tiers[i].price ? t.price / tiers[i].price : 0 }));
  const offSteps = steps.filter((x) => x.x < 1.5 || x.x > 3);
  const mid = tiers.length === 3 ? tiers[1] : null;
  const checks = [
    ["Enough answers to trust", rows.length >= 30, rows.length >= 30 ? `${rows.length} usable answers` : `${rows.length} usable answers so far. Aim for at least 30 from the segment you're pricing for`],
    ["Every answer makes sense", !bad.length, bad.length ? `Line${bad.length > 1 ? "s" : ""} ${bad.slice(0, 6).join(", ")}${bad.length > 6 ? " and more" : ""} skipped. Each needs four prices, each higher than the last` : "Each answer goes too cheap, bargain, expensive, too expensive"],
    ["The entry price is inside the range", !!tiers.length && inRange(tiers[0].price), !tiers.length ? "Add a tier" : pmc == null ? "The survey needs answers first" : inRange(tiers[0].price) ? `${tiers[0].name} at $${tiers[0].price} sits between $${Math.round(pmc)} and $${Math.round(pme)}` : `${tiers[0].name} at $${tiers[0].price} is outside the range buyers accept, $${Math.round(pmc)} to $${Math.round(pme)}`],
    ["Each step up is a clear jump", tiers.length > 1 && !offSteps.length, tiers.length < 2 ? "Add a second tier to compare" : offSteps.length ? `${offSteps.map((x) => `${x.from.name} to ${x.to.name} is ${x.x.toFixed(1)}×`).join(", ")}. Steps of about 1.5× to 3× read as clearly different plans` : "Each tier costs 1.5× to 3× the one below"],
    ["Most buyers land in the middle", !!mid && tiers.every((t) => t === mid || t.mix <= mid.mix), !mid ? "With three tiers, the middle one is usually the one you want most people to pick" : tiers.every((t) => t === mid || t.mix <= mid.mix) ? `${mid.name} has the biggest share or ties for it` : `You expect more buyers on ${tiers.filter((t) => t !== mid && t.mix > mid.mix).map((t) => t.name).join(" and ")} than on ${mid.name}. Make the middle tier the obvious pick`],
    ["Every tier has a price and a share", !unpriced.length, unpriced.length ? `Add the ${[...new Set(unpriced.flatMap((t) => [t.price === "" && "price", t.mix === "" && "expected share"].filter(Boolean)))].join(" and ")} for ${unpriced.map((t) => `“${t.name || "the new tier"}”`).join(", ")}, so ${unpriced.length > 1 ? "they count" : "it counts"}` : "Each tier has a price and an expected share"],
    ["Each tier says what's in it", tiersAll.length > 0 && tiersAll.every((t) => String(t.has || "").trim()), tiersAll.some((t) => !String(t.has || "").trim()) ? "Say what each tier includes, so buyers can see why it costs more" : "Buyers can see what each tier adds"],
  ];
  return { rows, bad, prices, c, notCheap, notExp, pmc, pme, opp, ipp, tiers: tiersAll, mixSum, blended, steps, checks, inRange };
}
