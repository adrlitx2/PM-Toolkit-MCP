// Sample data, kept apart from the tool so other tools can seed it without mounting the app.
import { article } from "./story-model.js";
import { blankAI, aiMarkdown } from "./aispec-model.js";
import { unset } from "./checks.js";
export const blank = () => ({
  problem: "", who: "", evidence: "", goal: "", nonGoals: "", inScope: "", outScope: "",
  metrics: [], stories: [], risks: [], questions: "", launch: { date: "", rollout: "", comms: "" }, owner: "", status: "Draft", ai: blankAI(),
});
export const SAMPLE = () => ({
  current: "s1",
  docs: {
    s1: {
      ...blank(),
      problem: "Leads from the website form get typed into the CRM by hand, often hours later. Some never make it in, and the slowest replies lose the job to a faster mover.",
      who: "Sales coordinators who work the inbound queue, and the customers waiting on a quote.",
      evidence: "Made-up sample: in a two-week spot check, 1 in 12 web leads had no CRM record and the median first reply took 4 hours.",
      goal: "Every web lead lands in the CRM within a minute, with the move details filled in.",
      nonGoals: "Changing the quote form itself. Auto-replying to customers.",
      inScope: "Form-to-CRM sync, duplicate check by phone and email, alert when a sync fails.",
      outScope: "Phone leads. Third-party lead marketplaces.",
      metrics: [
        { id: "m1", name: "Web leads missing from CRM", baseline: 8, target: 0, unit: "%", track: true },
        { id: "m2", name: "Median time to first reply", baseline: 240, target: 30, unit: "min", track: true },
      ],
      stories: [
        { id: "u1", as: "sales coordinator", want: "new web leads to appear in the CRM on their own", so: "I can call while the customer is still shopping", pri: "Must", ac: "Given a submitted web form\nWhen the form posts\nThen a CRM lead exists within 60 seconds with name, phone, email, move date and sizes" },
        { id: "u2", as: "sales coordinator", want: "duplicates merged by phone or email", so: "two people don't call the same customer", pri: "Should", ac: "Given an existing lead with the same phone or email\nWhen a new form arrives\nThen the new details are added to that lead and no new lead is made" },
      ],
      risks: [
        { id: "r1", text: "CRM API rate limits during evening spikes", likelihood: 3, impact: 3, plan: "Queue and retry with an alert after 5 minutes" },
        { id: "r2", text: "Form fields don't map cleanly to CRM fields", likelihood: 2, impact: 4, plan: "Field map reviewed with sales before build" },
      ],
      questions: "Who gets the alert when a sync fails after hours?",
      launch: { date: "", rollout: "One week in parallel with manual entry, then manual entry stops", comms: "Short walkthrough at the sales stand-up" },
      owner: "Product",
      status: "In review",
    },
  },
});

const fmt = (n, d = 0) => Number.isFinite(+n) ? Number(n).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d }) : "–";
export const validPRD = (v) => !!v?.docs;

// Readiness: weighted checks, so a PRD with a clear problem and real targets scores higher than a long one.
export const CHECKS = [
  { w: 15, label: "Problem in plain words", ok: (d) => d.problem.trim().length > 40 },
  { w: 10, label: "Evidence behind it", ok: (d) => d.evidence.trim().length > 20 },
  { w: 10, label: "Who it's for", ok: (d) => d.who.trim().length > 10 },
  { w: 10, label: "One clear goal", ok: (d) => d.goal.trim().length > 15 },
  { w: 15, label: "Metrics with a baseline and target", ok: (d) => d.metrics.some((m) => m.name && m.baseline !== "" && m.target !== "") },
  { w: 10, label: "What's out of scope", ok: (d) => (d.outScope + d.nonGoals).trim().length > 10 },
  { w: 15, label: "Stories with acceptance criteria", ok: (d) => d.stories.length > 0 && d.stories.every((s) => s.ac.trim().length > 20) },
  { w: 10, label: "Risks with a plan", ok: (d) => d.risks.length > 0 && d.risks.every((r) => r.plan.trim() && !unset(r.likelihood) && !unset(r.impact)) },
  { w: 5, label: "Launch plan", ok: (d) => (d.launch.rollout + d.launch.comms).trim().length > 10 },
];
export const readiness = (d) => CHECKS.reduce((a, c) => a + (c.ok(d) ? c.w : 0), 0);

export function markdown(d, it, lane) {
  const L = [];
  L.push(`# PRD: ${it ? it.name : "Untitled"}`, "", `Status: ${d.status}${d.owner ? ` · Owner: ${d.owner}` : ""}`, "");
  if (it) L.push(`## Why now`, `Ranked #${it.rank} in the prioritization studio (score ${fmt(it.total)}, RICE ${fmt(it.rice)}). Effort about ${fmt(it.effort, 1)} person-weeks.${lane ? ` Roadmap: ${lane}.` : ""}`, "");
  const sec = (h, t) => t && t.trim() && L.push(`## ${h}`, t.trim(), "");
  sec("Problem", d.problem); sec("Who it's for", d.who); sec("Evidence", d.evidence); sec("Goal", d.goal);
  if (d.metrics.length) L.push("## Success metrics", "| Metric | Baseline | Target |", "|---|---|---|", ...d.metrics.map((m) => `| ${m.name} | ${m.baseline}${m.unit ? " " + m.unit : ""} | ${m.target}${m.unit ? " " + m.unit : ""} |`), "");
  sec("Non-goals", d.nonGoals); sec("In scope", d.inScope); sec("Out of scope", d.outScope);
  if (d.stories.length) {
    L.push("## Requirements");
    d.stories.forEach((s, i) => L.push(``, `### ${i + 1}. ${s.pri}: As ${article(s.as)} ${s.as}, I want ${s.want}, so that ${s.so}.`, "", "Acceptance criteria:", "```", s.ac.trim(), "```"));
    L.push("");
  }
  if (d.risks.length) L.push("## Risks", "| Risk | Likelihood | Impact | Score | Plan |", "|---|---|---|---|---|",
    ...[...d.risks].sort((a, b) => (unset(a.likelihood) || unset(a.impact)) - (unset(b.likelihood) || unset(b.impact)) || b.likelihood * b.impact - a.likelihood * a.impact).map((r) => `| ${r.text} | ${r.likelihood === "" ? "–" : r.likelihood} | ${r.impact === "" ? "–" : r.impact} | ${unset(r.likelihood) || unset(r.impact) ? "Not rated" : r.likelihood * r.impact} | ${r.plan} |`), "");
  sec("Open questions", d.questions);
  if ((d.launch.date + d.launch.rollout + d.launch.comms).trim()) L.push("## Launch", d.launch.date && `Target date: ${d.launch.date}`, d.launch.rollout && `Rollout: ${d.launch.rollout}`, d.launch.comms && `Communication: ${d.launch.comms}`, "");
  const aiMd = aiMarkdown(d.ai, it ? it.name : "", d.goal);
  if (aiMd.length) L.push("", ...aiMd);
  return L.filter((x) => x !== false && x != null).join("\n");
}

