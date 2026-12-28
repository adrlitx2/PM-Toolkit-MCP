// Opportunity solution tree: sample data and the ranking math, shared by the tool page and the MCP server.
import { unset, desc } from "./checks.js";
export const SAMPLE = () => ({
  outcome: "Win more of the jobs we quote",
  metric: "Quote-to-booking rate, 22% now, 30% by end of quarter (made-up numbers)",
  opps: [
    { id: "o1", name: "Customers book whoever answers first", importance: 9, satisfaction: 3, sols: [
      { id: "v1", name: "Auto-import web form leads into the CRM", impact: 4, conf: 60, effort: 3, sent: false, exps: [
        { id: "e1", kind: "Desirable", assumption: "Faster first replies win more jobs", test: "Compare booking rate for leads answered within 15 minutes against slower ones, last 90 days", pass: "Fast replies book at least 1.5x as often", state: "Passed" },
        { id: "e2", kind: "Feasible", assumption: "The CRM API takes leads in real time", test: "Push 50 test leads through a sandbox", pass: "All 50 land within 60 seconds", state: "Running" },
      ] },
      { id: "v2", name: "Text-back within 5 minutes after hours", impact: 3, conf: 40, effort: 2, sent: false, exps: [] },
    ] },
    { id: "o2", name: "Quotes feel like guesses", importance: 7, satisfaction: 4, sols: [
      { id: "v3", name: "Instant quote from inventory photos", impact: 5, conf: 30, effort: 10, sent: false, exps: [
        { id: "e3", kind: "Usable", assumption: "Customers will photograph every room", test: "Ask 10 recent customers to try it on their phone", pass: "7 of 10 finish without help", state: "Failed" },
      ] },
      { id: "v4", name: "Itemized quote with a price-match promise", impact: 3, conf: 55, effort: 2, sent: false, exps: [] },
    ] },
    { id: "o3", name: "Customers can't tell when the crew will show", importance: 6, satisfaction: 5, sols: [
      { id: "v5", name: "Text customers a crew arrival window", impact: 3, conf: 70, effort: 2, sent: false, exps: [] },
    ] },
  ],
});

// Ulwick's opportunity score: importance plus how unmet the need is. 0 to 20; above 10 is worth a look, above 15 is urgent.
export const validOST = (v) => Array.isArray(v?.opps);
// A blank rating is missing, not 0: the opportunity or solution waits unscored, at the end of the list.
export const oppScore = (o) => (unset(o.importance) || unset(o.satisfaction) ? "" : +o.importance + Math.max(+o.importance - +o.satisfaction, 0));
// Experiments move confidence: each pass adds 15 points, each fail takes 25 away.
export const effConf = (s) => unset(s.conf) ? "" : Math.max(5, Math.min(95, +s.conf + 15 * s.exps.filter((e) => e.state === "Passed").length - 25 * s.exps.filter((e) => e.state === "Failed").length));
// Solution value: impact times confidence, per person-week. Effort is softened with a square root so small bets don't always win.
export const solScore = (s) => unset(s.impact) || unset(s.conf) || unset(s.effort) ? "" : (+s.impact / 5) * (effConf(s) / 100) / Math.sqrt(Math.max(0.5, +s.effort));

export function rank(t) {
  const opps = t.opps.map((o) => ({ ...o, score: oppScore(o), missing: [unset(o.importance) && "importance", unset(o.satisfaction) && "satisfaction"].filter(Boolean), sols: o.sols.map((s) => ({ ...s, conf2: effConf(s), raw: solScore(s) })) }));
  const maxRaw = Math.max(1e-9, ...opps.flatMap((o) => o.sols.map((s) => +s.raw || 0)));
  // A bet's overall priority weighs how good the solution is by how big the opportunity behind it is.
  const bets = opps.flatMap((o) => o.sols.map((s) => ({ ...s, opp: o.name, oppId: o.id, value: s.raw === "" ? "" : (s.raw / maxRaw) * 100, priority: s.raw === "" || o.score === "" ? "" : (s.raw / maxRaw) * 100 * (o.score / 20) })))
    .sort(desc("priority"));
  return { opps: opps.sort(desc("score")), bets };
}

