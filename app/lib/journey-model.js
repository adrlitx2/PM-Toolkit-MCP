// Customer journey map: the stages one persona goes through, what they do, think and feel at each,
// and where it hurts. Each stage gets a fix priority from how bad it feels and how much it matters.
import { unset, missingOf } from "./checks.js";
export const JMKEY = "journey";
export const validJM = (v) => Array.isArray(v?.stages);
export const SAMPLE = () => ({
  title: "Sample: booking a local move (made-up)",
  persona: "p1",
  goal: "Get moved into the new place on the day they picked, at the price they were quoted",
  stages: [
    { id: "s1", name: "Realize they need movers", doing: "Searches for movers near the new place", thinking: "How much is this going to cost me?", feel: 3, touch: "Search results, review sites", pain: "Prices are hidden behind a call", need: "see a rough price before calling anyone", imp: 3, owner: "Marketing", ev: 3, idea: "a price range on the site" },
    { id: "s2", name: "Compare quotes", doing: "Fills in three quote forms and waits", thinking: "Why is nobody getting back to me?", feel: 1, touch: "Quote forms, email, phone", pain: "Most quotes take hours to come back", need: "get a firm price within minutes", imp: 5, owner: "Sales", ev: 5, idea: "a firm quote by text within minutes" },
    { id: "s3", name: "Book", doing: "Picks a mover and pays a deposit", thinking: "I hope the price holds.", feel: 3, touch: "Phone call, payment link", pain: "The booking happens over the phone", need: "book a date without a phone call", imp: 4, owner: "Sales", ev: 4, idea: "online booking with a deposit" },
    { id: "s4", name: "Moving day", doing: "Waits for the crew and hands over the keys", thinking: "Are they even coming?", feel: 2, touch: "Texts with the dispatcher", pain: "They have no idea when the crew will arrive", need: "know when the crew will show up", imp: 4, owner: "Operations", ev: 4, idea: "a text with the crew's arrival window" },
    { id: "s5", name: "After the move", doing: "Pays the balance and leaves a review", thinking: "That went better than I feared.", feel: 4, touch: "Card reader, review request", pain: "", need: "", imp: 2, owner: "Customer support", ev: 2, idea: "" },
  ],
});
// How sure the team is about a stage, from a guess to research that agrees with the data.
export const EV = ["", "A guess", "A team hunch", "A few customers said so", "Many customers said so", "Research and data agree"];
const c5 = (v) => Math.max(1, Math.min(5, +v || 1));
export function analyze(s, i) {
  // Blank ratings are missing, not a guess: the stage waits as "Needs data" with no fix priority.
  const missing = missingOf(s, [["feel", "how they feel"], ["imp", "importance"], ["ev", "how we know"]]);
  if (missing.length) return { ...s, i, feel: unset(s.feel) ? "" : c5(s.feel), imp: unset(s.imp) ? "" : c5(s.imp), ev: unset(s.ev) ? "" : c5(s.ev), fix: "", zone: "Needs data", missing, sendable: false };
  const low = (5 - c5(s.feel)) / 4, imp = (c5(s.imp) - 1) / 4;
  const fix = (low * 0.6 + imp * 0.4) * 100;
  const zone = fix >= 65 ? "Fix first" : fix >= 35 ? "Improve" : "Working";
  return { ...s, i, feel: c5(s.feel), imp: c5(s.imp), fix, zone, ev: c5(s.ev || 1), missing, sendable: !!String(s.pain || "").trim() && !!String(s.need || "").trim() && zone !== "Working" };
}

const t = (v) => String(v || "").trim();
// Checks on the whole map. A low point is a stage that feels frustrated or uneasy.
export function checks(k, rows = k.stages.map(analyze)) {
  const low = rows.filter((r) => r.feel !== "" && r.feel <= 2);
  const unrated = rows.filter((r) => r.missing?.length);
  return [
    ["Follows one persona", !!t(k.persona)],
    ["Says what they're trying to get done", t(k.goal).split(/\s+/).length >= 4],
    ["Has at least four stages", rows.length >= 4],
    ["Every low point has a pain and a need", low.every((r) => t(r.pain) && t(r.need))],
    ["Every stage has an owner", rows.length > 0 && rows.every((r) => t(r.owner))],
    ["The low points rest on what customers said", low.every((r) => r.ev >= 3)],
    ["Every stage is rated", rows.length > 0 && !unrated.length],
  ];
}
// Older saved copies of the sample predate owners, evidence, ideas and the goal. Fill them in for the untouched sample only.
export function fillSample(k) {
  const base = SAMPLE();
  if (k.title !== base.title || k.goal !== undefined) return null;
  const by = Object.fromEntries(base.stages.map((st) => [st.id, st]));
  const same = k.stages.length === base.stages.length && k.stages.every((st) => by[st.id] && by[st.id].name === st.name && st.owner === undefined);
  return same ? { ...k, goal: base.goal, stages: k.stages.map((st) => ({ ...st, owner: by[st.id].owner, ev: by[st.id].ev, idea: by[st.id].idea })) } : null;
}
