// North Star tree: one metric that shows customers getting value, the three to five input metrics
// that drive it, and the work behind each input. Numbers come live from the KPI dashboard.
import { status } from "./kpi-model.js";
import { unset } from "./checks.js";
export const NKEY = "northstar";
export const validN = (v) => Array.isArray(v?.inputs);
export const KINDS = ["Breadth", "Depth", "Frequency", "Efficiency"];
export const KIND_LINE = {
  Breadth: "How many customers get the value",
  Depth: "How much value each one gets",
  Frequency: "How often they come back for it",
  Efficiency: "How quickly or cheaply they get it",
};

export const SAMPLE = () => ({
  title: "Sample: North Star for a local mover (made-up numbers)",
  nsId: "k1",
  why: "A booked move means a customer trusted us with their move. It grows when more leads get answered, quotes are clear and past customers recommend us.",
  inputs: [
    { id: "i1", name: "Leads that reach the CRM", kpiId: "k2", kind: "Breadth", weight: 4, levers: ["o:o1", "n:s1"] },
    { id: "i2", name: "Speed of the first reply", kpiId: "k3", kind: "Efficiency", weight: 5, levers: ["o:o1"] },
    { id: "i3", name: "Customers happy enough to review", kpiId: "k4", kind: "Depth", weight: 3, levers: ["o:o3", "n:s5"] },
    { id: "i4", name: "Repeat and referred moves", kpiId: "", kind: "Frequency", weight: 2, levers: [] },
  ],
});

const MONEY = /\b(revenue|sales|profit|arr|mrr|gmv|margin|bookings value|\$)/i;
export function analyze(n, kpi, okr, now) {
  const metrics = kpi?.metrics || [];
  const ns = metrics.find((m) => m.id === n.nsId) || null;
  const nss = ns ? status(ns) : null;
  const lever = (key) => {
    const [t, id] = key.split(":");
    if (t === "o") { const o = (okr?.objectives || []).find((x) => x.id === id); return o ? { key, kind: "OKR", name: o.text } : null; }
    const r = (now || []).find((x) => x.id === id); return r ? { key, kind: "Now", name: r.name } : null;
  };
  const inputs = n.inputs.map((i) => {
    const m = metrics.find((x) => x.id === i.kpiId) || null;
    return { ...i, m, s: m ? status(m) : null, lv: (i.levers || []).map(lever).filter(Boolean) };
  });
  // Health counts inputs with a weight and live numbers. A blank weight is missing, not 1.
  const tracked = inputs.filter((i) => i.m && !i.s.missing.length && !unset(i.weight));
  const unweighted = inputs.filter((i) => unset(i.weight));
  const w = tracked.reduce((a, i) => a + (+i.weight || 1), 0) || 1;
  const health = tracked.length ? tracked.reduce((a, i) => a + i.s.health * (+i.weight || 1), 0) / w : null;
  const untracked = inputs.filter((i) => !i.m), noWork = inputs.filter((i) => !i.lv.length);
  const checks = [
    ["One North Star about customer value", !!ns && !MONEY.test(ns.name), !ns ? "Pick the metric from your KPI dashboard" : MONEY.test(ns.name) ? `“${ns.name}” counts money. Pick a number that shows customers getting value, and revenue follows` : `“${ns.name}” counts customers getting what they came for`],
    ["Three to five inputs", inputs.length >= 3 && inputs.length <= 5, inputs.length < 3 ? `${inputs.length} input${inputs.length === 1 ? "" : "s"}. Name the things the team can move that push the North Star` : inputs.length > 5 ? `${inputs.length} inputs is more than a team can steer. Merge or drop some` : `${inputs.length} inputs the team can steer`],
    ["Every input is tracked", !untracked.length, untracked.length ? `${untracked.map((i) => `“${i.name || "Untitled"}”`).join(", ")} ${untracked.length > 1 ? "have" : "has"} no metric on the KPI dashboard` : "Each input has live numbers from the KPI dashboard"],
    ["Every input has a weight", !unweighted.length, unweighted.length ? `Set how much ${unweighted.map((i) => `“${i.name || "Untitled"}”`).join(", ")} ${unweighted.length > 1 ? "count" : "counts"}, so the health score includes ${unweighted.length > 1 ? "them" : "it"}` : "Each input says how much it counts toward health"],
    ["Every input has work behind it", !noWork.length, noWork.length ? `${noWork.map((i) => `“${i.name || "Untitled"}”`).join(", ")} ${noWork.length > 1 ? "have" : "has"} no OKR or Now item moving ${noWork.length > 1 ? "them" : "it"}` : "Each input links to an OKR or a roadmap Now item"],
    ["Inputs cover more than one kind", inputs.length < 2 || new Set(inputs.map((i) => i.kind)).size > 1, inputs.length >= 2 && new Set(inputs.map((i) => i.kind)).size < 2 ? "Every input is the same kind. Mix breadth, depth, frequency and efficiency" : "The inputs pull on different levers"],
  ];
  return { ns, nss, inputs, health, checks };
}
