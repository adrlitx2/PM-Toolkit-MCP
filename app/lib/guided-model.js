// Shared pieces for the toolkit's AI checks: each tool is a list of items (a use case, a feature), each answered
// one question at a time, scored by plain shared math that the page and the MCP server both run. Weights and
// cutoffs live in settings, so a team can change them; the defaults are starting points, not standards.
export const num = (v) => (v === "" || v == null || typeof v === "boolean" || !Number.isFinite(+v) ? null : +v);
export const validItems = (v) => Array.isArray(v?.items);
// Each setting's value, falling back to its default when blank or out of range.
export function settingsOf(SET, s) {
  return Object.fromEntries(SET.map((x) => { const v = num(s?.settings?.[x.id]); return [x.id, v == null ? x.def : Math.min(x.max ?? Infinity, Math.max(x.min ?? -Infinity, v))]; }));
}
// A field counts as answered when it holds a number (or a choice, for choices). Text fields are optional.
export const answered = (f, it) => (f.type === "enum" ? !!String(it?.[f.id] ?? "").trim() : f.type === "text" || f.type === "list" ? true : num(it?.[f.id]) != null);
export const missingOf = (FIELDS, it) => FIELDS.filter((f) => !f.optional && !answered(f, it));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const pct = (v, d = 0) => (v == null ? "–" : `${(v * 100).toFixed(d)}%`);
export const money = (v) => (v == null || !Number.isFinite(v) ? "–" : (v < 0 ? "-" : "") + "$" + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) < 10 ? 4 : 0 }));
// Weighted average of 1-to-5 ratings, scaled to 0 to 100 the way the specs do (a 5 everywhere is 100, a 1 everywhere is 20).
export const weighted = (pairs) => { const w = pairs.reduce((a, [, x]) => a + x, 0); return w ? (pairs.reduce((a, [v, x]) => a + v * x, 0) / w) * 20 : 0; };
// Run one tool over every item: answered items get their result, the rest wait for their answers.
export function analyzeWith(M, s) {
  const set = settingsOf(M.SETTINGS || [], s);
  const rows = (s?.items || []).map((it) => {
    const miss = missingOf(M.FIELDS, it);
    if (miss.length) return { ...it, ready: false, missing: miss.map((f) => f.id), verdict: "Answer the questions", tone: "none", score: null, facts: [], flags: [`${miss.length} question${miss.length > 1 ? "s" : ""} left: ${miss.map((f) => f.label.toLowerCase()).join(", ")}`] };
    return { ...it, ready: true, missing: [], ...M.run(it, set) };
  });
  return { rows, settings: set, summary: M.summary(rows), done: rows.filter((r) => r.ready).length };
}
