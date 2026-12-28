import { live, forecast } from "./backlog-model.js";
// Sprint planning: capacity from who's in for the sprint, a commitment pulled from the top of the
// backlog, and a burndown that compares the points left each day with an even pace.
export const SPKEY = "sprint";
export const validSP = (v) => Array.isArray(v?.team) && Array.isArray(v?.burn) && Number.isFinite(+v?.len);
export const SAMPLE = () => ({
  title: "Sample: sprint 1 for online quotes (made-up)",
  goal: "Customers can get a price online and see what it includes",
  len: 10,
  team: [
    { id: "t1", role: "Front-end developer", off: 0 },
    { id: "t2", role: "Back-end developer", off: 2 },
    { id: "t3", role: "QA engineer", off: 0 },
    { id: "t4", role: "Product designer", off: 0 },
  ],
  picked: null,
  burn: [12, 12, 10, 10, 8],
});
export function capacity(sp, velocity) {
  const len = Math.min(60, Math.max(1, +sp.len || 1)), n = sp.team.length;
  const avail = sp.team.reduce((a, t) => a + Math.max(0, len - Math.min(len, +t.off || 0)), 0);
  const share = n ? avail / (n * len) : 0;
  return { len, n, avail, full: n * len, share, points: Math.floor((+velocity || 0) * share) };
}
// Auto-pick: ready items in backlog order while they fit. Larger items that don't fit are skipped,
// so smaller ready work can still fill the sprint. The person can override any pick.
export function autoPick(rows, cap) {
  let used = 0; const ids = [];
  for (const r of rows) { if (!r.ready || !r.pts) continue; if (used + r.pts <= cap) { ids.push(r.id); used += r.pts; } }
  return ids;
}
// Unfinished work carried over from the last sprint goes in first; auto-fill then tops up from the backlog.
export function commit(rows, sp, cap) {
  const carry = new Set(Array.isArray(sp.carry) ? sp.carry : []);
  const held = rows.filter((r) => carry.has(r.id)), heldPts = held.reduce((a, r) => a + r.pts, 0);
  const ids = Array.isArray(sp.picked) ? sp.picked : [...held.map((r) => r.id), ...autoPick(rows.filter((r) => !carry.has(r.id)), cap - heldPts)];
  const set = new Set(ids);
  const items = rows.filter((r) => set.has(r.id));
  return { ids, items, pts: items.reduce((a, r) => a + r.pts, 0) };
}
export function burndown(sp, total) {
  const len = Math.min(60, Math.max(1, +sp.len || 1));
  const log = sp.burn.filter((x) => x !== "" && Number.isFinite(+x)).map(Number);
  const day = Math.max(0, log.length - 1);
  const ideal = (d) => total - (total * d) / len;
  const left = log.length ? log[log.length - 1] : total;
  const gap = Math.round((left - ideal(day)) * 10) / 10;
  const state = !log.length || day === 0 ? "Not started" : left <= 0 ? "Done" : gap <= 0.5 ? "On pace" : gap <= total * 0.15 ? "A little behind" : "Behind";
  return { len, log, day, ideal, left, gap, state };
}
export function checks(sp, cap, c, rows) {
  const mustOut = rows.filter((r) => r.pri === "Must" && r.ready && r.pts && !c.ids.includes(r.id));
  return [
    ["A sprint goal", String(sp.goal || "").trim().split(/\s+/).length >= 4, "One sentence on what the sprint is for"],
    ["Fits the capacity", c.pts <= cap.points, c.pts > cap.points ? `${c.pts - cap.points} point${c.pts - cap.points > 1 ? "s" : ""} over what the team can take` : cap.points === c.pts ? "The sprint is full" : `${cap.points - c.pts} point${cap.points - c.pts === 1 ? "" : "s"} of room left`],
    ["Only ready work", c.items.every((r) => r.ready), c.items.some((r) => !r.ready) ? "Something in the sprint isn't refined yet" : "Every item is refined"],
    ["Every ready Must item is in", !mustOut.length, mustOut.length ? `${mustOut.map((r) => r.title).join(", ")} didn't fit` : "Nothing urgent is left out"],
    ["Everything in the sprint is sized", c.items.every((r) => r.pts > 0), c.items.some((r) => !r.pts) ? "Size every item, so the total means something" : "The total counts every item"],
  ];
}

// Close the sprint: ticked items count as finished and drop out of later plans, the rest carry into
// the next sprint first. The goal and the burndown start fresh; the team and length stay.
export function nextSprint(sp, c) {
  const done = new Set((sp.done || []).filter((id) => c.ids.includes(id)));
  const n = (String(sp.title || "").match(/sprint (\d+)/i) || [])[1];
  return { ...sp, title: n ? sp.title.replace(/sprint \d+/i, (m) => m.replace(/\d+/, String(+n + 1))) : `${sp.title || "Sprint"} (next)`,
    goal: "", picked: null, burn: [], done: [], carry: c.ids.filter((id) => !done.has(id)), closed: [...(sp.closed || []), ...done] };
}
// The whole sprint from the backlog and stories: forecast rows, capacity, the commitment, burndown and checks.
export function model(sp, bl, st) {
  const closed = new Set(sp.closed || []);
  const rows = forecast(live(bl, st).filter((r) => !closed.has(r.id)), bl.velocity);
  const cap = capacity(sp, bl.velocity), c = commit(rows, sp, cap.points), b = burndown(sp, c.pts);
  const done = new Set(sp.done || []), carry = new Set(sp.carry || []);
  return { rows, cap, c, b, ck: checks(sp, cap, c, rows), done: c.items.filter((r) => done.has(r.id)), carried: c.items.filter((r) => carry.has(r.id)) };
}
