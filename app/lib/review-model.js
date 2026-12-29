// Product review brief: a one-page pre-read for a leadership review. It states the decision, the options
// with their trade-offs, the recommendation, the risks and what you need from the room, and checks the
// brief is ready to send. Shared by the live tool and the MCP server.
import { unset } from "./checks.js";
export const RVKEY = "review";
export const validRV = (v) => Array.isArray(v?.options) && Array.isArray(v?.risks) && Array.isArray(v?.needs);
export const RISK = ["Low", "Medium", "High"];
const day = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const SAMPLE = () => ({
  title: "Sample: should photo quotes open to houses this quarter? (made-up)",
  meeting: iso(Date.now() + 6 * day), decideBy: iso(Date.now() + 6 * day), audience: "Founder, operations lead, sales lead", door: "one",
  question: "Should we open photo quotes to full houses this quarter, or keep them to apartments?",
  context: "Photo quotes have run for apartments for six weeks. Quotes land close to the final price for apartments, but a test on 20 past house moves came out too low on most of them. Sales expects house demand to rise in spring.",
  facts: [
    { id: "f1", label: "Apartment quotes within 10% of the final price", value: "Most of them" },
    { id: "f2", label: "House test quotes that came out too low", value: "14 of 20" },
    { id: "f3", label: "Weeks until the spring rush", value: "About 10" },
  ],
  options: [
    { id: "o1", name: "Open to houses now", summary: "Launch to everyone this month", pros: "Ready for spring demand", cons: "Wrong quotes on big moves cost money and reviews", impact: 5, effort: 2, risk: "High" },
    { id: "o2", name: "Houses with a crew lead check", summary: "Quote by photo, then a crew lead confirms the price within a day", pros: "Catches the low quotes before they reach the customer", cons: "Adds a day and a step for crew leads", impact: 4, effort: 3, risk: "Low" },
    { id: "o3", name: "Wait until accuracy improves", summary: "Keep apartments only and keep tuning", pros: "No risk to house revenue", cons: "Likely misses the spring rush", impact: 2, effort: 1, risk: "Low" },
  ],
  rec: "o2", why: "It gets houses live before spring and keeps a person on the price until the quotes prove themselves.",
  risks: [
    { id: "r1", text: "Crew leads can't confirm within a day in busy weeks", plan: "Sales confirms when a crew lead can't, and we track how long it takes" },
    { id: "r2", text: "Customers drop off while they wait for the confirmed price", plan: "Show the photo quote as a range and say when the firm price comes" },
  ],
  needs: [
    { id: "n1", text: "A yes or no on the crew lead check for houses" },
    { id: "n2", text: "Two hours a week of crew lead time through the spring" },
  ],
  out: "Pricing changes and the property manager portal are separate reviews.",
});
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
const has = (s) => String(s || "").trim().length > 0;
const NOTHING = /\b(wait|nothing|status quo|keep (it|them|as)|hold|pause|later|don't|not yet|as-is|(leave|stay|stick with|carry on)\b.{0,30}\b(as (it|they) (is|are)|as now|as before|alone|same))\b/i;
// A simple 0 to 100 read of each option from the brief's own ratings: impact counts most, then how easy and how safe it is.
// An option missing a rating has no score yet, rather than one built on a guess.
export const optionGaps = (o) => [unset(o.impact) && "impact", unset(o.effort) && "effort", !RISK.includes(o.risk) && "risk"].filter(Boolean);
export function optionScore(o) {
  if (optionGaps(o).length) return "";
  const imp = Math.max(1, Math.min(5, +o.impact || 1)), eff = Math.max(1, Math.min(5, +o.effort || 1)), rk = Math.max(0, RISK.indexOf(o.risk));
  return Math.round(((imp - 1) / 4) * 50 + ((5 - eff) / 4) * 25 + ((2 - rk) / 2) * 25);
}
export function wordCount(b) {
  return words(b.question) + words(b.context) + words(b.why) + words(b.out) + b.facts.reduce((t, f) => t + words(f.label) + words(f.value), 0) +
    b.options.reduce((t, o) => t + words(o.name) + words(o.summary) + words(o.pros) + words(o.cons), 0) + b.risks.reduce((t, r) => t + words(r.text) + words(r.plan), 0) + b.needs.reduce((t, n) => t + words(n.text), 0);
}
export function analyze(b) {
  const options = b.options.map((o) => ({ ...o, score: optionScore(o), isRec: o.id === b.rec }));
  const rec = options.find((o) => o.isRec);
  const best = options.filter((o) => o.score !== "").sort((x, y) => y.score - x.score)[0];
  const wc = wordCount(b);
  const checks = [
    ["Asks one clear question", words(b.question) >= 5 && /\?\s*$/.test(String(b.question || "")), "Write the decision as a question the room can answer"],
    ["Two or more real options", options.filter((o) => has(o.name)).length >= 2, `${options.length} option${options.length === 1 ? "" : "s"}`],
    ["Includes waiting or doing nothing", options.some((o) => NOTHING.test(`${o.name} ${o.summary}`)), "Show what happens if the room says not yet"],
    ["Every option has a downside", options.length > 0 && options.every((o) => has(o.cons)), "An option with no downside reads as a sales pitch"],
    ["Every option is rated", !options.some((o) => o.score === ""), options.some((o) => o.score === "") ? `Rate the ${options.filter((o) => o.score === "").map((o) => `${optionGaps(o).join(", ")} of “${o.name || "the new option"}”`).join("; ")}` : "Each option has impact, effort and risk"],
    ["Makes a recommendation", !!rec && words(b.why) >= 6, rec ? "Says which option and why" : "Pick one and say why in a sentence"],
    ["Risks have a plan", b.risks.length > 0 && b.risks.every((r) => has(r.plan)), b.risks.length ? "Each risk says what you'll do about it" : "Name the risk that worries you most"],
    ["Says what you need from the room", b.needs.some((n) => has(n.text)), "End with the yes, the money or the people you need"],
    ["Fits on one page", wc <= 550, `About ${wc} words${wc > 550 ? ". Cut to what changes the decision" : ""}`],
    ["Has a decide-by date", has(b.decideBy), has(b.decideBy) ? "The room knows when it has to answer" : "Say when the decision is needed"],
  ];
  const passed = checks.filter((c) => c[1]).length;
  const verdict = passed === checks.length ? "Ready to send" : passed >= checks.length - 2 ? "Almost ready" : "Needs work";
  return { options, rec, best, wordCount: wc, checks, passed, verdict, recDiffers: !!rec && !!best && rec.score !== "" && best.id !== rec.id && best.score - rec.score >= 10 };
}
// The brief as a proposed decision for the decision log, scored on the brief's own impact, ease and risk ratings.
export function toDecision(b, uid) {
  const crit = [{ id: "c1", name: "Impact", w: 50 }, { id: "c2", name: "Ease", w: 25 }, { id: "c3", name: "Low risk", w: 25 }];
  const options = b.options.map((o) => ({ id: o.id, name: o.name, s: { c1: unset(o.impact) ? "" : Math.max(1, Math.min(5, +o.impact || 1)), c2: unset(o.effort) ? "" : 6 - Math.max(1, Math.min(5, +o.effort || 1)), c3: RISK.includes(o.risk) ? [5, 3, 1][RISK.indexOf(o.risk)] : "" } }));
  return { id: uid, reviewId: b.id || "review", name: String(b.question || "").replace(/\?\s*$/, ""), date: iso(Date.now()), owner: "", status: "proposed", door: b.door === "two" ? "two" : "one",
    initId: "", metricId: "", revisit: "", context: b.context || "", criteria: crit, options, chosen: b.rec || "", why: b.why || "", outcome: "" };
}
