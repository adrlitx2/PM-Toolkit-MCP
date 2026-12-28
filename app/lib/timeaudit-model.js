// Time audit: where a product manager's week actually goes, against a mix they choose, plus the hours
// lost to hidden costs and the admin hours AI could take back. The target mix is the user's own; nothing is built in.
import { unset } from "./checks.js";
export const TKEY = "timeaudit";
export const validT = (v) => Array.isArray(v?.items) && Array.isArray(v?.lost) && v?.target && typeof v.target === "object";

export const KINDS = [
  { k: "admin", label: "Admin", hint: "Status updates, reports, triage, chasing approvals and other upkeep" },
  { k: "delivery", label: "Delivery", hint: "Specs, backlog, ceremonies and unblocking the team so work ships" },
  { k: "strategy", label: "Strategy", hint: "Roadmap, goals, bets and the thinking behind them" },
  { k: "discovery", label: "Customer time", hint: "Talking to customers, watching them work and reading usage" },
];
export const KIND_NAME = Object.fromEntries(KINDS.map((x) => [x.k, x.label]));
export const AI = [["auto", "AI could do most of it"], ["assist", "AI drafts, I check"], ["none", "Stays with me"]];
export const AI_NAME = Object.fromEntries(AI);
// Share of an activity's hours AI takes back: the same rates as the AI use-case picker.
export const AI_SHARE = { auto: 0.8, assist: 0.4, none: 0 };
export const WEEKS = 4.33;

export const SAMPLE = () => ({
  title: "Sample: a product manager's week (made-up)",
  week: 45,
  target: { admin: 15, delivery: 40, strategy: 20, discovery: 25 },
  items: [
    { id: "t1", name: "Status updates and reports", kind: "admin", hours: 4, ai: "auto" },
    { id: "t2", name: "Email and chat triage", kind: "admin", hours: 5, ai: "assist" },
    { id: "t3", name: "Chasing approvals", kind: "admin", hours: 2, ai: "auto" },
    { id: "t4", name: "Meeting notes and follow-ups", kind: "admin", hours: 2, ai: "auto" },
    { id: "t5", name: "Sprint ceremonies", kind: "delivery", hours: 5, ai: "none" },
    { id: "t6", name: "Specs and backlog", kind: "delivery", hours: 8, ai: "assist" },
    { id: "t7", name: "Unblocking the team", kind: "delivery", hours: 4, ai: "none" },
    { id: "t8", name: "Roadmap and goals", kind: "strategy", hours: 3, ai: "none" },
    { id: "t9", name: "Customer calls", kind: "discovery", hours: 2, ai: "none" },
    { id: "t10", name: "Usage and feedback review", kind: "discovery", hours: 2, ai: "assist" },
  ],
  lost: [
    { id: "l1", name: "Unplanned meetings", hours: 3 },
    { id: "l2", name: "Context switching", hours: 2 },
    { id: "l3", name: "Rework from unclear asks", hours: 2 },
  ],
});

const h = (v) => Math.max(0, +v || 0);
export function analyze(s) {
  const items = s.items.map((i) => ({ ...i, hours: h(i.hours), ai: i.ai || (i.kind === "admin" ? "assist" : "none") }))
    .map((i) => ({ ...i, back: i.hours * (AI_SHARE[i.ai] ?? 0) }));
  const lost = s.lost.map((l) => ({ ...l, hours: h(l.hours) }));
  const planned = items.reduce((t, i) => t + i.hours, 0), lostH = lost.reduce((t, l) => t + l.hours, 0);
  const logged = planned + lostH, week = h(s.week) || logged || 1;
  const tsum = KINDS.reduce((t, x) => t + h(s.target[x.k]), 0);
  // Actual share of the week by kind. Lost hours count as their own slice, so the four kinds plus lost make the whole.
  const mix = KINDS.map((x) => {
    const hrs = items.filter((i) => i.kind === x.k).reduce((t, i) => t + i.hours, 0);
    const pct = logged ? (hrs / logged) * 100 : 0, target = h(s.target[x.k]);
    return { ...x, hours: hrs, pct, target, gap: pct - target, gapHours: ((pct - target) / 100) * logged };
  });
  const lostPct = logged ? (lostH / logged) * 100 : 0;
  const back = items.reduce((t, i) => t + i.back, 0);
  const adminBack = items.filter((i) => i.kind === "admin").reduce((t, i) => t + i.back, 0);
  const by = Object.fromEntries(mix.map((m) => [m.k, m]));
  // Where the hours AI takes back would do the most good: the kind furthest under its target.
  const under = mix.filter((m) => m.k !== "admin" && m.gap < 0).sort((a, b) => a.gap - b.gap);
  const moveTo = under[0] || null;
  const after = mix.map((m) => {
    const hrs = Math.max(0, m.hours - items.filter((i) => i.kind === m.k).reduce((t, i) => t + i.back, 0) + (moveTo && m.k === moveTo.k ? back : 0));
    return { ...m, afterHours: hrs, afterPct: logged ? (hrs / logged) * 100 : 0 };
  });
  const worst = [...mix].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0];
  const adminAI = items.filter((i) => i.kind === "admin");
  const checks = [
    ["Your target mix adds up to 100%", Math.abs(tsum - 100) < 0.5, Math.abs(tsum - 100) < 0.5 ? "The four targets add up to the whole week" : `The targets add up to ${Math.round(tsum)}%. Change them so they make 100%`],
    ["Admin is within your target", logged > 0 && by.admin.gap <= 0.5, !(logged > 0) ? "Log the week's hours first" : by.admin.gap <= 0.5 ? `Admin is ${Math.round(by.admin.pct)}% of the week, at or under your ${by.admin.target}%` : `Admin is ${Math.round(by.admin.pct)}% of the week against your ${by.admin.target}%, about ${fmt1(by.admin.gapHours)} hours over`],
    ["Customer time meets your target", by.discovery.gap >= -0.5, by.discovery.gap >= -0.5 ? `Customer time is ${Math.round(by.discovery.pct)}% of the week` : `Customer time is ${Math.round(by.discovery.pct)}% against your ${by.discovery.target}%, about ${fmt1(-by.discovery.gapHours)} hours short`],
    ["Strategy meets your target", by.strategy.gap >= -0.5, by.strategy.gap >= -0.5 ? `Strategy is ${Math.round(by.strategy.pct)}% of the week` : `Strategy is ${Math.round(by.strategy.pct)}% against your ${by.strategy.target}%, about ${fmt1(-by.strategy.gapHours)} hours short`],
    ["Hidden costs are counted", lost.length > 0 && lostH > 0, lostH > 0 ? `${fmt1(lostH)} hours a week go to unplanned meetings, switching and rework` : "Add the hours lost to unplanned meetings, context switching or rework, even if it's a guess"],
    ["Every activity has its hours", ![...s.items, ...s.lost].some((x) => unset(x.hours)), [...s.items, ...s.lost].some((x) => unset(x.hours)) ? `Add the hours for ${[...s.items, ...s.lost].filter((x) => unset(x.hours)).map((x) => `“${x.name || "the new one"}”`).join(", ")}, so ${[...s.items, ...s.lost].filter((x) => unset(x.hours)).length > 1 ? "they count" : "it counts"}` : "Each activity says how many hours it takes"],
    ["The week adds up", Math.abs(logged - week) <= week * 0.1, Math.abs(logged - week) <= week * 0.1 ? `${fmt1(logged)} of your ${fmt1(week)} hours are accounted for` : `You've logged ${fmt1(logged)} hours of a ${fmt1(week)} hour week. Add or trim activities until they're within 10%`],
    ["Admin work has an AI plan", adminAI.length > 0 && adminAI.every((i) => i.ai), adminAI.length ? `${adminAI.filter((i) => i.ai !== "none").length} of ${adminAI.length} admin activities could get AI help` : "List your admin work, so you can see what AI could take on"],
  ];
  return { items, lost, mix, after, by, planned, lostH, lostPct, logged, week, tsum, back, adminBack, moveTo, worst, checks };
}
const fmt1 = (n) => (Math.round(n * 10) / 10).toLocaleString();

// What the AI use-case picker gets: an activity becomes a use case that happens weekly, about 4 times a month.
export const toAiUse = (i) => ({
  id: "ta" + i.id, from: "time:" + i.id, name: i.name, team: "Product", volume: Math.round(WEEKS), minutes: Math.round(i.hours * 60),
  value: "", feas: "", data: "", safe: "", adopt: "", sens: "internal", mode: i.ai === "auto" ? "auto" : "assist", effort: "", owner: "",
});
