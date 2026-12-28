// Jobs to be done: what customers are trying to get done, written as job stories and placed on the
// universal job map. Scored with opportunity math (importance plus the unmet part of it) and frequency.
import { SOLUTION } from "./problem-model.js";
import { missingOf } from "./checks.js";
export const JKEY = "jobs";
export const validJ = (v) => Array.isArray(v?.items);
export const STEPS = [
  ["define", "Define", "Plan what they need"],
  ["locate", "Locate", "Find what they need"],
  ["prepare", "Prepare", "Get ready"],
  ["confirm", "Confirm", "Check before starting"],
  ["execute", "Execute", "Do the job"],
  ["monitor", "Monitor", "Check it's going well"],
  ["modify", "Modify", "Fix what goes wrong"],
  ["conclude", "Conclude", "Wrap up"],
];
export const SAMPLE = () => ({
  title: "Sample: what people hire a mover to get done (made-up)",
  items: [
    { id: "j1", step: "define", situation: "I find out my lease ends next month", motivation: "work out what the move will cost", outcome: "set a budget before I sign the new lease", today: "Calling three movers for quotes", imp: 5, sat: 2, freq: 3, kind: "functional", persona: "p1", push: "Quotes take days to come back and none of the totals match", hold: "Worried a low quote will jump on moving day" },
    { id: "j2", step: "locate", situation: "I'm comparing moving companies", motivation: "see who's free on my date", outcome: "I don't waste time on quotes I can't use", today: "Company websites and phone calls", imp: 4, sat: 2, freq: 3, kind: "functional", persona: "p1", push: "Half the companies are booked on the date they need", hold: "Used to calling whoever a friend used last time" },
    { id: "j3", step: "prepare", situation: "the move is a week away", motivation: "know what to pack and what the crew will handle", outcome: "nothing is left undone on the day", today: "A checklist from a blog", imp: 3, sat: 3, freq: 2, kind: "functional", persona: "p1", push: "Last move, they were still packing when the crew showed up", hold: "" },
    { id: "j4", step: "confirm", situation: "I've picked a mover", motivation: "get the price in writing", outcome: "the bill on moving day matches what I agreed to", today: "", imp: 5, sat: 2, freq: 3, kind: "emotional", persona: "p1", push: "A past mover added fees at the end", hold: "Doesn't want to seem difficult by asking" },
    { id: "j5", step: "monitor", situation: "it's moving day", motivation: "know when the crew will arrive", outcome: "I can plan the handover of keys", today: "Texting the dispatcher", imp: 4, sat: 2, freq: 4, kind: "functional", persona: "p1", push: "Waited four hours last time with no update", hold: "" },
    { id: "j6", step: "conclude", situation: "the move is done", motivation: "pay and get a receipt on my phone", outcome: "I can expense it or keep it for taxes", today: "A card reader and a paper receipt", imp: 2, sat: 4, freq: 3, kind: "functional", persona: "p1", push: "", hold: "The card reader works fine" },
    { id: "j7", step: "execute", situation: "strangers are carrying everything I own", motivation: "feel sure my things are handled with care", outcome: "I can relax on moving day", today: "Asking family to pack the fragile things", imp: 4, sat: 2, freq: 1, kind: "emotional", persona: "p3", push: "A friend's dresser came back with a cracked top", hold: "Family offered to help for free" },
  ],
});
// Functional jobs are the task itself; emotional and social jobs are how they want to feel and be seen.
export const KINDS = [["functional", "Functional: get a task done"], ["emotional", "Emotional: how they want to feel"], ["social", "Social: how they want to be seen"]];
export const kindName = (id) => (KINDS.find((x) => x[0] === id) || KINDS[0])[1].split(":")[0];
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
export function checks(j) {
  return [
    ["Starts from a situation, not a role", words(j.situation) >= 3 && !/^as an? /i.test(String(j.situation || "").trim())],
    ["Says what they want to do, not a feature", words(j.motivation) >= 2 && !SOLUTION.test(j.motivation)],
    ["Names the result they want", words(j.outcome) >= 3],
    ["Names what they use today", words(j.today) >= 1],
  ];
}
const c5 = (v) => Math.max(1, Math.min(5, +v || 1));
export function analyze(j) {
  const c = checks(j), passed = c.filter((x) => x[1]).length;
  // Blank ratings are missing, not a 1: the job waits as "Needs data" with no score.
  const missing = missingOf(j, [["imp", "importance"], ["sat", "satisfaction"], ["freq", "how often"]]);
  if (missing.length) return { ...j, checks: c, passed, ready: false, gap: "", opp: "", score: "", zone: "Needs data", missing };
  const imp = c5(j.imp), sat = c5(j.sat), gap = Math.max(imp - sat, 0), opp = imp + gap;
  const score = (((opp - 1) / 8) * 0.85 + ((c5(j.freq) - 1) / 4) * 0.15) * 100;
  const zone = imp >= 4 && gap >= 2 ? "Underserved" : sat - imp >= 2 ? "Overserved" : imp >= 3 ? "Served" : "Low priority";
  return { ...j, checks: c, passed, ready: passed === c.length, imp, sat, gap, opp, score, zone, missing };
}
const end = (s) => String(s || "").trim().replace(/[.!?]+$/, "");
const lc = (s) => (/^I\b/.test(end(s)) ? end(s) : end(s).replace(/^./, (x) => x.toLowerCase()));
export function story(j) { return `When ${lc(j.situation) || "[situation]"}, I want to ${lc(j.motivation) || "[motivation]"}, so ${/^i\b/i.test(String(j.outcome).trim()) ? "" : "I can "}${String(j.outcome).trim() ? (/^i\b/i.test(String(j.outcome).trim()) ? end(j.outcome) : lc(j.outcome)) : "[outcome]"}.`; }

// Older saved copies of the sample predate job kinds, who does the job and the forces of switching. Fill them in for the untouched sample only.
export function fillSample(k) {
  const base = SAMPLE();
  if (k.title !== base.title || k.items.some((j) => j.kind !== undefined)) return null;
  const by = Object.fromEntries(base.items.map((j) => [j.id, j]));
  const same = k.items.length === 6 && k.items.every((j) => by[j.id] && by[j.id].motivation === j.motivation);
  if (!same) return null;
  const pick = ({ kind, persona, push, hold }) => ({ kind, persona, push, hold });
  return { ...k, items: [...k.items.map((j) => ({ ...j, ...pick(by[j.id]) })), by.j7] };
}
