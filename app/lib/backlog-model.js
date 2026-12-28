// Product backlog: one ordered list of stories, bugs, tech debt and spikes, cut into sprints at the
// team's velocity. Items pulled from the user story builder stay linked, so size and readiness stay live.
import { analyze as storyAnalyze } from "./story-model.js";
import { noneYet } from "./checks.js";
export const BKEY = "backlog";
export const validB = (v) => Array.isArray(v?.items) && Number.isFinite(+v?.velocity);
export const TYPES = ["Story", "Bug", "Tech debt", "Spike", "Improvement"];
export const PRI = ["Must", "Should", "Could", "Won't"];
export const SAMPLE = () => ({
  title: "Sample: online quotes for a local mover (made-up)",
  velocity: 13,
  items: [
    { id: "b1", stId: "u1", type: "Story", title: "Enter move size and date and see a price", pts: 8, pri: "Must", value: 5, ready: true },
    { id: "b6", type: "Bug", title: "Price shows $0 when the distance is blank", pts: 2, pri: "Must", value: 4, ready: true },
    { id: "b2", stId: "u2", type: "Story", title: "Pick a window for the crew to arrive", pts: 3, pri: "Must", value: 4, ready: true },
    { id: "b8", type: "Spike", title: "Find out if the text vendor can send arrival texts", pts: 2, pri: "Should", value: 3, ready: true },
    { id: "b3", stId: "u3", type: "Story", title: "New online bookings show on the crew board", pts: 5, pri: "Should", value: 4, ready: false },
    { id: "b4", stId: "u4", type: "Story", title: "Each quote saved to the CRM", pts: 3, pri: "Should", value: 3, ready: false },
    { id: "b7", type: "Tech debt", title: "Move the quote math into one shared module", pts: 3, pri: "Could", value: 2, ready: true },
    { id: "b5", stId: "u5", type: "Story", title: "A text when the crew is close", pts: 13, pri: "Could", value: 3, ready: false },
  ],
});
const cap = (s) => String(s || "").replace(/^to\s+/i, "").replace(/^./, (c) => c.toUpperCase());
// Merge each linked item with its live story, if the story still exists.
export function live(b, stories) {
  const byId = new Map((stories?.items || []).map((s) => [s.id, s]));
  return b.items.map((it) => {
    const s = it.stId && byId.get(it.stId);
    if (!s) return { ...it, pts: +it.pts || 0, linked: false };
    const a = storyAnalyze(s);
    return { ...it, title: cap(s.want) || it.title, pts: a.pts, pri: a.pri, ready: a.ready, linked: true, why: a.checks.filter((c) => !c[3]).map((c) => c[1]) };
  });
}
// Cut the ordered list into sprints at the velocity. An item goes in the first sprint with room,
// in order, so the plan never reorders the backlog; a single item bigger than the velocity gets its own sprint.
export function forecast(items, velocity) {
  const v = Math.max(1, +velocity || 1), out = [];
  let sprint = 1, used = 0;
  for (const it of items) {
    const p = +it.pts || 0;
    if (used > 0 && used + p > v) { sprint++; used = 0; }
    used += p;
    out.push({ ...it, sprint, unsized: !p });
  }
  return out;
}
export function checks(rows) {
  const near = rows.filter((r) => r.sprint <= 2);
  const firstLow = rows.findIndex((r) => r.pri !== "Must");
  const mustLate = firstLow >= 0 && rows.slice(firstLow).some((r) => r.pri === "Must");
  return noneYet(rows.length, "Add backlog items first.", [
    ["Two sprints of ready work", near.every((r) => r.ready), near.filter((r) => !r.ready).length ? `${near.filter((r) => !r.ready).length} item${near.filter((r) => !r.ready).length > 1 ? "s still need" : " still needs"} refining` : "Everything near the top is refined"],
    ["Nothing over 8 points near the top", near.every((r) => r.pts <= 8), near.some((r) => r.pts > 8) ? "Split the big ones before they're pulled in" : "Everything near the top fits in a sprint"],
    ["Must items first", !mustLate, mustLate ? "A Must sits below lower-priority work" : "Order matches priority"],
    ["Everything sized", rows.every((r) => r.pts > 0), rows.some((r) => !r.pts) ? "Unsized items can't be forecast" : "The forecast counts everything"],
    ["Every item has a value score", rows.every((r) => +r.value > 0), rows.some((r) => !(+r.value > 0)) ? "Score the value of each item, so the order rests on more than a hunch" : "Each item says what it's worth"],
  ]);
}
export const perPoint = (r) => (r.pts > 0 ? r.value / r.pts : 0);
