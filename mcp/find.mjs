// Keyword search over the toolkit: a BM25 word match over each tool's id, name, summary and "also asked as" phrases,
// so list_tools can put the best match for someone's words first.
const STOP = new Set("a an the and or of to for in on at by with from is are be it this that i we my our me us you your do does how what which who can could would should will just like so not into than then them they their there about all any some up out as if its was were has have had need want get make help please give set see find put let lay one each per vs versus".split(" "));
const stem = (w) => w.replace(/(ings|ing|ies|ied|es|ed|s)$/, (m) => (m === "ies" || m === "ied" ? "y" : "")).replace(/(.)\1$/, "$1");
const toks = (s) => String(s).toLowerCase().replace(/[^a-z0-9$ ]+/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w) && w.length > 1).map(stem);
export function finder(tools) {
  const docs = tools.map((t) => ({ t, words: toks([t.id, t.name, t.summary, ...(t.asked || [])].join(" ")) }));
  const N = docs.length, avg = docs.reduce((a, d) => a + d.words.length, 0) / N, df = new Map();
  for (const d of docs) for (const w of new Set(d.words)) df.set(w, (df.get(w) || 0) + 1);
  return (query, most = 8) => {
    const q = toks(String(query).slice(0, 500));
    return docs.map((d) => ({ t: d.t, s: q.reduce((a, w) => { const f = d.words.filter((x) => x === w).length; if (!f) return a;
      return a + Math.log(1 + (N - df.get(w) + 0.5) / (df.get(w) + 0.5)) * (f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.words.length) / avg)); }, 0) }))
      .filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, most).map((r) => r.t);
  };
}
