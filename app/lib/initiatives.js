// The studio's data model and math, shared so other tools (roadmap, PRD, solution tree) can rank initiatives the same way.
export const PKEY = "prioritize";
export const validP = (v) => Array.isArray(v?.items);

export const IMPACT = [[3, "Massive"], [2, "High"], [1, "Medium"], [0.5, "Low"], [0.25, "Minimal"]];
export const CONF = [[1, "High, 100%"], [0.8, "Medium, 80%"], [0.5, "Low, 50%"]];
export const CRITERIA = [
  { k: "value", label: "Customer value", hint: "How much it helps the people using it" },
  { k: "fit", label: "Strategic fit", hint: "How well it serves this quarter's goal" },
  { k: "urgency", label: "Urgency", hint: "Cost of waiting a quarter" },
  { k: "risk", label: "Delivery risk", hint: "Higher risk lowers the score", inverse: true },
];
export const PROFILES = {
  Balanced: { methods: { rice: 40, ice: 20, matrix: 40 }, weights: { value: 35, fit: 30, urgency: 20, risk: 15 } },
  Growth: { methods: { rice: 55, ice: 15, matrix: 30 }, weights: { value: 45, fit: 25, urgency: 20, risk: 10 } },
  "Low risk": { methods: { rice: 30, ice: 20, matrix: 50 }, weights: { value: 25, fit: 25, urgency: 15, risk: 35 } },
  "Ship fast": { methods: { rice: 25, ice: 45, matrix: 30 }, weights: { value: 30, fit: 20, urgency: 35, risk: 15 } },
};

// Sample scenario, clearly made up: a moving company's sales and dispatch tools.
export const SAMPLE = () => ({
  scenario: "Sample: a moving company's lead and dispatch tools (made-up numbers)",
  profile: "Balanced",
  ...structuredClone(PROFILES.Balanced),
  deriveEase: true,
  items: [
    { id: "s1", name: "Auto-import web form leads into the CRM", reach: 900, impact: 2, conf: 0.8, effort: 3, ease: 7, value: 5, fit: 5, urgency: 4, risk: 2, enable: 3, basis: { reach: "fact", impact: "fact", effort: "fact" }, moscow: "" },
    { id: "s2", name: "Text customers a crew arrival window", reach: 700, impact: 1, conf: 1, effort: 2, ease: 8, value: 4, fit: 3, urgency: 3, risk: 1, enable: 2, basis: { reach: "fact", impact: "fact", effort: "fact" }, moscow: "" },
    { id: "s3", name: "Instant quote from inventory photos", reach: 400, impact: 3, conf: 0.5, effort: 10, ease: 3, value: 5, fit: 4, urgency: 2, risk: 5, enable: 4, basis: { reach: "guess", impact: "guess", effort: "guess" }, moscow: "" },
    { id: "s4", name: "Dispatcher drag-and-drop crew board", reach: 60, impact: 2, conf: 0.8, effort: 6, ease: 4, value: 4, fit: 4, urgency: 3, risk: 3, enable: 3, basis: { reach: "fact", impact: "guess", effort: "fact" }, moscow: "" },
    { id: "s5", name: "Post-move review request", reach: 650, impact: 0.5, conf: 1, effort: 1, ease: 9, value: 2, fit: 2, urgency: 2, risk: 1, enable: 1, basis: { reach: "fact", impact: "guess", effort: "fact" }, moscow: "" },
    { id: "s6", name: "B2B portal for property managers", reach: 120, impact: 2, conf: 0.5, effort: 12, ease: 2, value: 4, fit: 3, urgency: 2, risk: 4, enable: 4, basis: { reach: "guess", impact: "guess", effort: "guess" }, moscow: "" },
  ],
});

// Ease on a 1 to 10 scale, derived from effort when asked: 1 person-week is about 9, 12+ is about 1.
export const easeFromEffort = (e) => Math.max(1, Math.min(10, Math.round(10 - 3.6 * Math.log2(Math.max(0.5, e) + 1) + 2)));

// SAFe's Weighted Shortest Job First, as a cross-check on the blend: cost of delay (customer value, urgency,
// and the risk it reduces or the opportunity it opens, each 1 to 5) divided by job size (effort in person-weeks).
// It doesn't change the blended rank; it shows where waiting is expensive relative to the work.
export const ENABLE = { k: "enable", label: "Risk reduction or opportunity", hint: "Risk it removes, or work it unlocks" };
export const enableOf = (it) => (Number.isFinite(+it.enable) && +it.enable >= 1 ? Math.min(5, +it.enable) : 3);
// Inputs that can be missing. A score that needs a missing number is left out instead of guessed, and the item
// says which numbers it still needs. Blank weights or blend fall back to the Balanced profile.
const num = (v) => (v === "" || v == null || typeof v === "boolean" ? NaN : +v);
const has = (v) => Number.isFinite(num(v));
export const NEEDS = {
  rice: [["reach", "reach"], ["impact", "impact"], ["conf", "confidence"], ["effort", "effort"]],
  ice: [["impact", "impact"], ["conf", "confidence"], ["ease", "ease or effort"]],
  matrix: CRITERIA.map((c) => [c.k, c.label.toLowerCase()]),
};
// The numbers someone can check: reach, impact and effort. Each is marked "fact" when you can point to where it came
// from (usage data, a test, a survey, or for effort the team's own estimate) and "guess" when you can't. The 1 to 5 ratings are
// opinions and confidence says how sure you are, so neither gets a mark. A mark never changes a score, only the verdict.
export const BASIS = [["reach", "reach"], ["impact", "impact"], ["effort", "effort"]];
export const basisOf = (it, k) => { const b = typeof it?.basis === "string" ? it.basis : it?.basis?.[k], t = String(b ?? "").trim().toLowerCase(); return t === "fact" || t === "guess" ? t : ""; };
const METHOD_NAME = { rice: "RICE", ice: "ICE", matrix: "the weighted matrix" };
const impactWord = (v) => (IMPACT.find(([x]) => x === num(v)) || [0, String(v)])[1].toLowerCase();
// The inputs behind the method that drove an item's score, in plain words.
function inputsOf(r, m, state) {
  if (m === "rice") return `reach ${num(r.reach).toLocaleString("en-US")}, ${impactWord(r.impact)} impact, ${Math.round(num(r.conf) * 100)}% confidence, ${num(r.effort)} person-week${num(r.effort) === 1 ? "" : "s"}`;
  if (m === "ice") return `${impactWord(r.impact)} impact, ${Math.round(num(r.conf) * 100)}% confidence, ease ${r.ease} of 10`;
  return CRITERIA.slice().sort((a, b) => (num(state.weights[b.k]) || 0) - (num(state.weights[a.k]) || 0)).slice(0, 2).map((c) => `${c.label.toLowerCase()} ${num(r[c.k])} of 5`).join(", ");
}
export function withDefaults(state) {
  const prof = PROFILES[state?.profile] || PROFILES.Balanced, used = [];
  const okM = state?.methods && ["rice", "ice", "matrix"].every((k) => has(state.methods[k])) && ["rice", "ice", "matrix"].some((k) => num(state.methods[k]) > 0);
  const okW = state?.weights && CRITERIA.every((c) => has(state.weights[c.k])) && CRITERIA.some((c) => num(state.weights[c.k]) > 0);
  if (!okM) used.push(`method blend (${PROFILES[state?.profile] ? state.profile : "Balanced"} profile)`);
  if (!okW) used.push(`matrix weights (${PROFILES[state?.profile] ? state.profile : "Balanced"} profile)`);
  const items = (state?.items || []).map((it, i) => ({ ...it, id: it?.id || `i${i + 1}`, name: String(it?.name || it?.title || `Item ${i + 1}`) }));
  return { state: { ...state, profile: PROFILES[state?.profile] ? state.profile : "Balanced", methods: okM ? state.methods : { ...prof.methods }, weights: okW ? state.weights : { ...prof.weights },
    deriveEase: state?.deriveEase ?? !items.some((it) => has(it.ease)), items }, defaulted: used };
}
export function score(input) {
  const state = withDefaults(input).state;
  const items = state.items.map((it) => {
    const ease = state.deriveEase ? (has(it.effort) ? easeFromEffort(num(it.effort)) : NaN) : num(it.ease);
    const v = { ...it, ease };
    const miss = (m) => NEEDS[m].filter(([k]) => !has(v[k])).map(([, l]) => l);
    const ok = { rice: !miss("rice").length, ice: !miss("ice").length, matrix: !miss("matrix").length };
    const rice = ok.rice ? (num(it.reach) * num(it.impact) * num(it.conf)) / Math.max(0.25, num(it.effort)) : NaN;
    const ice = ok.ice ? (num(it.impact) / 3) * 10 * (num(it.conf) * 10) * ease : NaN; // impact mapped to 0-10
    const wsum = CRITERIA.reduce((a, c) => a + (num(state.weights[c.k]) || 0), 0) || 1;
    const matrix = ok.matrix ? CRITERIA.reduce((a, c) => {
      const x = c.inverse ? 6 - num(it[c.k]) : num(it[c.k]);
      return a + ((x - 1) / 4) * (num(state.weights[c.k]) || 0);
    }, 0) / wsum * 100 : NaN;
    const codOk = has(it.value) && has(it.urgency) && has(it.effort);
    const cod = codOk ? num(it.value) + num(it.urgency) + enableOf(it) : NaN;
    const used = ["rice", "ice", "matrix"].filter((m) => num(state.methods[m]) > 0);
    const missing = [...new Set(used.flatMap(miss))].filter((l, _, all) => !(l === "ease or effort" && all.includes("effort")));
    // The checkable numbers that count toward this list's blend, and how each one is marked.
    const counts = BASIS.filter(([k]) => used.includes("rice") || (used.includes("ice") && (k === "impact" || (k === "effort" && state.deriveEase))));
    const marks = Object.fromEntries(counts.filter(([k]) => has(it[k])).map(([k]) => [k, basisOf(it, k) || "not marked"]));
    return { ...it, marks, ease, rice, ice, matrix, cod, wsjf: codOk ? cod / Math.max(0.25, num(it.effort)) : NaN, ok, missing };
  });
  const max = (k) => Math.max(1e-9, ...items.map((i) => i[k]).filter(Number.isFinite));
  const mr = max("rice"), mi = max("ice");
  const W = { rice: num(state.methods.rice) || 0, ice: num(state.methods.ice) || 0, matrix: num(state.methods.matrix) || 0 };
  const msum = (W.rice + W.ice + W.matrix) || 1;
  const LEVEL = { Full: 0, Partial: 1, None: 2 };
  const ranked = items.map((i) => {
    const parts = {
      rice: i.ok.rice ? (i.rice / mr) * 100 * (W.rice / msum) : 0,
      ice: i.ok.ice ? (i.ice / mi) * 100 * (W.ice / msum) : 0,
      matrix: i.ok.matrix ? i.matrix * (W.matrix / msum) : 0,
    };
    const coverage = ["rice", "ice", "matrix"].reduce((a, m) => a + (i.ok[m] ? W[m] : 0), 0) / msum;
    const evidence = coverage >= 0.999 ? "Full" : coverage > 0 ? "Partial" : "None";
    return { ...i, parts, total: parts.rice + parts.ice + parts.matrix, coverage: Math.round(coverage * 100), evidence };
  // Fully scored items first, then partly scored, then unscored, so missing numbers never lift an item.
  }).sort((a, b) => LEVEL[a.evidence] - LEVEL[b.evidence] || b.total - a.total || a.missing.length - b.missing.length);
  const scored = ranked.filter((r) => r.evidence !== "None");
  ranked.forEach((r, n) => {
    r.rank = n + 1;
    if (r.evidence === "None") { r.autoMoscow = "Needs data"; } else {
      const pct = scored.indexOf(r) / Math.max(1, scored.length);
      r.autoMoscow = pct < 0.25 ? "Must" : pct < 0.5 ? "Should" : pct < 0.8 ? "Could" : "Won't";
      // A half-scored item can't be sold as a Must until its numbers are in.
      if (r.evidence === "Partial" && r.autoMoscow === "Must") r.autoMoscow = "Should";
    }
    const top = ["rice", "ice", "matrix"].filter((m) => r.ok[m] && W[m] > 0).sort((a, b) => r.parts[b] - r.parts[a])[0];
    const share = top && r.total > 0 ? Math.round((r.parts[top] / r.total) * 100) : 0;
    r.why = r.evidence === "None" ? `Not scored yet: it needs ${r.missing.join(", ")}.`
      : r.evidence === "Partial" ? `Scored on ${["rice", "ice", "matrix"].filter((m) => r.ok[m] && W[m] > 0).map((m) => METHOD_NAME[m]).join(" and ")} only (${r.coverage}% of the blend). It needs ${r.missing.join(", ")}, so it sits below the fully scored items.`
      : `${share}% of its score comes from ${METHOD_NAME[top]}: ${inputsOf(r, top, state)}.${r.rank > 1 && ranked[r.rank - 2].evidence === "Full" && ranked[r.rank - 2].total - r.total < 5 ? ` Within 5 points of #${r.rank - 1}, so it's a close call.` : ""}`;
  });
  // Thin evidence makes the whole list provisional: nothing is called a Must until the gaps below are filled.
  if (verdict(ranked).status !== "Firm") ranked.forEach((r) => { r.provisional = true; if (r.autoMoscow === "Must") r.autoMoscow = "Should"; });
  [...ranked].filter((r) => Number.isFinite(r.wsjf)).sort((a, b) => b.wsjf - a.wsjf).forEach((r, n) => { r.wsjfRank = n + 1; });
  ranked.forEach((r) => { if (!Number.isFinite(r.wsjf)) r.wsjfRank = null; });
  return ranked;
}
// What's still missing across the list, most-needed first: each item that isn't fully scored, with its gaps.
export const evidenceNeeded = (ranked) => ranked.filter((r) => r.evidence !== "Full").map((r) => ({ name: r.name, evidence: r.evidence, missing: r.missing }));

// Is the ranking firm enough to act on? Provisional when the evidence can't support a confident pick:
// - fewer than 3 fully scored items: RICE and ICE are scored against the best item in the list, so with 1 or 2
//   to compare, a high score mostly says the item was the only one measured;
// - fewer than half the items fully scored: the order covers only part of the backlog;
// - the leader's own confidence is 50% or less: its numbers are a guess;
// - the top two fully scored items are within 5 points: the inputs can't separate them;
// - a number behind the top two is a guess, or nobody has said: a full list of guesses isn't a firm ranking. Only the
//   top two are held to it, since they decide the pick, so nobody has to mark a whole backlog.
// Defaulted weights don't make it provisional (the numbers are still real) but are listed as a way to firm it up.
export const FIRM_MIN = 3;
const list = (a) => a.join(", ").replace(/, ([^,]*)$/, " and $1");
const marked = (r, m) => BASIS.filter(([k]) => r.marks?.[k] === m).map(([, l]) => l);
const pctOf = (v) => `${Math.round(num(v) * 100)}%`;
export function verdict(ranked, defaulted = []) {
  const n = ranked.length, full = ranked.filter((r) => r.evidence === "Full"), scored = ranked.filter((r) => r.evidence !== "None");
  const reasons = [], firmUp = [];
  const gaps = ranked.filter((r) => r.evidence !== "Full").map((r) => `Add ${r.missing.join(", ")} for ${r.name}.`);
  if (!n) return { status: "Not ranked", headline: "No initiatives yet.", reasons: [], firm_up: [], fully_scored: 0, items: 0 };
  if (!scored.length) return { status: "Not ranked", fully_scored: 0, items: n,
    headline: `Not ranked: none of the ${n} items has the numbers to be scored, so their order means nothing yet.`,
    reasons: [`None of the ${n} items has the numbers any method needs.`], firm_up: gaps };
  if (full.length < FIRM_MIN) reasons.push(`${full.length === n ? `There ${n === 1 ? "is only 1 item" : `are only ${n} items`} on the list` : `Only ${full.length} of ${n} items ${full.length === 1 ? "is" : "are"} fully scored`}. RICE and ICE are scored against the best item in the list, so with fewer than ${FIRM_MIN} to compare, a high score mostly reflects how few were measured.`);
  const unscored = ranked.filter((r) => r.evidence !== "Full");
  if (unscored.length && full.length * 2 >= n) reasons.push(`${unscored.length === 1 ? `${unscored[0].name} isn't` : `${unscored.length} items aren't`} fully scored yet, so the order may change once ${unscored.length === 1 ? "it is" : "they are"}.`);
  if (full.length * 2 < n) reasons.push(`Fewer than half the items are fully scored (${full.length} of ${n}), so the order covers only part of the backlog.`);
  const top = ranked[0];
  if (top.evidence === "Full" && num(top.conf) <= 0.5) { reasons.push(`The top item, ${top.name}, has ${pctOf(top.conf)} confidence, so its lead rests on a guess.`); firmUp.push(`Back the reach and impact behind ${top.name} with usage data, a quick test or customer interviews, then raise its confidence.`); }
  if (full.length >= 2 && full[0] === top && top.total - full[1].total < 5) { reasons.push(`${top.name} and ${full[1].name} are within 5 points (${top.total.toFixed(1)} and ${full[1].total.toFixed(1)}), so the inputs can't separate them.`); firmUp.push(`Find one more fact that separates ${top.name} from ${full[1].name}, such as a quick test or the cost of waiting.`); }
  const lead = full[0] === top ? full.slice(0, 2) : [];
  if (lead.length && !Object.keys(top.marks || {}).length) { reasons.push("The order rests only on 1 to 5 ratings. Those are opinions, so no fact backs it."); firmUp.push("Give RICE or ICE some weight, so reach, impact and effort count too."); }
  for (const r of lead) {
    const g = marked(r, "guess"), u = marked(r, "not marked");
    if (g.length) { reasons.push(`The ${list(g)} behind ${r.name} ${g.length === 1 ? "is a guess" : "are guesses"}.`); firmUp.push(`Find something to point to for the ${list(g)} behind ${r.name}, like usage data or a test${g.includes("effort") ? ", or the team's own estimate for effort" : ""}. Then mark ${g.length === 1 ? "it as a fact" : "them as facts"}.`); }
    if (u.length) { reasons.push(`Nobody has said whether the ${list(u)} behind ${r.name} ${u.length === 1 ? "is a fact or a guess" : "are facts or guesses"}.`); firmUp.push(`Mark the ${list(u)} behind ${r.name} as a guess or a fact.`); }
  }
  const later = full.slice(2).reduce((t, r) => t + marked(r, "guess").length + marked(r, "not marked").length, 0);
  firmUp.unshift(...gaps);
  if (full.length < FIRM_MIN && n < FIRM_MIN) firmUp.push(`Add and score at least ${FIRM_MIN} items, so each one has something to be compared with.`);
  if (defaulted.length && reasons.length) firmUp.push(`Set your own ${defaulted.map((d) => d.replace(/ \(.*\)$/, "")).join(" and ")}: the Balanced profile filled them in.`);
  const status = reasons.length ? "Provisional" : "Firm";
  return { status, fully_scored: full.length, items: n, reasons, firm_up: firmUp,
    headline: status === "Firm" ? `Firm: ${full.length === n ? `all ${n}` : `${full.length} of ${n}`} items are fully scored, the top pick is ${(top.total - full[1].total).toFixed(1)} points clear of the next, and the numbers behind those two are facts.${later ? ` ${later} number${later === 1 ? "" : "s"} further down ${later === 1 ? "isn't" : "aren't"} backed by a fact yet.` : ""}`
      : "Provisional: a starting order to check, not a recommendation yet." };
}
// How a rank reads to people: an unscored item has a place in the list but no rank.
export const rankLabel = (r) => (r.evidence === "None" ? "Not ranked" : `#${r.rank}`);
