// AI capability and fit: rate a problem on four things and get the simplest approach that fits it, from plain
// rules up to an autonomous agent. The weights and cutoffs are starting points a team can change.
import { analyzeWith, validItems, weighted, r1 } from "./guided-model.js";
export const FKEY = "aifit";
export const validF = validItems;
export const ITEM = ["problem", "problems"];
const L = (...x) => x;
export const FIELDS = [
  { id: "ambiguity", label: "How open-ended", type: "scale", ask: "How open-ended is the task?", help: "Can you write it down as rules, or does it need judgment on messy, unusual cases?", why: "Counts 30% of the AI fit score. Clear, rule-like tasks point to code, which never guesses and costs less.", labels: L("Strict rules or math", "Mostly rules", "Some judgment", "A lot of judgment", "Open-ended") },
  { id: "error_tolerance", label: "Room for error", type: "scale", ask: "How much room is there for a wrong answer?", help: "1 means a mistake could hurt someone, break the law or lose real money. 5 means a person shrugs and fixes it.", why: "Counts 25% of the score. At 1, the problem never goes to an agent, and a person approves every output.", labels: L("None at all", "Very little", "Some", "Quite a lot", "Minor errors are fine") },
  { id: "context_complexity", label: "What it reads", type: "scale", ask: "What does it have to read to do the job?", help: "Tidy fields in a table, or long documents, images and conversations.", why: "Counts 25% of the score. Messy inputs like documents and images are where models beat rules.", labels: L("Tidy table fields", "Short text fields", "Mixed fields and text", "Long documents", "Documents, images and more") },
  { id: "action_autonomy", label: "What it does", type: "scale", ask: "What does it have to do with the answer?", help: "Only read and sort, or take several steps in other systems on its own.", why: "Counts 20% of the score. An agent is only suggested at 4 or 5, when the work takes steps in other tools.", labels: L("Read or sort only", "Suggest a next step", "Draft for a person", "Take one action", "Several steps in other tools") },
  { id: "data_volume", label: "Labeled examples", type: "int", ask: "How many past examples have the right answer marked?", help: "Rows where you know what the right outcome was. A rough count is fine; 0 if none.", why: "Classic machine learning needs about 1,000 marked examples. Under 50, there's too little to test answers against." },
  { id: "planned", label: "What you planned", type: "enum", optional: true, ask: "What were you planning to build?", help: "Optional. If it's more than the problem needs, the tool flags it as over-engineering.", why: "Compared with the approach that fits, to flag a build that's bigger than the problem needs.", opts: [["", "Not decided"], ["rules", "Rules in code"], ["ml", "Classic machine learning"], ["genai", "Generative AI"], ["agent", "An AI agent"]] },
];
export const TIERS = { rules: "Deterministic code or a rules engine", ml: "Predictive or classic machine learning", genai: "Generative AI with retrieval", agent: "An autonomous agent workflow" };
const ORDER = ["rules", "ml", "genai", "agent"];
const lc = (t) => t[0].toLowerCase() + t.slice(1);
export const SETTINGS = [
  { id: "w_amb", label: "Weight: open-ended", def: 0.3, min: 0, max: 1, step: 0.05 },
  { id: "w_tol", label: "Weight: room for error", def: 0.25, min: 0, max: 1, step: 0.05 },
  { id: "w_ctx", label: "Weight: what it reads", def: 0.25, min: 0, max: 1, step: 0.05 },
  { id: "w_act", label: "Weight: what it does", def: 0.2, min: 0, max: 1, step: 0.05 },
  { id: "rules_below", label: "Rules below this score", def: 40, min: 0, max: 100, step: 1 },
  { id: "ml_below", label: "Machine learning below this score", def: 65, min: 0, max: 100, step: 1 },
  { id: "ml_rows", label: "Examples machine learning needs", def: 1000, min: 0, max: 1e7, step: 100 },
  { id: "agent_from", label: "Agents from this score", def: 65, min: 0, max: 100, step: 1 },
  { id: "agent_act", label: "Agents only when what it does is at least", def: 4, min: 1, max: 5, step: 1 },
];
export function run(it, S) {
  const a = +it.ambiguity, e = +it.error_tolerance, c = +it.context_complexity, x = +it.action_autonomy, rows = +it.data_volume;
  const score = r1(weighted([[a, S.w_amb], [e, S.w_tol], [c, S.w_ctx], [x, S.w_act]]));
  let tier, why;
  if (e === 1 && a <= 2) { tier = "rules"; why = "No room for error and the task fits rules, so code you can test line by line comes first."; }
  else if (score < S.rules_below) { tier = "rules"; why = "The task is clear enough for rules, which cost less and never guess."; }
  else if (score < S.ml_below && rows >= S.ml_rows && x <= 2) { tier = "ml"; why = "Enough marked examples to train a model that only reads and sorts."; }
  else if (score >= S.agent_from && x >= S.agent_act && e > 1) { tier = "agent"; why = "Open-ended work that takes several steps in other tools."; }
  else { tier = "genai"; why = e === 1 ? "No room for error, so even open-ended work stays a draft that a person approves before anything happens." : "Judgment on text, with answers grounded in your own sources."; }
  const flags = [];
  if (e === 1 && tier !== "rules") flags.push("A person approves every output before it's used, because there's no room for error.");
  if (it.planned && ORDER.indexOf(it.planned) > ORDER.indexOf(tier)) flags.push(`Over-engineered: you planned ${lc(TIERS[it.planned])}, and ${lc(TIERS[tier])} fits the problem.`);
  if (tier !== "rules" && tier !== "ml" && rows < 50) flags.push("Fewer than 50 marked examples, so there's little to test answers against. Build a test set before launch.");
  const risk = e <= 2 ? "A wrong answer is costly" : x >= 4 ? "Acting wrongly in other systems" : c >= 4 ? "Misreading messy inputs" : a >= 4 ? "Answers that vary from one run to the next" : "Low: the task is narrow and mistakes are cheap";
  return { score, scoreMax: 100, scoreLabel: "AI fit score", verdict: TIERS[tier], tier, tone: tier === "rules" ? "good" : tier === "agent" ? "warn" : "info", why,
    facts: [["Approach", TIERS[tier]], ["AI fit score", `${score} of 100`], ["Biggest risk", risk], ["Over-engineered", flags.some((f) => f.startsWith("Over")) ? "Yes" : it.planned ? "No" : "Pick what you planned to check"]],
    flags, risk, overbuilt: flags.some((f) => f.startsWith("Over")) };
}
export function summary(rows) {
  const done = rows.filter((r) => r.ready);
  if (!done.length) return "Answer the questions for a problem to see which approach fits it.";
  const by = (t) => done.filter((r) => r.tier === t).length, over = done.filter((r) => r.overbuilt).length;
  return `${done.length} problem${done.length > 1 ? "s" : ""} rated: ${by("rules")} fit rules, ${by("ml")} classic machine learning, ${by("genai")} generative AI and ${by("agent")} an agent.${over ? ` ${over} planned build${over > 1 ? "s are" : " is"} more than the problem needs.` : ""}`;
}
export const HOW = [
  "Rate the problem on four things from 1 to 5: how open-ended it is, how much room there is for a wrong answer, what it has to read and what it has to do. The AI fit score is their weighted average on a 0 to 100 scale.",
  "The score picks the simplest approach that fits. Below 40, rules in code. Below 65 with at least 1,000 marked examples and nothing more than sorting, classic machine learning. From 65 up, when it has to take steps in other tools, an agent. Everything else, generative AI grounded in your own sources.",
  "When there's no room for error, the problem never goes to an agent: either rules, if the task fits them, or a draft that a person approves. The weights and cutoffs are starting points, not standards. Change them to fit your team.",
];
export const MATH = ["Score = (open-ended × 0.30 + room for error × 0.25 + what it reads × 0.25 + what it does × 0.20) ÷ total weight × 20", "No room for error and open-ended 2 or less: rules", "Score under 40: rules", "Score under 65, 1,000+ examples, what it does 2 or less: classic machine learning", "Score 65+, what it does 4+, some room for error: agent", "Otherwise: generative AI"];
export const SAMPLE = () => ({
  title: "Sample: which approach fits five moving company problems (made-up)",
  settings: {},
  items: [
    { id: "f1", name: "Price a move from the inventory list", ambiguity: 2, error_tolerance: 2, context_complexity: 1, action_autonomy: 1, data_volume: 4000, planned: "genai" },
    { id: "f2", name: "Draft replies to quote requests", ambiguity: 4, error_tolerance: 4, context_complexity: 3, action_autonomy: 3, data_volume: 2500, planned: "genai" },
    { id: "f3", name: "Rebook crews when a job runs long", ambiguity: 4, error_tolerance: 3, context_complexity: 3, action_autonomy: 5, data_volume: 300, planned: "agent" },
    { id: "f4", name: "Flag damage claims that look like fraud", ambiguity: 3, error_tolerance: 2, context_complexity: 2, action_autonomy: 1, data_volume: 1800, planned: "" },
    { id: "f5", name: "Approve refunds on cancelled moves", ambiguity: 4, error_tolerance: 1, context_complexity: 4, action_autonomy: 5, data_volume: 600, planned: "agent" },
  ],
});
export const analyze = (s) => analyzeWith({ FIELDS, SETTINGS, run, summary }, s);
