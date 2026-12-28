// Roadmap data and the capacity fill, shared with the PRD so it can say which lane an initiative landed in.
import { unset } from "./checks.js";

export const LANES = ["now", "next", "later"];
export const RSAMPLE = () => ({
  title: "Sample roadmap (made-up numbers)",
  lanes: {
    now: { label: "Now", window: "This quarter", capacity: 6, note: "Committed" },
    next: { label: "Next", window: "Next quarter", capacity: 10, note: "Planned" },
    later: { label: "Later", window: "After that", capacity: 16, note: "Directional" },
  },
  pins: {},
  extras: [],
  themes: {},
  keepWonts: false,
});
export const validR = (v) => v?.lanes && v.pins;

// Fill lanes in rank order. Pinned items take their lane first, then the rest go to the first lane with room.
export function plan(rm, ranked) {
  const all = [
    ...ranked.map((r) => ({ id: r.id, name: r.name, effort: unset(r.effort) ? "" : +r.effort || 0, score: r.total, rank: r.rank, moscow: r.moscow || r.autoMoscow, src: "studio" })),
    ...rm.extras.map((x) => ({ ...x, effort: unset(x.effort) ? "" : +x.effort || 0, src: "extra", rank: null, score: null, moscow: "" })),
  ];
  const used = { now: 0, next: 0, later: 0 };
  const placed = {};
  for (const it of all) {
    const p = rm.pins[it.id];
    if (p) { placed[it.id] = { ...it, lane: p, pinned: true }; if (used[p] != null) used[p] += +it.effort || 0; }
  }
  for (const it of all) {
    if (placed[it.id]) continue;
    if (it.moscow === "Needs data") { placed[it.id] = { ...it, lane: "out", reason: "Not scored in the studio yet: it's missing numbers" }; continue; }
    if (it.effort === "") { placed[it.id] = { ...it, lane: "out", reason: "No effort estimate yet, so it can't be fit into a lane" }; continue; }
    if (it.moscow === "Won't" && !rm.keepWonts) { placed[it.id] = { ...it, lane: "out", reason: "Marked Won't in the studio" }; continue; }
    const lane = LANES.find((l) => used[l] + it.effort <= (+rm.lanes[l].capacity || 0));
    if (lane) { used[lane] += it.effort; placed[it.id] = { ...it, lane }; }
    else placed[it.id] = { ...it, lane: "out", reason: "No capacity left in any lane" };
  }
  const byLane = { now: [], next: [], later: [], out: [] };
  all.forEach((it) => byLane[placed[it.id].lane].push(placed[it.id]));
  return { byLane, used };
}

