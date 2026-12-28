// Dependency mapper: what waits on what, inside the backlog and outside the team. Finds loops,
// the longest chain, items the backlog orders before the work they need, and outside work with no plan.
import { live } from "./backlog-model.js";
import { noneYet } from "./checks.js";
export const DKEY = "deps";
export const validD = (v) => Array.isArray(v?.nodes) && Array.isArray(v?.edges);
export const ROAM = ["", "Resolved", "Owned", "Accepted", "Mitigated"];
export const ROAM_LINE = { Resolved: "No longer a risk", Owned: "Someone has it and is on it", Accepted: "We'll live with it if it slips", Mitigated: "A plan cuts the impact if it slips" };
export const SAMPLE = () => ({
  title: "Sample: online quotes for a local mover (made-up)",
  nodes: [
    { id: "n1", bkId: "b1", title: "Enter move size and date and see a price", team: "Quotes team" },
    { id: "n2", bkId: "b2", title: "Pick a window for the crew to arrive", team: "Quotes team" },
    { id: "n3", bkId: "b3", title: "New online bookings show on the crew board", team: "Quotes team" },
    { id: "n4", bkId: "b4", title: "Each quote saved to the CRM", team: "Quotes team" },
    { id: "n5", bkId: "b5", title: "A text when the crew is close", team: "Quotes team" },
    { id: "n7", bkId: "b7", title: "Move the quote math into one shared module", team: "Quotes team" },
    { id: "n8", bkId: "b8", title: "Find out if the text vendor can send arrival texts", team: "Quotes team" },
    { id: "x1", ext: true, title: "Crew board accepts bookings from outside", team: "Operations software", roam: "Owned", when: "Sprint 2" },
    { id: "x2", ext: true, title: "Contract with the text vendor", team: "Finance", roam: "", when: "" },
  ],
  edges: [
    { from: "n1", to: "n2" }, { from: "n2", to: "n3" }, { from: "x1", to: "n3" },
    { from: "n1", to: "n4" }, { from: "n7", to: "n4" }, { from: "n8", to: "n5" }, { from: "x2", to: "n5" },
  ],
});
export function analyze(d, backlog, stories) {
  const bl = backlog ? live(backlog, stories) : [];
  const pos = new Map(bl.map((r, i) => [r.id, i]));
  const byB = new Map(bl.map((r) => [r.id, r]));
  const nodes = d.nodes.map((n) => { const b = n.bkId && byB.get(n.bkId);
    return { ...n, title: b ? b.title : n.title, pts: b ? b.pts : 0, linked: !!b, order: b ? pos.get(b.id) : null }; });
  const ids = new Set(nodes.map((n) => n.id));
  const edges = d.edges.filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to);
  const needs = new Map(nodes.map((n) => [n.id, []])), feeds = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) { needs.get(e.to).push(e.from); feeds.get(e.from).push(e.to); }
  // Loops and levels by depth-first search.
  const state = new Map(), level = new Map(), loop = new Set();
  const visit = (id, stack) => {
    if (state.get(id) === 2) return level.get(id);
    if (state.get(id) === 1) { stack.slice(stack.indexOf(id)).forEach((x) => loop.add(x)); return 0; }
    state.set(id, 1);
    let lv = 0; for (const p of needs.get(id)) lv = Math.max(lv, visit(p, [...stack, id]) + 1);
    state.set(id, 2); level.set(id, lv); return lv;
  };
  nodes.forEach((n) => visit(n.id, []));
  // Longest chain, weighted by points (outside work counts as 0 points but still links the chain).
  const best = new Map();
  const chain = (id, seen = new Set()) => {
    if (best.has(id)) return best.get(id);
    if (seen.has(id)) return { w: 0, path: [id] };
    seen.add(id);
    const me = nodes.find((n) => n.id === id);
    let top = { w: 0, path: [] };
    for (const p of needs.get(id)) { const c = chain(p, new Set(seen)); if (c.w > top.w || (c.w === top.w && c.path.length > top.path.length)) top = c; }
    const r = { w: top.w + (me.pts || 0), path: [...top.path, id] }; best.set(id, r); return r;
  };
  let critical = { w: 0, path: [] };
  for (const n of nodes) { const c = chain(n.id); if (c.w > critical.w) critical = c; }
  const conflicts = edges.filter((e) => { const a = nodes.find((n) => n.id === e.from), b = nodes.find((n) => n.id === e.to);
    return a.order != null && b.order != null && a.order > b.order; }).map((e) => ({ ...e, a: nodes.find((n) => n.id === e.from), b: nodes.find((n) => n.id === e.to) }));
  const out = nodes.map((n) => ({ ...n, level: level.get(n.id) || 0, needs: needs.get(n.id), feeds: feeds.get(n.id), loop: loop.has(n.id), crit: critical.path.includes(n.id) }));
  const ext = out.filter((n) => n.ext);
  const checks = noneYet(nodes.length, "Add work items first.", [
    ["No loops", !loop.size, loop.size ? `${loop.size} items wait on each other in a circle` : "Everything can start somewhere"],
    ["Backlog order fits", !conflicts.length, conflicts.length ? conflicts.map((c) => `${c.b.title} sits above ${c.a.title}, which it needs`).join(". ") : "Nothing is ordered above work it needs"],
    ["Outside work has a plan", ext.every((n) => n.roam), ext.some((n) => !n.roam) ? `${ext.filter((n) => !n.roam).map((n) => n.title).join(", ")} has no ROAM status` : "Every outside dependency is resolved, owned, accepted or mitigated"],
    ["Outside work has a date", ext.every((n) => String(n.when || "").trim()), ext.some((n) => !String(n.when || "").trim()) ? `${ext.filter((n) => !String(n.when || "").trim()).length} outside item${ext.filter((n) => !String(n.when || "").trim()).length > 1 ? "s have" : " has"} no expected date` : "Every outside dependency has an expected date"],
  ]);
  const bottleneck = [...out].sort((a, b) => b.feeds.length - a.feeds.length)[0];
  const jam = bottleneck && bottleneck.feeds.length >= 3;
  checks.push(["No single item holds up three or more", out.length > 0 && !jam, !out.length ? "Nothing to check yet. Add work items first." : jam ? `${bottleneck.feeds.length} items wait on ${bottleneck.title}. Start it first or split it` : "The waiting is spread out"]);
  return { nodes: out, edges, critical, conflicts, checks, bottleneck: bottleneck && bottleneck.feeds.length > 1 ? bottleneck : null };
}
