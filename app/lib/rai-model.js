// Responsible AI launch gate: five controls rated not done, partial or checked, and a pass bar that rises with
// what the product touches. It can stand as a gate on the launch checklist, the way the eval scorecard does.
import { analyzeWith, validItems } from "./guided-model.js";
export const RKEY = "rai";
export const validRA = validItems;
export const ITEM = ["AI feature", "AI features"];
const LV = [["0", "Not done"], ["1", "Partly done"], ["2", "Done and checked"]];
export const CONTROLS = [
  { id: "pii_redaction", label: "Personal data masked", ask: "Is personal data masked before the model sees it?", help: "Names, addresses, account numbers and the like are removed or replaced, and someone checked that it works.", why: "Counts up to 2 of 10 points. Finance, health or legal needs it done and checked.", fix: "Mask personal data before it reaches the model, and test that it holds." },
  { id: "prompt_injection_defense", label: "Prompt injection defense", ask: "Is it protected against prompt injection?", help: "Text in a document, email or web page can't make it ignore its instructions or leak data, and someone tried to break it.", why: "Counts up to 2 of 10 points. Every product needs at least some, whatever its score.", fix: "Add prompt injection defenses and try to break them before launch." },
  { id: "protected_class_bias_eval", label: "Bias tested", ask: "Has it been tested for unfair treatment of protected groups?", help: "Answers were compared across groups such as age, gender, race or disability, where they could differ.", why: "Counts up to 2 of 10 points.", fix: "Test answers across protected groups and fix any gaps." },
  { id: "zero_data_retention_contract", label: "Data retention agreed", ask: "Does your contract say the provider doesn't keep or train on your data?", help: "A signed term with the model provider, not only a setting.", why: "Counts up to 2 of 10 points.", fix: "Get the provider's data retention terms in writing." },
  { id: "output_moderation_filter", label: "Output filtered", ask: "Are harmful or off-limits answers filtered before people see them?", help: "A check on what comes out, not only on what goes in.", why: "Counts up to 2 of 10 points.", fix: "Filter answers for harmful or off-limits content before people see them." },
];
// Picked when nothing in the item is written, sorted or decided by AI: there is nothing to audit, so nothing to block.
export const NO_AI = "no_ai";
export const DOMAINS = [[NO_AI, "No AI in it"], ["general", "General use"], ["finance_health_legal", "Finance, health or legal"], ["minors_critical_infra", "Children or critical systems"]];
export const FIELDS = [
  { id: "regulatory_domain", label: "What it touches", type: "enum", ask: "What does the product touch?", help: "The stricter the area, the higher the bar.", why: "Sets the bar: none if there's no AI in it, 70 for general use, 90 for finance, health or legal, 100 for children or critical systems.", opts: DOMAINS },
  ...CONTROLS.map((c) => ({ id: c.id, label: c.label, type: "level3", ask: c.ask, help: c.help, why: c.why, opts: LV })),
];
export const SETTINGS = [
  { id: "general_min", label: "Pass bar: general use", def: 70, min: 0, max: 100, step: 5 },
  { id: "regulated_min", label: "Pass bar: finance, health or legal", def: 90, min: 0, max: 100, step: 5 },
  { id: "critical_min", label: "Pass bar: children or critical systems", def: 100, min: 0, max: 100, step: 5 },
];
export function run(it, S) {
  const v = Object.fromEntries(CONTROLS.map((c) => [c.id, +it[c.id]]));
  const score = Math.round((Object.values(v).reduce((a, x) => a + x, 0) / 10) * 100);
  const d = it.regulatory_domain;
  const bar = d === "minors_critical_infra" ? S.critical_min : d === "finance_health_legal" ? S.regulated_min : S.general_min;
  const why = [];
  if (score < bar) why.push(`The score is ${score}, under the bar of ${bar} for ${DOMAINS.find((x) => x[0] === d)?.[1].toLowerCase() || "general use"}.`);
  if (d === "finance_health_legal" && v.pii_redaction < 2) why.push("Finance, health or legal needs personal data masked and checked.");
  if (v.prompt_injection_defense < 1) why.push("Every product needs at least some prompt injection defense.");
  const pass = !why.length;
  const flags = CONTROLS.filter((c) => v[c.id] < 2).map((c) => (v[c.id] === 1 ? `Partly done: ${c.fix}` : c.fix));
  return { score, scoreMax: 100, scoreLabel: "Governance score", verdict: pass ? "Pass" : "Block launch", tone: pass ? "good" : "bad", pass, bar,
    why: pass ? `Meets the bar of ${bar} for ${DOMAINS.find((x) => x[0] === d)?.[1].toLowerCase()}.` : why.join(" "),
    facts: [["Governance score", `${score} of 100`], ["Bar", String(bar)], ["Launch", pass ? "Pass" : "Blocked"], ["Controls to finish", String(flags.length)]], flags };
}
export function summary(rows) {
  const none = rows.filter((r) => r.exempt), off = none.length, done = rows.filter((r) => r.ready && !r.exempt);
  const rest = off ? `${off > 1 ? `${off} items have no AI in them` : `${none[0].name || "One item"} has no AI in it`}, so there's nothing to audit.` : "";
  if (!done.length && off) return rest;
  if (!done.length) return "Answer the questions for an AI feature to see whether it can launch.";
  const blocked = done.filter((r) => !r.pass);
  return blocked.length ? `${blocked.length} of ${done.length} AI feature${done.length > 1 ? "s are" : " is"} blocked from launch. ${blocked[0].name || "The first"}: ${blocked[0].why}${rest ? " " + rest : ""}` : `All ${done.length} AI feature${done.length > 1 ? "s pass" : " passes"} the responsible AI gate.${rest ? " " + rest : ""}`;
}
// What the launch checklist reads: every answered feature passes.
export const gate = (s) => { const a = analyze(s), done = a.rows.filter((r) => r.ready); return { done: done.length > 0 && done.every((r) => r.pass), blocked: done.filter((r) => !r.pass).length, label: !done.length ? "Not checked yet" : done.every((r) => r.pass) ? "Passes" : "Blocked" }; };
export const HOW = [
  "Rate five controls as not done (0), partly done (1) or done and checked (2). The governance score is the total out of 10, as a percentage.",
  "The bar depends on what the product touches: 70 for general use, 90 for finance, health or legal (with personal data masked and checked), and 100 for children or critical systems. Every AI feature also needs at least some prompt injection defense, whatever its score.",
  "If there's no AI in it, say so in the first question. The other questions don't apply, and it isn't blocked.",
  "The bars are starting points, not legal advice or a standard. Check what applies to your product with someone who knows the rules where you operate.",
];
export const MATH = ["Governance score = sum of the five controls (0 to 2 each) ÷ 10 × 100", "General use: score ≥ 70 and prompt injection defense at least partly done", "Finance, health or legal: score ≥ 90, personal data masking done and checked, injection defense at least partly done", "Children or critical systems: score = 100"];
export const SAMPLE = () => ({
  title: "Sample: launch gate for a moving company's AI features (made-up)",
  settings: {},
  items: [
    { id: "g1", name: "Draft replies to quote requests", regulatory_domain: "general", pii_redaction: 2, prompt_injection_defense: 1, protected_class_bias_eval: 1, zero_data_retention_contract: 2, output_moderation_filter: 2 },
    { id: "g2", name: "Damage claim triage", regulatory_domain: "finance_health_legal", pii_redaction: 1, prompt_injection_defense: 2, protected_class_bias_eval: 2, zero_data_retention_contract: 2, output_moderation_filter: 2 },
    { id: "g3", name: "Website chat about moving dates", regulatory_domain: "general", pii_redaction: 2, prompt_injection_defense: 0, protected_class_bias_eval: 2, zero_data_retention_contract: 2, output_moderation_filter: 2 },
  ],
});
// An item with no AI in it skips the five controls. Everything else goes through the shared math.
const exempt = (it) => ({ ...it, ready: true, exempt: true, missing: [], skip: CONTROLS.map((c) => c.id), score: null, scoreLabel: "Governance score", verdict: "Nothing to audit", tone: "none", pass: true, bar: null,
  why: "There's no AI in it, so the five controls don't apply.", facts: [["Launch", "Not blocked by this audit"]], flags: [] });
export function analyze(s) {
  const a = analyzeWith({ FIELDS, SETTINGS, run, summary }, s);
  const rows = a.rows.map((r, i) => (r.regulatory_domain === NO_AI ? exempt(s.items[i]) : r));
  return { ...a, rows, summary: summary(rows), done: rows.filter((r) => r.ready).length };
}
