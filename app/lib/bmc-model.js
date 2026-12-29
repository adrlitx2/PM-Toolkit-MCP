// Business bets: everything the business rests on, each rated for how much it matters and how much evidence
// backs it, so the riskiest bets rise to the top. Money in and money out carry monthly amounts.
// Entries are still stored under the same nine keys, so saved work opens as it was and the classic canvas can be drawn.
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
// The main view groups the same entries under four plain questions, each with its own names for them.
export const AREAS = [
  ["who", "Who buys, and why", [["segments", "Customer"], ["vp", "Reason to buy"]]],
  ["reach", "How they find you and come back", [["channels", "Where they find you"], ["relationships", "What keeps them"]]],
  ["run", "What it takes to deliver", [["activities", "Daily work"], ["resources", "What you need to have"], ["partners", "Who you rely on"]]],
  ["money", "Money in and out", [["revenue", "Money in"], ["costs", "Money out"]]],
];
export const TYPES = AREAS.flatMap(([a, , l]) => l.map(([k, n]) => [k, n, a]));
export const typeName = (k) => TYPES.find((t) => t[0] === k)?.[1] || "";
export const EV = [[1, "A guess"], [2, "Some evidence"], [3, "Proven"]];
export const MONEY = new Set(["costs", "revenue"]);

export const money = (v) => (v < 0 ? "−$" : "$") + Math.abs(Math.round(+v || 0)).toLocaleString("en-US");
const e = (id, text, ev, imp, extra = {}) => ({ id, text, ev, imp, ...extra });
export const SAMPLE = () => ({
  title: "Sample: a local moving company (made-up numbers)",
  blocks: {
    segments: [e("g1", "Renters moving across town", 2, 5, { personaId: "p1" }), e("g2", "Small offices moving a team", 1, 4, { personaId: "p2", test: "Call ten office managers and count who has a move planned this year" }), e("g3", "Retirees downsizing", 1, 2, { personaId: "p3" })],
    vp: [e("v1", "A firm price in minutes, before you lose the weekend", 2, 5, { seg: ["g1"] }), e("v2", "Moved over one weekend, on one invoice", 1, 4, { seg: ["g2"], test: "Offer it to five offices and count signed quotes" })],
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
  const b = (k) => m.blocks[k] || [], named = (x) => String(x.text || "").trim();
  const all = TYPES.flatMap(([k, name, area]) => b(k).map((x) => ({ ...x, block: k, typeName: name, blockName: BLOCKS.find((y) => y[0] === k)[1], area, r: risk(x), missing: missingOf(x, RATED) })));
  const add = (l) => l.reduce((a, x) => a + (+x.amt || 0), 0);
  const rev = add(b("revenue")), cost = add(b("costs"));
  // Money in, split by what backs it: 3 proven, 2 some evidence, 1 a guess or not rated.
  const revBy = { 3: add(b("revenue").filter((x) => +x.ev === 3)), 2: add(b("revenue").filter((x) => +x.ev === 2)) };
  revBy[1] = rev - revBy[3] - revBy[2];
  const margin = rev > 0 ? (rev - cost) / rev : null, provenMargin = revBy[3] > 0 ? (revBy[3] - cost) / revBy[3] : null;
  const covered = new Set(b("vp").flatMap((v) => v.seg || []));
  const orphan = b("segments").filter((s) => named(s) && !covered.has(s.id));
  const core = ["segments", "vp", "revenue"].filter((k) => !b(k).some((x) => named(x) && +x.ev >= 2)).map(typeName);
  const risky = all.filter((x) => +x.r > 0 && named(x)).sort((a, z) => z.r - a.r || z.imp - a.imp);
  const settled = all.filter((x) => x.r === 0 && named(x)), unrated = all.filter((x) => x.missing.length);
  const areas = AREAS.map(([id, name, types]) => { const l = all.filter((x) => x.area === id && named(x)); return { id, name, types, list: l, settled: l.filter((x) => x.r === 0).length, empty: types.filter(([k]) => !b(k).some(named)).map(([, n]) => n) }; });
  const empty = areas.flatMap((a) => a.empty), top = risky.slice(0, 3), untested = top.filter((x) => !String(x.test || "").trim());
  const q = (l) => l.map((x) => `“${x.text}”`).join(", ");
  const checks = [
    ["The top three bets each have a test", risky.length > 0 ? !untested.length : all.length > 0 && !unrated.length, untested.length ? `Say how you'll find out about ${q(untested)}` : risky.length ? "You know how you'll find out about each" : unrated.length || !all.length ? "Add and rate your bets first" : "Nothing left to test"],
    ["Money in covers money out", rev >= cost && rev > 0, rev <= 0 ? "Add money in, with monthly amounts" : rev >= cost ? `That leaves a ${Math.round(margin * 100)}% margin` : `You spend ${money(cost - rev)} a month more than you bring in`],
    ["Proven money alone covers money out", revBy[3] >= cost && revBy[3] > 0, revBy[3] <= 0 ? "None of the money in is proven yet" : revBy[3] >= cost ? `${money(revBy[3])} is proven, against ${money(cost)} out` : `Proven money falls ${money(cost - revBy[3])} a month short`],
    ["Every customer has a reason to buy", b("segments").some(named) && !orphan.length, !b("segments").some(named) ? "Add a customer first" : orphan.length ? `${q(orphan)} ${orphan.length > 1 ? "have" : "has"} no reason to buy tied to ${orphan.length > 1 ? "them" : "it"}` : "Each one has at least one"],
    ["The core rests on evidence", !core.length, core.length ? `${core.join(", ")} ${core.length > 1 ? "rest" : "rests"} on guesses alone` : "Customers, reasons to buy and money in each have some behind them"],
    ratedCheck("Every bet is rated", unrated, (x) => x.text, "Each one says how much it matters and what backs it"),
    ["Money out is counted", cost > 0, cost > 0 ? "The margin includes what it costs to run" : "Add the main costs, so the margin means something"],
    ["Nothing is left out", !empty.length, empty.length ? `Nothing yet under ${empty.join(", ")}` : "All four questions have something under each part"],
  ];
  return { all, rev, cost, revBy, margin, provenMargin, risky, settled, unrated, areas, checks, orphan };
}
