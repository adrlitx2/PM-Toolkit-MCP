// Competitor matrix model: weighted 1 to 5 scores per criterion, rolled up to 0 to 100.
// Shared so SWOT can read our strengths and gaps later.
export const CKEY = "competitors";
export const validC = (v) => Array.isArray(v?.players) && Array.isArray(v?.criteria);

export const SAMPLE = () => ({
  title: "Sample: how a local moving company stacks up (made-up rivals and scores)",
  x: "c2", y: "c1",
  criteria: [
    { id: "c1", name: "Instant online quote", w: 25 },
    { id: "c2", name: "Price for a two-bedroom move", w: 20 },
    { id: "c3", name: "Arrival-window texts", w: 15 },
    { id: "c4", name: "Reviews and ratings", w: 15 },
    { id: "c5", name: "Time to book", w: 15 },
    { id: "c6", name: "Crew care with furniture", w: 10 },
  ],
  players: [
    { id: "us", us: true, name: "Us", note: "Three-truck local mover", s: { c1: 2, c2: 4, c3: 2, c4: 4, c5: 2, c6: 4 } },
    { id: "r1", name: "National van line", note: "Big brand, long-distance focus", s: { c1: 3, c2: 2, c3: 4, c4: 3, c5: 3, c6: 3 } },
    { id: "r2", name: "Two-truck local crew", note: "Owner answers the phone", s: { c1: 1, c2: 5, c3: 1, c4: 4, c5: 2, c6: 4 } },
    { id: "r3", name: "Moving marketplace app", note: "Books whichever crew is free", s: { c1: 5, c2: 3, c3: 4, c4: 3, c5: 5, c6: 2 } },
  ],
});

const sc = (p, c) => Math.max(1, Math.min(5, +p.s?.[c.id] || 1));
export function score(p, criteria) {
  const tw = criteria.reduce((a, c) => a + (+c.w || 0), 0);
  if (!tw) return 0;
  const avg = criteria.reduce((a, c) => a + (+c.w || 0) * sc(p, c), 0) / tw;
  return ((avg - 1) / 4) * 100;
}
export function rank(k) {
  const rows = k.players.map((p) => ({ ...p, score: score(p, k.criteria) })).sort((a, b) => b.score - a.score);
  const us = rows.find((r) => r.us);
  return rows.map((r) => ({ ...r, vs: r.us ? "You" : !us ? "Rival" : r.score > us.score + 0.5 ? "Ahead of you" : r.score < us.score - 0.5 ? "Behind you" : "Level" }));
}
// Per criterion: our score, the best rival, and how much closing the gap is worth (weight × gap).
export function gaps(k) {
  const us = k.players.find((p) => p.us), rivals = k.players.filter((p) => !p.us);
  const tw = k.criteria.reduce((a, c) => a + (+c.w || 0), 0) || 1;
  return k.criteria.map((c) => {
    const mine = us ? sc(us, c) : 1;
    const best = rivals.reduce((b, p) => (sc(p, c) > (b ? sc(b, c) : 0) ? p : b), null);
    const top = best ? sc(best, c) : 0, gap = top - mine, share = (+c.w || 0) / tw;
    return { ...c, mine, best: best?.name || "", top, gap, share, worth: Math.max(gap, 0) * share * 25,
      kind: gap > 0 ? "Gap" : gap < 0 ? "Strength" : "Even" };
  }).sort((a, b) => b.worth - a.worth || a.gap - b.gap);
}
// Rough survey-style numbers for opportunity scoring until real customer ratings come in.
export function toNeed(g, maxW) {
  return { imp: Math.round(30 + 60 * ((+g.w || 0) / (maxW || 1))), sat: 10 + (g.mine - 1) * 20 };
}
