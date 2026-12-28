// Kano analyzer: survey answers per feature become a Kano category plus Better and Worse scores.
// Shared by the tool page and the MCP server.
export const KANO = "kano";
export const validKano = (v) => Array.isArray(v?.items);
export const CATS = [
  ["M", "Must-be", "#b42318", "People expect it. Missing it hurts, having it earns no praise."],
  ["O", "Performance", "#0f8f7e", "More is better. Satisfaction rises with how well it's done."],
  ["A", "Attractive", "#3b6fd6", "A delight. Nobody asks for it, but they notice it."],
  ["I", "Indifferent", "#8a9199", "People don't care either way."],
  ["R", "Reverse", "#b8460b", "Some people would rather not have it."],
  ["Q", "Questionable", "#c9ced3", "Contradictory answers. Usually a confusing question."],
];
const NAME = Object.fromEntries(CATS.map(([k, n]) => [k, n]));
const COLOR = Object.fromEntries(CATS.map(([k, , c]) => [k, c]));
export const ANS = ["I like it", "I expect it", "I'm neutral", "I can live with it", "I dislike it"];
// Standard Kano evaluation table: row = answer if the feature is there, column = answer if it isn't.
const TABLE = ["QAAAO", "RIIIM", "RIIIM", "RIIIM", "RRRRQ"];
export const classify = (fn, dys) => TABLE[fn][dys];

export const SAMPLE = () => ({
  title: "Sample: what customers think of the planned features (made-up survey)",
  respondents: "",
  items: [
    { id: "k1", srcId: "s1", name: "Auto-import web form leads into the CRM", c: { A: 6, O: 18, M: 9, I: 5, R: 0, Q: 1 } },
    { id: "k2", srcId: "s2", name: "Text customers a crew arrival window", c: { A: 15, O: 9, M: 4, I: 8, R: 1, Q: 0 } },
    { id: "k3", srcId: "s3", name: "Instant quote from inventory photos", c: { A: 17, O: 6, M: 2, I: 11, R: 2, Q: 1 } },
    { id: "k4", srcId: "s4", name: "Dispatcher drag-and-drop crew board", c: { A: 3, O: 8, M: 16, I: 9, R: 0, Q: 0 } },
    { id: "k5", srcId: "s5", name: "Post-move review request", c: { A: 4, O: 3, M: 2, I: 19, R: 6, Q: 0 } },
    { id: "k6", srcId: "s6", name: "B2B portal for property managers", c: { A: 8, O: 5, M: 3, I: 20, R: 1, Q: 0 } },
  ],
});

// Category = most common answer; ties go Must-be > Performance > Attractive > Indifferent.
export function analyze(it) {
  const c = { A: 0, O: 0, M: 0, I: 0, R: 0, Q: 0, ...it.c };
  const n = Object.values(c).reduce((a, b) => a + (+b || 0), 0);
  const core = (+c.A) + (+c.O) + (+c.M) + (+c.I);
  const better = core ? ((+c.A) + (+c.O)) / core : 0;
  const worse = core ? ((+c.O) + (+c.M)) / core : 0; // shown as a negative number by convention
  let cat = "I", best = -1;
  for (const k of ["M", "O", "A", "I", "R", "Q"]) if ((+c[k] || 0) > best) { best = +c[k] || 0; cat = k; }
  if (!n) cat = "–";
  const valueScore = Math.max(1, Math.min(5, Math.round(1 + 4 * Math.max(better, worse))));
  return { ...it, c, n, better, worse, cat, valueScore };
}

