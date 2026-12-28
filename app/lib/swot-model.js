// SWOT model: four weighted lists, an overall position, and the TOWS moves that follow from it.
export const SKEY = "swot";
export const validS = (v) => v && ["s", "w", "o", "t"].every((q) => Array.isArray(v[q]));
export const QUADS = [
  ["s", "Strengths", "Inside the company, working for you"],
  ["w", "Weaknesses", "Inside the company, holding you back"],
  ["o", "Opportunities", "Outside, worth going after"],
  ["t", "Threats", "Outside, could hurt you"],
];
export const SAMPLE = () => ({
  title: "Sample: SWOT for a local moving company (made-up)",
  s: [
    { id: "sa", name: "Crews known for careful handling", w: 4 },
    { id: "sb", name: "Prices below the national brands", w: 3 },
    { id: "sc", name: "Many customers come back or refer friends", w: 3 },
  ],
  w: [
    { id: "wa", name: "No instant online quote", w: 5 },
    { id: "wb", name: "Slow to confirm a booking", w: 4 },
    { id: "wc", name: "No arrival-window texts", w: 3 },
  ],
  o: [
    { id: "oa", name: "Customers want a reply before they book someone else", w: 5 },
    { id: "ob", name: "Property managers need one mover they can rely on", w: 3 },
    { id: "oc", name: "Spring moving season is two months away", w: 3 },
  ],
  t: [
    { id: "ta", name: "Marketplace apps winning online bookings", w: 4, l: 4 },
    { id: "tb", name: "Fuel and truck costs rising", w: 3, l: 3 },
    { id: "tc", name: "New two-truck crews undercutting on price", w: 3, l: 2 },
  ],
  moves: {
    so: "Pitch careful handling to property managers before spring.",
    wo: "Ship an instant online quote so leads get a price in minutes.",
    st: "Answer marketplace apps with a referral offer for past customers.",
    wt: "Text a confirmed booking the same day so leads stop drifting to apps.",
  },
});
export const MOVES = [
  ["so", "Use strengths to seize opportunities", "s", "o"],
  ["wo", "Fix weaknesses to seize opportunities", "w", "o"],
  ["st", "Use strengths to blunt threats", "s", "t"],
  ["wt", "Shore up weaknesses that threats would exploit", "w", "t"],
];
const sum = (l) => l.reduce((a, x) => a + (+x.w || 0), 0);
// Threats count by how much they'd hurt times how likely they are, scaled back to 1 to 5.
// A blank likelihood leaves the threat out until it's rated. Older saved threats with no likelihood at all still count as 3.
const tsum = (l) => l.reduce((a, x) => a + (x.l === "" ? 0 : ((+x.w || 0) * (+x.l || 3)) / 3), 0);
export function analyze(k) {
  const S = sum(k.s), W = sum(k.w), O = sum(k.o), T = tsum(k.t);
  const inside = S + W ? ((S - W) / (S + W)) * 100 : 0, outside = O + T ? ((O - T) / (O + T)) * 100 : 0;
  const plan = inside >= 0 ? (outside >= 0 ? "so" : "st") : (outside >= 0 ? "wo" : "wt");
  const top = (q) => [...k[q]].filter((x) => x.w !== "" && !(q === "t" && x.l === "")).sort((a, b) => (q === "t" ? (+b.w) * (+b.l || 3) - (+a.w) * (+a.l || 3) : +b.w - +a.w))[0];
  // Items with a blank rating don't count toward the position yet.
  const unrated = ["s", "w", "o", "t"].flatMap((q) => k[q].filter((x) => x.w === "" || (q === "t" && x.l === "")).map((x) => ({ q, id: x.id, name: x.name })));
  return { S, W, O, T, inside, outside, plan, top, unrated };
}
export const PLAN_WORD = { so: "Grow", wo: "Fix to grow", st: "Defend", wt: "Protect" };
