// Business Model Canvas: nine blocks, each entry rated for how much it matters and how much
// evidence backs it, so the riskiest assumptions rise to the top. Costs and revenue carry monthly amounts.
import { unset, missingOf, ratedCheck } from "./checks.js";
export const BMKEY = "bmc";
export const validBM = (v) => v?.blocks && typeof v.blocks === "object";
export const BLOCKS = [
  ["partners", "Key partners", "Who you rely on outside the business"],
  ["activities", "Key activities", "What you must do well every day"],
  ["resources", "Key resources", "What you must own or have"],
  ["vp", "Value propositions", "Why customers pick you"],
  ["relationships", "Customer relationships", "How you keep in touch with customers"],
  ["channels", "Channels", "How customers find you and buy"],
  ["segments", "Customer segments", "Who you serve"],
  ["costs", "Cost structure", "What it costs to run, each month"],
  ["revenue", "Revenue streams", "How money comes in, each month"],
];
export const EV = [[1, "A guess"], [2, "Some evidence"], [3, "Proven"]];
export const MONEY = new Set(["costs", "revenue"]);

const e = (id, text, ev, imp, extra = {}) => ({ id, text, ev, imp, ...extra });
export const SAMPLE = () => ({
  title: "Sample: a local moving company (made-up numbers)",
  blocks: {
    segments: [e("g1", "Renters moving across town", 2, 5, { personaId: "p1" }), e("g2", "Small offices moving a team", 1, 4, { personaId: "p2" }), e("g3", "Retirees downsizing", 1, 2, { personaId: "p3" })],
    vp: [e("v1", "A firm price in minutes, before you lose the weekend", 2, 5, { seg: ["g1"] }), e("v2", "Moved over one weekend, on one invoice", 1, 4, { seg: ["g2"] })],
    channels: [e("c1", "Website quote form", 3, 5), e("c2", "Review sites", 2, 3)],
    relationships: [e("r1", "A text when the crew is close", 1, 3), e("r2", "One named coordinator for each office move", 1, 3)],
    revenue: [e("m1", "Hourly crew rate", 3, 5, { amt: 98000 }), e("m2", "Packing materials", 2, 2, { amt: 6000 })],
    resources: [e("s1", "Trucks and trained crews", 3, 5), e("s2", "Quote and dispatch software", 2, 4)],
    activities: [e("a1", "Quoting and scheduling", 3, 4), e("a2", "Moving and packing", 3, 5)],
    partners: [e("p1", "Truck leasing company", 3, 3), e("p2", "Storage facility for moves that span days", 1, 2)],
    costs: [e("k1", "Crew wages", 3, 5, { amt: 52000 }), e("k2", "Truck leases and fuel", 3, 4, { amt: 21000 }), e("k3", "Software and ads", 2, 3, { amt: 9000 })],
  },
});

// Risk is how much an entry matters times how little evidence backs it. Proven entries carry no risk.
export const risk = (x) => (unset(x.imp) || unset(x.ev) ? "" : (+x.imp || 1) * (3 - Math.max(1, Math.min(3, +x.ev || 1))));
const RATED = [["imp", "how much it matters"], ["ev", "evidence"]];
export function analyze(m) {
  const b = (k) => m.blocks[k] || [];
  const all = BLOCKS.flatMap(([k, name]) => b(k).map((x) => ({ ...x, block: k, blockName: name, r: risk(x), missing: missingOf(x, RATED) })));
  const rev = b("revenue").reduce((a, x) => a + (+x.amt || 0), 0), cost = b("costs").reduce((a, x) => a + (+x.amt || 0), 0);
  const margin = rev > 0 ? (rev - cost) / rev : null;
  const empty = BLOCKS.filter(([k]) => !b(k).some((x) => String(x.text || "").trim())).map(([, n]) => n);
  const covered = new Set(b("vp").flatMap((v) => v.seg || []));
  const orphan = b("segments").filter((s) => !covered.has(s.id));
  const core = ["segments", "vp", "revenue"].filter((k) => !b(k).some((x) => +x.ev >= 2)).map((k) => BLOCKS.find((x) => x[0] === k)[1]);
  const risky = all.filter((x) => +x.r > 0 && String(x.text || "").trim()).sort((a, z) => z.r - a.r || z.imp - a.imp);
  const unrated = all.filter((x) => String(x.text || "").trim() && x.missing.length);
  const checks = [
    ["All nine blocks filled", !empty.length, empty.length ? `${empty.join(", ")} ${empty.length > 1 ? "are" : "is"} empty` : "Every block has at least one entry"],
    ["Revenue covers costs", rev >= cost && rev > 0, rev <= 0 ? "Add revenue streams with monthly amounts" : rev >= cost ? `That leaves a ${Math.round(margin * 100)}% margin` : `Costs are ${Math.round(((cost - rev) / rev) * 100)}% more than revenue`],
    ["Every segment gets a value proposition", b("segments").length > 0 && !orphan.length, !b("segments").length ? "Add a customer segment first" : orphan.length ? `${orphan.map((s) => `“${s.text}”`).join(", ")} ${orphan.length > 1 ? "have" : "has"} no value proposition aimed at ${orphan.length > 1 ? "them" : "it"}` : "Each segment has a reason to pick you"],
    ["The core rests on evidence", !core.length, core.length ? `${core.join(", ")} ${core.length > 1 ? "run" : "runs"} on guesses alone` : "Segments, value and revenue each have evidence behind them"],
    ratedCheck("Every entry is rated", unrated, (x) => x.text, "Each entry says how much it matters and what backs it"),
    ["Costs are counted", cost > 0, cost > 0 ? "The margin includes what it costs to run" : "Add the main costs, so the margin means something"],
  ];
  return { all, rev, cost, margin, risky, checks, orphan, unrated };
}
