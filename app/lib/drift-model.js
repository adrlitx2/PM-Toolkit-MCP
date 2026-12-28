// Model drift and hallucination tracker: compare an AI feature's quality, fallbacks, overrides and speed now
// with the baseline you launched on, and say whether to roll back, look into it or leave it alone.
import { analyzeWith, validItems, r1 } from "./guided-model.js";
export const XKEY = "drift";
export const validX = validItems;
export const ITEM = ["AI feature", "AI features"];
export const FIELDS = [
  { id: "baseline_eval_pass_rate", label: "Eval pass rate at launch", type: "pct", ask: "What share of eval tests passed at launch?", help: "From the AI eval scorecard, when you shipped or last retuned.", why: "The starting point for the eval drop, which counts 3 points for each point lost." },
  { id: "current_eval_pass_rate", label: "Eval pass rate now", type: "pct", ask: "What share passes now?", help: "The same tests, run again on the live prompt and model.", why: "A drop of 5 points or more is critical on its own." },
  { id: "baseline_fallback_rate", label: "Fallbacks at launch", type: "pct", ask: "At launch, what share of requests fell back?", help: "Times it said it couldn't help or handed off to a person or a rule.", why: "The starting point for the fallback rise." },
  { id: "current_fallback_rate", label: "Fallbacks now", type: "pct", ask: "What share falls back now?", help: "Over the last week or so.", why: "Each point of rise counts 2 points." },
  { id: "baseline_override_rate", label: "Overrides at launch", type: "pct", ask: "At launch, what share of answers did people change or vote down?", help: "Edits, undos or thumbs down. This is the baseline, so a steady rate doesn't read as drift.", why: "The starting point, so a rate that has always been high doesn't count as drift." },
  { id: "user_override_or_downvote_rate", label: "Overrides now", type: "pct", ask: "What share do people change or vote down now?", help: "The same measure over the last week or so.", why: "Each point of rise over launch counts 1.5 points." },
  { id: "p95_latency_ms", label: "Slowest 5% now", type: "int", ask: "How long do the slowest 5% of answers take now?", help: "The 95th percentile, in milliseconds. 1,000 is one second.", why: "Compared with the target: twice the target adds 25 points." },
  { id: "target_latency_ms", label: "Speed target", type: "int", ask: "What's your target for that?", help: "In milliseconds.", why: "Without a target, speed isn't checked." },
];
export const SETTINGS = [
  { id: "w_eval", label: "Weight: each point of eval drop", def: 3, min: 0, max: 10, step: 0.5 },
  { id: "w_fallback", label: "Weight: each point of fallback rise", def: 2, min: 0, max: 10, step: 0.5 },
  { id: "w_override", label: "Weight: each point of override rise", def: 1.5, min: 0, max: 10, step: 0.5 },
  { id: "w_latency", label: "Points for running twice the speed target", def: 25, min: 0, max: 100, step: 1 },
  { id: "critical_from", label: "Critical from this index", def: 50, min: 0, max: 100, step: 1 },
  { id: "critical_drop", label: "Critical at this eval drop (points)", def: 5, min: 0, max: 100, step: 0.5 },
  { id: "warning_from", label: "Warning from this index", def: 25, min: 0, max: 100, step: 1 },
];
const FIX = {
  quality: "Roll back to the last good prompt or model, then rerun the golden test set to find what broke.",
  fallback: "Look at the new requests it can't handle. Add them to the test set, then widen the instructions or the sources.",
  override: "Read the answers people changed or voted down this week, and add the patterns to the test set.",
  latency: "Find what slowed down: longer inputs, a busier model or added steps. Cache repeated input or trim the prompt.",
};
export function run(it, S) {
  const drop = Math.max(0, (+it.baseline_eval_pass_rate - +it.current_eval_pass_rate) * 100);
  const spike = Math.max(0, (+it.current_fallback_rate - +it.baseline_fallback_rate) * 100);
  const over = Math.max(0, (+it.user_override_or_downvote_rate - +it.baseline_override_rate) * 100);
  const tgt = +it.target_latency_ms, lat = tgt > 0 ? Math.max(0, ((+it.p95_latency_ms - tgt) / tgt) * S.w_latency) : 0;
  const parts = { quality: drop * S.w_eval, fallback: spike * S.w_fallback, override: over * S.w_override, latency: lat };
  const index = Math.min(100, r1(parts.quality + parts.fallback + parts.override + parts.latency));
  const status = index >= S.critical_from || drop >= S.critical_drop ? "Critical" : index >= S.warning_from ? "Warning" : "Healthy";
  const top = Object.entries(parts).sort((a, b) => b[1] - a[1])[0];
  const cause = top[1] > 0 ? top[0] : null;
  const flags = status === "Healthy" ? [] : Object.entries(parts).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]).map(([k]) => FIX[k]);
  if (!tgt) flags.push("Set a speed target to check latency.");
  const NAME = { quality: "Eval quality dropped", fallback: "More fallbacks", override: "More overrides and down votes", latency: "Slower answers" };
  return { score: index, scoreMax: 100, scoreLabel: "Drift index", verdict: status, tone: status === "Healthy" ? "good" : status === "Warning" ? "warn" : "bad", parts, drop, spike, over, cause,
    why: status === "Healthy" ? "No meaningful change from launch." : `${status === "Critical" ? "Roll back and audit the test set." : "Look into it and retune."} Main cause: ${NAME[cause].toLowerCase()}.`,
    facts: [["Drift index", `${index} of 100`], ["Status", status], ["Main cause", cause ? NAME[cause] : "None"], ["Eval drop", `${r1(drop)} points`], ["Fallback rise", `${r1(spike)} points`], ["Override rise", `${r1(over)} points`]], flags };
}
export function summary(rows) {
  const done = rows.filter((r) => r.ready);
  if (!done.length) return "Answer the questions for an AI feature to see whether it has drifted since launch.";
  const crit = done.filter((r) => r.verdict === "Critical"), warn = done.filter((r) => r.verdict === "Warning");
  return crit.length ? `${crit.length} AI feature${crit.length > 1 ? "s need" : " needs"} a rollback: ${crit.map((r) => r.name).join(", ")}.${warn.length ? ` ${warn.length} more to look into.` : ""}` : warn.length ? `${warn.length} AI feature${warn.length > 1 ? "s" : ""} to look into, none critical.` : `All ${done.length} AI features are holding steady.`;
}
export const HOW = [
  "Compare each AI feature now with its baseline: eval pass rate, fallbacks, overrides and down votes, and speed. Only changes count, so a feature that has always had some down votes doesn't read as drift.",
  "The drift index adds 3 points for each point the eval pass rate dropped, 2 for each point fallbacks rose, 1.5 for each point overrides rose, and 25 for running at twice the speed target (more beyond that), capped at 100. 50 and up, or an eval drop of 5 points or more, is critical. 25 and up is a warning.",
  "The weights and cutoffs are starting points, not standards. Change them to fit your team.",
];
export const MATH = ["Eval drop = max(0, pass rate at launch − now) × 100", "Fallback rise = max(0, fallbacks now − at launch) × 100", "Override rise = max(0, overrides now − at launch) × 100", "Latency points = max(0, (slowest 5% − target) ÷ target × 25)", "Drift index = min(100, eval drop × 3 + fallback rise × 2 + override rise × 1.5 + latency points)", "Critical: index ≥ 50 or eval drop ≥ 5. Warning: index ≥ 25"];
export const SAMPLE = () => ({
  title: "Sample: drift check on a moving company's AI features (made-up)",
  settings: {},
  items: [
    { id: "x1", name: "Draft replies to quote requests", baseline_eval_pass_rate: 0.94, current_eval_pass_rate: 0.93, baseline_fallback_rate: 0.04, current_fallback_rate: 0.05, baseline_override_rate: 0.34, user_override_or_downvote_rate: 0.34, p95_latency_ms: 4200, target_latency_ms: 5000 },
    { id: "x2", name: "Quote from inventory photos", baseline_eval_pass_rate: 0.88, current_eval_pass_rate: 0.86, baseline_fallback_rate: 0.1, current_fallback_rate: 0.17, baseline_override_rate: 0.2, user_override_or_downvote_rate: 0.24, p95_latency_ms: 9000, target_latency_ms: 8000 },
    { id: "x3", name: "Website chat", baseline_eval_pass_rate: 0.91, current_eval_pass_rate: 0.83, baseline_fallback_rate: 0.08, current_fallback_rate: 0.09, baseline_override_rate: 0.12, user_override_or_downvote_rate: 0.15, p95_latency_ms: 2500, target_latency_ms: 3000 },
  ],
});
export const analyze = (s) => analyzeWith({ FIELDS, SETTINGS, run, summary }, s);
