// AI use-case picker: score where AI would help, on value and on how ready each use is for it today,
// suggest how much to hand the model, estimate hours saved, and send the best picks to the prioritization studio.
import { noneYet } from "./checks.js";
export const AKEY = "aiuse";
export const validA = (v) => Array.isArray(v?.items) && v?.weights && typeof v.weights === "object";

export const CRIT = [
  { k: "value", label: "Business value", hint: "What it's worth if it works: revenue, cost, speed or customer experience" },
  { k: "feas", label: "Models can do it today", hint: "Today's models handle this kind of task well, without research" },
  { k: "data", label: "Data is ready", hint: "The inputs exist, are clean enough and you're allowed to use them" },
  { k: "safe", label: "Mistakes are cheap", hint: "A wrong answer is easy to catch and fix. Low means it could hurt someone or cost real money" },
  { k: "adopt", label: "People will use it", hint: "It fits how the team already works and they want the help" },
];
export const DEFAULT_W = { value: 30, feas: 20, data: 20, safe: 15, adopt: 15 };
export const MODES = [["", "Suggested"], ["auto", "Automate"], ["assist", "Assist, a person checks"], ["data", "Fix the data first"], ["none", "Leave it manual"]];
export const MODE_NAME = Object.fromEntries(MODES.filter(([k]) => k));
const SHARE = { auto: 0.8, assist: 0.4, data: 0, none: 0 };
export const SENS = [["public", "Public"], ["internal", "Internal only"], ["customer", "Customer personal data"], ["restricted", "Restricted (legal, HR, payments)"]];
export const ZONES = [
  ["Start here", "High value and ready now."],
  ["Plan for it", "Worth it, once the data or the risk is handled."],
  ["Nice to have", "Easy, but small. Do it when there's room."],
  ["Park it", "Low value and not ready. Look again later."],
];
// Not a zone you pick: a use case with blank ratings waits here until it's rated.
export const NEEDS_DATA = ["Needs data", "Some ratings are blank, so it isn't placed yet."];

export const SAMPLE = () => ({
  title: "Sample: where AI could help a moving company (made-up)",
  weights: { ...DEFAULT_W },
  items: [
    { id: "a1", name: "Draft replies to quote requests", team: "Sales", volume: 900, minutes: 6, value: 4, feas: 5, data: 4, safe: 4, adopt: 4, sens: "customer", mode: "", effort: 3 },
    { id: "a2", name: "Instant quote from inventory photos", team: "Sales", volume: 400, minutes: 25, value: 5, feas: 3, data: 2, safe: 2, adopt: 3, sens: "customer", mode: "", effort: 10, pid: "s3" },
    { id: "a3", name: "Summarize customer calls into the CRM", team: "Customer care", volume: 1200, minutes: 4, value: 3, feas: 5, data: 4, safe: 4, adopt: 4, sens: "customer", mode: "", effort: 2 },
    { id: "a4", name: "Route damage claims to the right adjuster", team: "Claims", volume: 80, minutes: 10, value: 3, feas: 4, data: 3, safe: 3, adopt: 3, sens: "restricted", mode: "", effort: 3 },
    { id: "a5", name: "Build crew schedules from bookings", team: "Dispatch", volume: 300, minutes: 15, value: 5, feas: 2, data: 3, safe: 1, adopt: 2, sens: "internal", mode: "", effort: 12 },
    { id: "a6", name: "Write job posts for movers", team: "People", volume: 10, minutes: 30, value: 1, feas: 5, data: 5, safe: 5, adopt: 4, sens: "public", mode: "", effort: 1 },
  ],
});

const n5 = (v) => Math.max(1, Math.min(5, +v || 1));
const blank = (v) => v === "" || v == null || typeof v === "boolean" || !Number.isFinite(+v);
export function suggest(i) {
  if (i.data <= 2) return "data";
  if (i.value <= 1 && i.feas <= 2) return "none";
  if (i.safe <= 2 || i.sens === "restricted") return "assist";
  return i.safe >= 4 && i.feas >= 4 && i.sens !== "customer" ? "auto" : "assist";
}
export function analyze(s) {
  const w = s.weights, wsum = CRIT.reduce((t, c) => t + (+w[c.k] || 0), 0) || 1;
  const items = s.items.map((it) => {
    // A blank rating isn't a 1: the use case waits as "Needs data" instead of being parked on a guess.
    const missing = CRIT.filter((c) => blank(it[c.k])).map((c) => c.label.toLowerCase());
    const i = { ...it, ...Object.fromEntries(CRIT.map((c) => [c.k, n5(it[c.k])])), missing };
    const fit = (CRIT.reduce((t, c) => t + ((i[c.k] - 1) / 4) * (+w[c.k] || 0), 0) / wsum) * 100;
    const ready = (i.feas + i.data + i.safe) / 3;
    const sug = suggest(i), mode = i.mode || sug;
    // Hours saved need both how often it happens and how long it takes; without them the saving isn't known yet, not 0.
    const hours = blank(i.volume) || blank(i.minutes) ? "" : ((+i.volume || 0) * (+i.minutes || 0) / 60) * SHARE[mode];
    const zone = missing.length ? "Needs data" : i.value >= 3 ? (ready >= 3 ? "Start here" : "Plan for it") : ready >= 3 ? "Nice to have" : "Park it";
    const risky = mode === "auto" && (i.safe <= 2 || i.sens === "customer" || i.sens === "restricted");
    // Scores rest on the ratings, so an item with blanks keeps its blanks and gets no fit or readiness yet.
    if (missing.length) return { ...i, ...Object.fromEntries(CRIT.filter((c) => blank(it[c.k])).map((c) => [c.k, ""])), fit: "", ready: "", sug, mode, hours, zone, risky };
    return { ...i, fit, ready, sug, mode, hours, zone, risky };
  }).sort((a, b) => (a.zone === "Needs data") - (b.zone === "Needs data") || (+b.fit || 0) - (+a.fit || 0));
  const start = items.filter((i) => i.zone === "Start here");
  const known = items.filter((i) => i.hours !== ""), hoursUnknown = items.length - known.length;
  const hours = known.length ? known.reduce((t, i) => t + i.hours, 0) : "";
  const top = items.slice(0, 3);
  const unrated = items.filter((i) => i.missing.length);
  const checks = noneYet(items.length, "Add a use case first.", [
    ["Every use case is fully rated", !unrated.length, unrated.length ? `Rate ${unrated.map((i) => `“${i.name}” on ${i.missing.join(", ")}`).join("; ")} before you pick` : "Each use case has all five ratings"],
    ["At least one place to start now", start.length > 0, start.length ? `${start.length} use case${start.length > 1 ? "s are" : " is"} high value and ready` : "Nothing is both valuable and ready. Fix the data on the best one first"],
    ["A person checks where mistakes are costly", !items.some((i) => i.risky), items.some((i) => i.risky) ? `${items.filter((i) => i.risky).map((i) => `“${i.name}”`).join(", ")} is set to automate, but touches sensitive data or a mistake would be costly` : "Nothing sensitive runs without a person checking"],
    ["The top picks have their data ready", top.every((i) => i.data >= 3), top.some((i) => i.data < 3) ? `Fix the data for ${top.filter((i) => i.data < 3).map((i) => `“${i.name}”`).join(", ")} before you build` : "The top three have data good enough to start"],
    ["Hours saved are counted", items.length > 0 && items.every((i) => +i.volume > 0 && +i.minutes > 0), "Each use case needs how often it happens and how long it takes today"],
    ["Restricted data has an owner's sign-off", !items.some((i) => i.sens === "restricted" && i.mode !== "none" && !i.owner), items.filter((i) => i.sens === "restricted" && !i.owner).length ? "Name who approves AI use of legal, HR or payment data on each restricted use case" : "Every restricted use case names who approves it"],
    ["Every use case has a team", items.every((i) => String(i.team || "").trim()), items.some((i) => !String(i.team || "").trim()) ? `Name the team for ${items.filter((i) => !String(i.team || "").trim()).map((i) => `“${i.name || "Untitled"}”`).join(", ")}, so someone owns the rollout` : "Each use case has a team to own it"],
  ]);
  return { items, start, hours, hoursUnknown, checks, top: items[0] };
}
// What the prioritization studio gets: reach from volume, impact from value, confidence from readiness.
export const toStudio = (i) => ({
  id: "ai" + i.id, from: "ai:" + i.id, name: i.name, reach: blank(i.volume) ? "" : +i.volume || 100, impact: blank(i.value) ? "" : [0.25, 0.5, 1, 2, 3][i.value - 1] ?? 1,
  conf: blank(i.ready) ? "" : i.ready >= 4 ? 1 : i.ready >= 3 ? 0.8 : 0.5, effort: blank(i.effort) ? "" : +i.effort || 1, ease: "",
  value: blank(i.value) ? "" : i.value, fit: "", urgency: "", risk: blank(i.safe) || blank(i.data) ? "" : Math.max(1, Math.min(5, 6 - Math.round((i.safe + i.data) / 2))), moscow: "",
});
