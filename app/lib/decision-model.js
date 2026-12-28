// Decision log: each decision keeps its options, the criteria they were weighed on, what was picked and why,
// and how you'll know it was right. Options are scored 1 to 5 on each criterion and weighted into one score.
import { noneYet, unset } from "./checks.js";
export const DKEY = "decisions";
export const validD = (v) => Array.isArray(v?.items);
export const STATUS = [["proposed", "Proposed"], ["decided", "Decided"], ["reversed", "Reversed"]];
export const DOOR = [["two", "Two-way door: easy to undo"], ["one", "One-way door: hard to undo"]];
const day = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const today = () => iso(Date.now());

export const SAMPLE = () => ({
  title: "Sample: decisions at a local moving company (made-up)",
  items: [
    { id: "d1", name: "Build the CRM import or use an off-the-shelf connector", date: iso(Date.now() - 70 * day), owner: "Product", status: "decided", door: "two", initId: "s1", metricId: "k2", revisit: iso(Date.now() - 5 * day),
      context: "Web leads go missing between the quote form and the CRM. Sales wants them in the CRM the moment a form is sent.",
      criteria: [{ id: "c1", name: "Time to ship", w: 35 }, { id: "c2", name: "Cost over a year", w: 25 }, { id: "c3", name: "Fits our fields", w: 25 }, { id: "c4", name: "Upkeep", w: 15 }],
      options: [{ id: "o1", name: "Build it in-house", s: { c1: 2, c2: 3, c3: 5, c4: 2 } }, { id: "o2", name: "Off-the-shelf connector", s: { c1: 5, c2: 4, c3: 3, c4: 4 } }, { id: "o3", name: "Ask the CRM vendor", s: { c1: 1, c2: 2, c3: 4, c4: 5 } }],
      chosen: "o2", why: "Fastest to ship, and the two fields it can't map are covered by a review with sales before launch.", outcome: "" },
    { id: "d2", name: "Launch photo quotes to everyone or to apartments first", date: iso(Date.now() - 28 * day), owner: "Founder", status: "decided", door: "one", initId: "s3", metricId: "k1", revisit: iso(Date.now() + 30 * day),
      context: "Photo quotes come out wrong for full houses. A bad first quote costs the move and the review.",
      criteria: [{ id: "c1", name: "Reach", w: 30 }, { id: "c2", name: "Risk to revenue", w: 40 }, { id: "c3", name: "How fast we learn", w: 30 }],
      options: [{ id: "o1", name: "Everyone at once", s: { c1: 5, c2: 2, c3: 4 } }, { id: "o2", name: "Apartments first", s: { c1: 3, c2: 4, c3: 4 } }, { id: "o3", name: "Wait for better accuracy", s: { c1: 1, c2: 5, c3: 1 } }],
      chosen: "o2", why: "A wrong quote on a big house costs more than a slower rollout.", outcome: "" },
    { id: "d3", name: "Price the property manager portal per building or per move", date: iso(Date.now() - 6 * day), owner: "Founder", status: "proposed", door: "one", initId: "s6", metricId: "", revisit: "",
      context: "Property managers expect their own pricing. Once a building signs, changing how we charge is hard.",
      criteria: [{ id: "c1", name: "Easy to sell", w: 40 }, { id: "c2", name: "Margin", w: 40 }, { id: "c3", name: "Simple to bill", w: 20 }],
      options: [{ id: "o1", name: "Per building, monthly", s: { c1: 3, c2: 4, c3: 5 } }, { id: "o2", name: "Per move", s: { c1: 4, c2: 3, c3: 3 } }],
      chosen: "", why: "", outcome: "" },
    { id: "d4", name: "Ask for reviews by email", date: iso(Date.now() - 120 * day), owner: "Operations", status: "reversed", door: "two", initId: "s5", metricId: "k4", revisit: iso(Date.now() - 60 * day),
      context: "We wanted more reviews without adding work for crews.",
      criteria: [{ id: "c1", name: "Cost", w: 50 }, { id: "c2", name: "Response rate", w: 50 }],
      options: [{ id: "o1", name: "Email", s: { c1: 5, c2: 2 } }, { id: "o2", name: "Text message", s: { c1: 4, c2: 4 } }],
      chosen: "o1", why: "Email was free and already set up.", outcome: "Few people opened it, so we moved review requests to a text after the move." },
  ],
});

// Weighted score on 0 to 100: the weighted average of 1-to-5 ratings, scaled so a 5 everywhere is 100.
// Blank weights and blank ratings are missing, not zero: an option with any waits unscored.
export const gapsOf = (d, o) => [
  ...d.criteria.filter((c) => unset(c.w)).map((c) => `a weight for ${c.name || "a criterion"}`),
  ...d.criteria.filter((c) => unset(o.s?.[c.id])).map((c) => `a rating on ${c.name || "a criterion"}`),
];
export function scoreOption(d, o, criteria = d.criteria) {
  if (gapsOf({ criteria }, o).length) return "";
  const tw = criteria.reduce((t, c) => t + Math.max(0, +c.w || 0), 0);
  if (!tw) return 0;
  return (criteria.reduce((t, c) => t + Math.max(0, +c.w || 0) * (+o.s?.[c.id] || 0), 0) / tw / 5) * 100;
}
// Rank the options, then test the lead: does it hold if any one criterion's weight doubles?
export function weigh(d) {
  const ranked = d.options.map((o) => ({ ...o, score: scoreOption(d, o), missing: gapsOf(d, o) })).sort((a, b) => (a.score === "") - (b.score === "") || b.score - a.score);
  const scored = ranked.filter((o) => o.score !== "");
  const top = scored[0], second = scored[1];
  const gap = top && second ? top.score - second.score : top ? top.score : 0;
  let flip = null;
  if (top && second) for (const c of d.criteria) {
    const cr = d.criteria.map((x) => (x.id === c.id ? { ...x, w: (+x.w || 0) * 2 } : x));
    const best = d.options.map((o) => ({ o, s: scoreOption(d, o, cr) })).filter((x) => x.s !== "").sort((a, b) => b.s - a.s)[0];
    if (best.o.id !== top.id) { flip = { crit: c.name, winner: best.o.name }; break; }
  }
  const chosen = d.options.find((o) => o.id === d.chosen);
  const override = !!(chosen && top && chosen.id !== top.id);
  const due = d.status === "decided" && d.revisit && d.revisit <= today();
  return { ranked, top, gap, close: !!second && gap < 8, flip, chosen, override, due, unscored: ranked.filter((o) => o.score === "") };
}

export function analyze(s) {
  const items = s.items.map((d) => ({ ...d, w: weigh(d) })).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const q = (l) => l.map((d) => `“${d.name}”`).join(", ");
  const noOwner = items.filter((d) => !String(d.owner || "").trim() || !d.date);
  const thinOne = items.filter((d) => d.door === "one" && d.status !== "reversed" && (d.options.length < 3 || d.criteria.length < 3));
  const unexplained = items.filter((d) => d.w.override && !String(d.why || "").trim());
  const unchecked = items.filter((d) => d.status === "decided" && !d.revisit && !d.metricId);
  const checks = noneYet(items.length, "Add a decision first.", [
    ["Every option is rated on every criterion", !items.some((d) => d.w.unscored.length), items.some((d) => d.w.unscored.length) ? items.filter((d) => d.w.unscored.length).slice(0, 3).map((d) => `In “${d.name || "Untitled"}”, add ${[...new Set(d.w.unscored.flatMap((o) => o.missing))].slice(0, 3).join(", ")}`).join(". ") : "Each score rests on a weight and a rating for every criterion"],
    ["Every decision has an owner and a date", !noOwner.length, noOwner.length ? `Add them to ${q(noOwner)}` : "Anyone can see who decided and when"],
    ["Hard-to-undo calls weigh at least three options", !thinOne.length, thinOne.length ? `${q(thinOne)} ${thinOne.length > 1 ? "are" : "is"} a one-way door with too few options or criteria. Add a third option before deciding` : "Every one-way door had real alternatives on the table"],
    ["Picks that beat the score say why", !unexplained.length, unexplained.length ? `${q(unexplained)} went against the top score with no reason written down` : "Where judgment overruled the score, the reason is written down"],
    ["Every decision has a way to check it", !unchecked.length, unchecked.length ? `Give ${q(unchecked)} a revisit date or a metric` : "Each decision has a revisit date or a metric to judge it by"],
    ["Nothing is past its revisit date", !items.some((d) => d.w.due), items.some((d) => d.w.due) ? `Look again at ${items.filter((d) => d.w.due).map((d) => `“${d.name || "Untitled"}”`).join(", ")}` : "No decision is overdue for a second look"],
  ]);
  return { items, checks, decided: items.filter((d) => d.status === "decided").length, oneWay: items.filter((d) => d.door === "one").length, due: items.filter((d) => d.w.due).length };
}
