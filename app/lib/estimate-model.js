// Story point estimator, planning poker style: everyone picks a card for each item without seeing the
// others, the tool shows where guesses are far apart so the team talks it through, and the agreed size
// goes back to the backlog. Shared by the live tool and the MCP server.
export const EKEY = "estimate";
export const validE = (v) => Array.isArray(v?.people) && Array.isArray(v?.items);
// The common planning poker deck: 0 for work that's already done or trivial, ½ for a tiny change, and 100
// for something far too big to size, which means split it.
export const CARDS = [0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100];
export const cardLabel = (c) => (+c === 0.5 ? "½" : String(c));
export const MAX_SPRINT = 13; // bigger than this, split it before it goes in a sprint
export const SAMPLE = () => ({
  title: "Sample: sizing the online quotes backlog (made-up)",
  people: [
    { id: "p1", name: "Front end" },
    { id: "p2", name: "Back end" },
    { id: "p3", name: "QA" },
    { id: "p4", name: "Design" },
  ],
  items: [
    { id: "e1", blId: "b1", title: "Enter move size and date and see a price", votes: { p1: 8, p2: 8, p3: 5, p4: 8 }, final: "", note: "" },
    { id: "e2", blId: "b6", title: "Price shows $0 when the distance is blank", votes: { p1: 1, p2: 2, p3: 2, p4: 1 }, final: "", note: "" },
    { id: "e3", blId: "b2", title: "Pick a window for the crew to arrive", votes: { p1: 3, p2: 3, p3: 2, p4: 3 }, final: "", note: "" },
    { id: "e4", blId: "b3", title: "New online bookings show on the crew board", votes: { p1: 3, p2: 8, p3: 5, p4: "?" }, final: "", note: "" },
    { id: "e5", blId: "b4", title: "Each quote saved to the CRM", votes: { p1: 2, p2: 5, p3: 3, p4: 3 }, final: 3, note: "Back end worried about the CRM's limits. The spike answers that, so 3 holds." },
    { id: "e6", blId: "b5", title: "A text when the crew is close", votes: { p1: 13, p2: 20, p3: 13, p4: 8 }, final: "", note: "" },
  ],
});
const at = (v) => CARDS.indexOf(+v);
// The card nearest the middle vote, rounding up on a tie, since estimates run low more often than high.
export function nearestCard(x) {
  let best = CARDS[0];
  for (const c of CARDS) if (Math.abs(c - x) <= Math.abs(best - x)) best = c;
  return best;
}
export function analyze(e) {
  const ids = new Set(e.people.map((p) => p.id));
  const items = e.items.map((it) => {
    const raw = Object.entries(it.votes || {}).filter(([pid, v]) => ids.has(pid) && v !== "" && v != null);
    const unsure = raw.filter(([, v]) => v === "?").length;
    const vals = raw.map(([, v]) => +v).filter((v) => at(v) >= 0).sort((a, b) => a - b);
    const lo = vals[0], hi = vals[vals.length - 1];
    const mid = vals.length ? (vals.length % 2 ? vals[(vals.length - 1) / 2] : (vals[vals.length / 2 - 1] + vals[vals.length / 2]) / 2) : 0;
    const steps = vals.length ? at(hi) - at(lo) : 0;
    const suggest = vals.length ? nearestCard(mid) : "";
    const final = it.final !== "" && it.final != null && at(it.final) >= 0 ? +it.final : "";
    const points = final !== "" ? final : vals.length && steps < 2 && !unsure ? suggest : "";
    const status = raw.length < 2 ? "Needs votes"
      : final !== "" ? "Agreed"
      : unsure ? "Questions first"
      : steps >= 2 ? "Talk it through"
      : "Agreed";
    const big = points !== "" && points > MAX_SPRINT;
    return { ...it, votes: it.votes || {}, count: raw.length, unsure, vals, lo, hi, mid, steps, suggest, final, points, status, big };
  });
  const sized = items.filter((i) => i.points !== "");
  const total = sized.reduce((t, i) => t + i.points, 0);
  const checks = [
    ["Three or more people vote on each item", items.every((i) => i.count >= 3), items.some((i) => i.count < 3) ? `${items.filter((i) => i.count < 3).length} item${items.filter((i) => i.count < 3).length > 1 ? "s have" : " has"} fewer than three votes` : "Every item has at least three votes"],
    ["No open questions", items.every((i) => !i.unsure || i.final !== ""), items.some((i) => i.unsure && i.final === "") ? "Someone voted ? on an item, so answer that before sizing it" : "Nobody is left unsure"],
    ["Wide splits talked through", items.every((i) => i.steps < 2 || i.final !== ""), items.some((i) => i.steps >= 2 && i.final === "") ? "Guesses two or more cards apart mean people pictured different work" : "Every wide split has an agreed size"],
    ["Nothing too big for a sprint", items.every((i) => !i.big), items.some((i) => i.big) ? `Split anything over ${MAX_SPRINT} points before it goes in a sprint` : `Everything is ${MAX_SPRINT} points or fewer`],
    ["Every item has a size", items.every((i) => i.points !== ""), `${sized.length} of ${items.length} items sized`],
  ];
  return { items, total, sized: sized.length, checks, passed: checks.filter((c) => c[1]).length };
}
