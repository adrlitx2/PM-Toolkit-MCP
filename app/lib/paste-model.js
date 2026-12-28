// Reading a list pasted from a spreadsheet. Pure functions, so the page, the checks and node can all use them.
// Rules: a column is used only when its heading names a field; a column it can't match is shown by its heading
// and left out; a cell that doesn't fit its field stays blank and is counted. Nothing is guessed.
export const MAX_ROWS = 500;

// Split pasted text into rows of cells. Spreadsheets copy with tabs; a CSV file uses commas and quotes.
export function splitRows(text) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
  if (lines.some((l) => l.includes("\t"))) return lines.filter((l) => l.trim()).map((l) => l.split("\t").map((c) => c.trim().replace(/^"(.*)"$/s, "$1").replace(/""/g, '"')));
  const out = [];
  let row = [], cell = "", q = false;
  const s = String(text || "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"' && !cell.trim()) { q = true; cell = ""; }
    else if (ch === ",") { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { row.push(cell.trim()); out.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  row.push(cell.trim()); out.push(row);
  return out.filter((r) => r.some((c) => c !== ""));
}

export const norm = (s) => String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();

// Readers for each kind of field. Each returns { v } when the cell fits, or { bad: true } when it doesn't.
const clean = (c) => String(c).replace(/[,$\s]/g, "").replace(/%$/, "");
export const read = {
  text: () => (c) => ({ v: String(c).trim() }),
  num: (min = 0, max = Infinity) => (c) => { const n = +clean(c); return Number.isFinite(n) && n >= min && n <= max ? { v: n } : { bad: true }; },
  dots: () => (c) => { const n = +clean(c); return Number.isInteger(n) && n >= 1 && n <= 5 ? { v: n } : { bad: true }; },
  // A list of [value, label] options: matches the value, the whole label, or the label's first word.
  opts: (opts, extra = {}) => (c) => {
    const t = norm(c), n = +clean(c);
    if (t in extra) return { v: extra[t] };
    for (const [v, l] of opts.map((o) => (Array.isArray(o) ? o : [o, String(o)]))) {
      if ((typeof v === "number" && n === v) || norm(v) === t || norm(l) === t || norm(l).split(" ")[0] === t) return { v };
    }
    return { bad: true };
  },
  yesno: () => (c) => { const t = norm(c); if (["yes", "y", "true", "x", "1", "ready", "done"].includes(t)) return { v: true }; if (["no", "n", "false", "0", "not yet", "not ready"].includes(t)) return { v: false }; return { bad: true }; },
};

// fields: [{ k, label, names: ["heading", ...], read, rule, name: true for the one that holds each item's name }]
export function readTable(text, fields) {
  const all = splitRows(text);
  const res = { count: 0, rows: [], used: [], unused: [], bad: [], header: false, noName: false, cut: 0, preview: [] };
  if (!all.length) return res;
  const nameF = fields.find((f) => f.name);
  const match = (h) => { const t = norm(h); return t ? fields.find((f) => [f.label, ...(f.names || [])].some((n) => norm(n) === t)) : null; };
  const first = all[0];
  res.header = first.some((c) => match(c));
  let cols;
  if (res.header) {
    const taken = new Set();
    cols = first.map((h, i) => { const f = match(h); if (f && !taken.has(f.k)) { taken.add(f.k); res.used.push({ col: h, field: f }); return f; } if (String(h).trim()) res.unused.push(String(h).trim()); else if (all.slice(1).some((r) => r[i])) res.unused.push(`Column ${i + 1}`); return null; });
    if (!taken.has(nameF.k)) { res.noName = true; return res; }
  } else {
    // No heading row: only the first column is read, as names. The rest is named and left out.
    cols = first.map((_, i) => (i === 0 ? nameF : null));
    res.used.push({ col: "Column 1", field: nameF });
    const width = Math.max(...all.map((r) => r.length));
    for (let i = 1; i < width; i++) if (all.some((r) => r[i])) res.unused.push(`Column ${i + 1}`);
  }
  let body = res.header ? all.slice(1) : all;
  if (body.length > MAX_ROWS) { res.cut = body.length - MAX_ROWS; body = body.slice(0, MAX_ROWS); }
  const bad = {};
  for (const r of body) {
    const name = String(r[cols.indexOf(nameF)] ?? "").trim();
    if (!name) continue;
    const row = {};
    cols.forEach((f, i) => {
      if (!f) return;
      const c = r[i] == null ? "" : String(r[i]).trim();
      if (c === "") return;
      const got = f.read(c);
      if (got.bad) { (bad[f.k] ||= { field: f, n: 0, eg: c }).n++; return; }
      row[f.k] = got.v;
    });
    res.rows.push(row);
  }
  res.count = res.rows.length;
  res.bad = Object.values(bad);
  res.preview = res.rows.slice(0, 3);
  return res;
}

// True when a list still holds exactly the sample items, so clearing it loses nothing the person entered.
export const sameItems = (a, b) => JSON.stringify(a) === JSON.stringify(b);
