// AI UX trust audit: six patterns that help people trust an AI feature the right amount, neither too much nor
// too little. Each one present or missing, with the missing ones in the order to add them.
import { analyzeWith, validItems } from "./guided-model.js";
export const TKEY = "aitrust";
export const validT = validItems;
export const ITEM = ["AI screen", "AI screens"];
// In the order to add them when they're missing: people need to know it's AI and have a way out before the rest.
export const PATTERNS = [
  { id: "discloses_ai_generation", label: "Says it's AI", ask: "Does the screen say the answer was made by AI?", help: "A plain label people notice, not only in the terms.", why: "Each pattern in place adds about 17 points to the trust score.", fix: "Label AI-made answers where people read them." },
  { id: "has_graceful_fallback_ui", label: "A way out", ask: "When the AI can't help, does the screen offer another way?", help: "A clear message and a next step, like a form or a person, instead of a wrong answer or a dead end.", why: "Each pattern in place adds about 17 points to the trust score.", fix: "Add a fallback: say when it can't help and offer another way." },
  { id: "has_one_click_edit_or_undo", label: "Edit or undo", ask: "Can people edit or undo what the AI did in one step?", help: "Change the draft, or roll back the action, without starting over.", why: "Each pattern in place adds about 17 points to the trust score.", fix: "Let people edit or undo the AI's work in one step." },
  { id: "shows_source_citations", label: "Shows sources", ask: "Does it show where the answer came from?", help: "Links or quotes from the documents or records it used.", why: "Each pattern in place adds about 17 points to the trust score.", fix: "Show the sources behind each answer." },
  { id: "displays_confidence_or_uncertainty", label: "Shows how sure it is", ask: "Does it say when it isn't sure?", help: "A note, a highlight or a lower-confidence label when the answer is shaky.", why: "Each pattern in place adds about 17 points to the trust score.", fix: "Flag answers the model is unsure about." },
  { id: "captures_thumbs_up_down_feedback", label: "Asks for feedback", ask: "Can people say whether the answer helped?", help: "A thumbs up or down, or a short note, that reaches the team.", why: "Each pattern in place adds about 17 points to the trust score.", fix: "Add a quick way to say whether the answer helped, and read it weekly." },
];
export const FIELDS = PATTERNS.map((p) => ({ id: p.id, label: p.label, type: "bool", ask: p.ask, help: p.help, why: p.why }));
export const SETTINGS = [
  { id: "calibrated_from", label: "Calibrated from this score", def: 83, min: 0, max: 100, step: 1 },
  { id: "partial_from", label: "Partial from this score", def: 50, min: 0, max: 100, step: 1 },
];
export function run(it, S) {
  const have = PATTERNS.filter((p) => +it[p.id] === 1);
  const score = Math.round((have.length / 6) * 100);
  const verdict = score >= S.calibrated_from ? "Calibrated" : score >= S.partial_from ? "Partial" : "Black box risk";
  const flags = PATTERNS.filter((p) => +it[p.id] !== 1).map((p) => p.fix);
  return { score, scoreMax: 100, scoreLabel: "Trust score", verdict, tone: verdict === "Calibrated" ? "good" : verdict === "Partial" ? "warn" : "bad",
    why: flags.length ? `${have.length} of 6 patterns. Add next: ${PATTERNS.find((p) => +it[p.id] !== 1).label}.` : "All six patterns are in place.",
    facts: [["Trust score", `${score} of 100`], ["Tier", verdict], ["Patterns in place", `${have.length} of 6`]], flags };
}
export function summary(rows) {
  const done = rows.filter((r) => r.ready);
  if (!done.length) return "Answer the questions for an AI screen to see how well it earns trust.";
  const bb = done.filter((r) => r.verdict === "Black box risk").length, cal = done.filter((r) => r.verdict === "Calibrated").length;
  return `${done.length} AI screen${done.length > 1 ? "s" : ""} checked: ${cal} calibrated, ${done.length - cal - bb} partial and ${bb} at risk of reading as a black box.`;
}
export const HOW = [
  "Mark which of six trust patterns each AI screen has. The trust score is the share in place, out of 100: 83 and up is calibrated (five or six patterns), 50 to 82 is partial, and under 50 is a black box risk.",
  "Missing patterns are listed in the order to add them, starting with saying it's AI and giving people a way out. That order and the cutoffs are starting points, not a standard.",
];
export const MATH = ["Trust score = patterns in place ÷ 6 × 100, rounded", "Calibrated ≥ 83, partial 50 to 82, black box risk < 50"];
export const SAMPLE = () => ({
  title: "Sample: trust patterns on a moving company's AI screens (made-up)",
  settings: {},
  items: [
    { id: "t1", name: "Quote reply drafts for the sales team", shows_source_citations: 1, displays_confidence_or_uncertainty: 0, has_one_click_edit_or_undo: 1, has_graceful_fallback_ui: 1, captures_thumbs_up_down_feedback: 1, discloses_ai_generation: 1 },
    { id: "t2", name: "Instant quote from photos, for customers", shows_source_citations: 0, displays_confidence_or_uncertainty: 1, has_one_click_edit_or_undo: 1, has_graceful_fallback_ui: 0, captures_thumbs_up_down_feedback: 0, discloses_ai_generation: 1 },
    { id: "t3", name: "Website chat", shows_source_citations: 0, displays_confidence_or_uncertainty: 0, has_one_click_edit_or_undo: 0, has_graceful_fallback_ui: 1, captures_thumbs_up_down_feedback: 1, discloses_ai_generation: 0 },
  ],
});
export const analyze = (s) => analyzeWith({ FIELDS, SETTINGS, run, summary }, s);
