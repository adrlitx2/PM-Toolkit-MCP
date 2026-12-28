// AI unit economics: what each run of an AI feature costs in tokens and in human review, what a month costs at
// your volume, and whether the value it brings covers it. Prices are yours to enter; none are assumed.
import { analyzeWith, validItems, r2, money } from "./guided-model.js";
export const CKEY = "aicost";
export const validC = validItems;
export const ITEM = ["AI feature", "AI features"];
export const FIELDS = [
  { id: "monthly_active_users", label: "Monthly users", type: "int", ask: "How many people use it in a month?", help: "Monthly active users of this feature.", why: "Users times runs per user gives the runs a month, which the cost per run is multiplied by." },
  { id: "runs_per_user_month", label: "Runs per user", type: "num", ask: "How many times does each person run it in a month?", help: "Each run is one call to the model. An average is fine.", why: "Users times runs per user gives the runs a month." },
  { id: "avg_input_tokens", label: "Input tokens", type: "int", ask: "How many tokens go in on an average run?", help: "Prompt, instructions and any documents you send. Roughly 750 words is 1,000 tokens.", why: "Input tokens times the input price, less the cache discount, is the biggest part of most bills." },
  { id: "avg_output_tokens", label: "Output tokens", type: "int", ask: "How many tokens come back on an average run?", help: "The length of a typical answer.", why: "Output tokens usually cost several times more per token than input." },
  { id: "input_cost_per_1m", label: "Input price", type: "money", ask: "What does your model charge per million input tokens?", help: "From your provider's current price list, in dollars.", why: "The price per million input tokens. Prices change, so check your provider's list." },
  { id: "output_cost_per_1m", label: "Output price", type: "money", ask: "What does it charge per million output tokens?", help: "From the same price list.", why: "The price per million output tokens." },
  { id: "cache_hit_rate", label: "Cache hits", type: "pct", ask: "What share of input is served from a prompt cache?", help: "Repeated instructions or documents that the provider can cache. 0% if you don't cache.", why: "Cached input is charged at a discount, so a high cache share cuts the input cost." },
  { id: "cache_discount", label: "Cache discount", type: "pct", ask: "How much cheaper is cached input?", help: "From your provider's price list. 90% means cached input costs a tenth.", why: "How much less cached input costs. 90% means a tenth of the normal price.", def: 0.9 },
  { id: "hitl_escalation_rate", label: "Sent to a person", type: "pct", ask: "What share of runs does a person review?", help: "Runs escalated for a human check.", why: "Each escalated run adds the cost of a review. This is often the biggest cost per run." },
  { id: "hitl_cost_per_review", label: "Cost per review", type: "money", ask: "What does one human review cost?", help: "Their time at their hourly cost. Ten minutes at $60 an hour is $10.", why: "Times the share sent to a person, it's added to every run's cost." },
  { id: "monthly_value_generated", label: "Monthly value", type: "money", ask: "What is it worth in a month?", help: "Money saved or earned each month, from your ROI estimate.", why: "The net, the value left and the break-even volume all compare against this." },
];
export const SETTINGS = [];
export function run(it) {
  const users = +it.monthly_active_users, per = +it.runs_per_user_month, val = +it.monthly_value_generated;
  const runs = users * per;
  const inCost = (+it.avg_input_tokens / 1e6) * +it.input_cost_per_1m * (1 - +it.cache_hit_rate * +it.cache_discount);
  const outCost = (+it.avg_output_tokens / 1e6) * +it.output_cost_per_1m;
  const review = +it.hitl_escalation_rate * +it.hitl_cost_per_review;
  const perRun = inCost + outCost + review, cogs = runs * perRun, net = val - cogs;
  const margin = val > 0 ? ((val - cogs) / val) * 100 : null;
  const breakEven = perRun > 0 ? Math.floor(val / perRun) : null;
  const flags = [];
  if (!runs) flags.push("No runs yet. Add monthly users and runs per user to see the monthly cost.");
  if (val <= 0) flags.push("Add what it's worth in a month to see the return and the margin.");
  if (perRun > 0 && review / perRun > 0.5) flags.push(`Human review is ${Math.round((review / perRun) * 100)}% of the cost of each run. Fewer escalations save more than a cheaper model.`);
  if (runs && breakEven != null && runs > breakEven * 0.8 && net > 0) flags.push("Within 20% of break-even: a jump in use would push the cost past the value.");
  const verdict = !runs || val <= 0 ? "Needs volume and value" : net > 0 ? "Pays for itself" : "Costs more than it brings in";
  return { score: margin == null ? null : Math.round(margin), scoreMax: 100, scoreLabel: "Value left after AI cost", verdict, tone: verdict === "Pays for itself" ? "good" : verdict.startsWith("Costs") ? "bad" : "warn",
    perRun, cogs, net, margin, breakEven, runs, parts: { input: inCost, output: outCost, review },
    why: runs ? `${runs.toLocaleString("en-US")} runs a month at ${money(r2(perRun * 1e4) / 1e4)} each.` : "Add the volume first.",
    facts: [["Cost per run", money(perRun)], ["AI cost a month", money(cogs)], ["Net a month", money(net)], ["Value left after AI cost", margin == null ? "–" : `${Math.round(margin)}%`], ["Runs a month before cost passes value", breakEven == null ? "–" : breakEven.toLocaleString("en-US")]], flags };
}
export function summary(rows) {
  const done = rows.filter((r) => r.ready);
  if (!done.length) return "Answer the questions for an AI feature to see what it costs to run.";
  const cogs = done.reduce((a, r) => a + r.cogs, 0), net = done.reduce((a, r) => a + r.net, 0), loss = done.filter((r) => r.net < 0).length;
  return `${done.length} AI feature${done.length > 1 ? "s" : ""} cost ${money(cogs)} a month to run and leave ${money(net)} a month after AI cost.${loss ? ` ${loss} cost${loss > 1 ? "" : "s"} more than ${loss > 1 ? "they bring" : "it brings"} in.` : ""}`;
}
export const HOW = [
  "Each run costs its input tokens, less any prompt-cache discount, plus its output tokens, plus a share of a human review when runs are escalated. Runs a month are users times runs per user.",
  "Net a month is the value it brings minus the AI cost. The value left after AI cost is that net as a share of the value. The break-even volume is the most runs a month before the AI cost passes the value, if the value stays the same.",
  "Enter your provider's current prices. The tool assumes none.",
];
export const MATH = ["Input cost per run = input tokens ÷ 1,000,000 × input price × (1 − cache hits × cache discount)", "Output cost per run = output tokens ÷ 1,000,000 × output price", "Review cost per run = share sent to a person × cost per review", "AI cost a month = users × runs per user × (input + output + review per run)", "Net = monthly value − AI cost; value left = net ÷ value × 100", "Break-even runs = monthly value ÷ cost per run"];
export const SAMPLE = () => ({
  title: "Sample: running cost of two AI features at a moving company (made-up prices and volumes)",
  settings: {},
  items: [
    { id: "c1", name: "Draft replies to quote requests", monthly_active_users: 12, runs_per_user_month: 75, avg_input_tokens: 3500, avg_output_tokens: 600, input_cost_per_1m: 3, output_cost_per_1m: 15, cache_hit_rate: 0.6, cache_discount: 0.9, hitl_escalation_rate: 0.1, hitl_cost_per_review: 4, monthly_value_generated: 5400 },
    { id: "c2", name: "Quote from inventory photos", monthly_active_users: 400, runs_per_user_month: 2, avg_input_tokens: 9000, avg_output_tokens: 900, input_cost_per_1m: 3, output_cost_per_1m: 15, cache_hit_rate: 0.2, cache_discount: 0.9, hitl_escalation_rate: 0.35, hitl_cost_per_review: 9, monthly_value_generated: 2000 },
  ],
});
export const analyze = (s) => analyzeWith({ FIELDS, SETTINGS, run, summary }, s);
