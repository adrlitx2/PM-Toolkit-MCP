// The PRD's optional AI spec: what must always be true, what the model does, what it reads, the quality and speed
// bars, the fallback and who approves what. Scored on its own, so a PRD without AI is never marked down for it,
// and exported as JSON for the agent team builder and coding agents.
export const blankAI = () => ({ on: false, rules: "", tasks: "", sources: "", min_pass: "", max_latency: "", confidence: "", fallback: "", gates: "" });
const lines = (s) => String(s || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
const num = (v) => (v === "" || v == null || !Number.isFinite(+v) ? null : +v);
// A share is kept as a fraction, so 95 typed for 95% counts as 0.95.
export const frac = (v) => { const n = num(v); return n != null && n > 1 && n <= 100 ? n / 100 : n; };
export const AI_FIELDS = [
  { id: "rules", label: "Hard rules", type: "list", ask: "What must always be true, whatever the model says?", help: "One a line. Checks that code enforces, like formats, limits or fields that can't be empty.", why: "Worth 20 of the 100 points. Rules belong in code, so the model never has to get them right." },
  { id: "tasks", label: "What the model does", type: "list", ask: "What does the model itself do?", help: "One a line. The judgment steps, like drafting, summarizing or classifying.", why: "Worth 20 points. Naming them keeps everything else in plain code." },
  { id: "sources", label: "What it reads", type: "list", optional: true, ask: "What does it read to ground its answers?", help: "One a line. The documents, records or systems it draws on.", why: "Not scored, but the agent team builder uses it to give agents the right apps." },
  { id: "min_pass", label: "Eval pass bar", type: "pct", ask: "What share of eval tests must pass before it ships?", help: "Like 95%. The AI eval scorecard checks it.", why: "Worth 20 points. Without a bar, nobody can say it's ready." },
  { id: "max_latency", label: "Slowest answer allowed", type: "int", ask: "How long can an answer take, at most?", help: "In milliseconds. 3,000 is three seconds.", why: "Worth 10 points, with the approval steps." },
  { id: "confidence", label: "Confidence to act alone", type: "pct", optional: true, ask: "How sure must the model be to act without a person?", help: "Like 85%. Below it, a person checks. Leave blank if a person always checks.", why: "Not scored. The agent controls planner suggests one from the cost of a mistake." },
  { id: "fallback", label: "Fallback", type: "text", ask: "What happens when it can't answer, or isn't sure?", help: "Like: hand off to a person, show a form, or say it can't help.", why: "Worth 20 points. Every AI feature needs a way out." },
  { id: "gates", label: "Human approvals", type: "list", ask: "Which steps need a person's yes before they happen?", help: "One a line. Like sending to a customer, spending money or deleting records.", why: "Worth 10 points, with the speed limit." },
];
// Completeness: 20 points each for hard rules, model tasks, a pass bar and a fallback, and 20 for approvals plus a
// speed limit. 100 means the spec is ready to hand to an agent team.
export function aiCheck(ai) {
  const a = { ...blankAI(), ...(ai || {}) };
  const parts = [
    { label: "Hard rules", pts: 20, ok: lines(a.rules).length > 0 },
    { label: "What the model does", pts: 20, ok: lines(a.tasks).length > 0 },
    { label: "An eval pass bar", pts: 20, ok: (num(a.min_pass) || 0) > 0 },
    { label: "A fallback", pts: 20, ok: String(a.fallback || "").trim().length > 0 },
    { label: "Human approvals and a speed limit", pts: 20, ok: lines(a.gates).length > 0 && (num(a.max_latency) || 0) > 0 },
  ];
  const score = parts.reduce((x, p) => x + (p.ok ? p.pts : 0), 0);
  return { on: !!a.on, score, ready: score === 100, parts };
}
export function aiJSON(ai, name, job) {
  const a = { ...blankAI(), ...(ai || {}) }, c = aiCheck(a);
  return { feature_name: name || "", user_job_to_be_done: job || "", deterministic_rules: lines(a.rules), probabilistic_tasks: lines(a.tasks), grounding_sources: lines(a.sources),
    min_eval_pass_rate: frac(a.min_pass), max_latency_ms: num(a.max_latency), confidence_threshold: frac(a.confidence), fallback_behavior: String(a.fallback || "").trim(), human_approval_gates: lines(a.gates),
    completeness_score: c.score, agent_ready: c.ready };
}
export function aiMarkdown(ai, name, job) {
  const a = { ...blankAI(), ...(ai || {}) }; if (!a.on) return [];
  const c = aiCheck(a), j = aiJSON(a, name, job), li = (x) => (x.length ? x.map((v) => `- ${v}`) : ["- Not set"]);
  return ["## AI spec", `Completeness ${c.score} of 100${c.ready ? ", ready for an agent team" : ""}.`, "", "**Hard rules (enforced in code)**", ...li(j.deterministic_rules), "", "**What the model does**", ...li(j.probabilistic_tasks), "",
    "**What it reads**", ...li(j.grounding_sources), "", `**Eval pass bar:** ${j.min_eval_pass_rate == null ? "Not set" : Math.round(j.min_eval_pass_rate * 100) + "%"} · **Slowest answer:** ${j.max_latency_ms == null ? "Not set" : j.max_latency_ms + " ms"} · **Confidence to act alone:** ${j.confidence_threshold == null ? "Not set" : Math.round(j.confidence_threshold * 100) + "%"}`, "",
    `**Fallback:** ${j.fallback_behavior || "Not set"}`, "", "**Human approvals**", ...li(j.human_approval_gates), "", "```json", JSON.stringify(j, null, 2), "```", ""];
}
