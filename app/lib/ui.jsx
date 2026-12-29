// Small shared controls. Inputs look like inputs; calculated numbers are bold and mono.
import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { createRoot } from "react-dom/client";
import { exportAll, importAll } from "./store.js";
import { printReport } from "./report.js";
import { mdCredit } from "./credit.js";
export { mdCredit };

export const spring = { type: "spring", stiffness: 420, damping: 34, mass: 0.7 };
export const fmt = (n, d = 0) => n !== "" && n != null && Number.isFinite(+n) ? Number(n).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d }) : "–";
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function download(text, name, type = "text/plain") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function useToast() {
  const [note, setNote] = useState("");
  const t = useRef();
  const flash = (s) => { setNote(s); clearTimeout(t.current); t.current = setTimeout(() => setNote(""), 2400); };
  // The status line is always in the page, so screen readers announce each new note (WCAG 4.1.3). The toast is what eyes see.
  const el = <><p className="sr" role="status" aria-live="polite">{note}</p><AnimatePresence>{note && <motion.p className="tk-toast" aria-hidden="true" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{note}</motion.p>}</AnimatePresence></>;
  return [flash, el];
}
export async function copy(text, flash, what = "Copied") {
  try { await navigator.clipboard.writeText(text); flash(what); } catch { download(text, "export.md", "text/markdown"); flash("Clipboard blocked, so it downloaded instead"); }
}

// Small (i) next to a label. ui.js shows the text on hover, focus or tap.
export function Tip({ term, children }) {
  return <button type="button" className="tip" data-term={term} data-tip={children} aria-label={"More about " + term} aria-expanded="false">i</button>;
}
export function Slider({ label, value, onChange, hint, suffix = "%", min = 0, max = 100, step = 5, show }) {
  return (
    <label className="tk-slider">
      <span className="tk-slider-top"><span>{label}</span><output>{show ? show(value) : <>{value}{suffix}</>}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
// Numbers are typed as text so every phone keyboard works: commas, spaces, "$" and "%" are ignored,
// a half-typed "2." stays on screen, anything over the maximum snaps to it, and the minimum applies when you leave the field.
const parseNum = (t) => { const c = String(t).replace(/[,\s$%]/g, ""); if (c === "" || c === "-" || c === ".") return ""; const n = Number(c); return Number.isFinite(n) ? n : null; };
export function Num({ value, onChange, min, max, step = 1, label, placeholder }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? (value === "" || value == null || !Number.isFinite(+value) ? "" : String(value));
  const hi = (n) => (n !== "" && max != null && n > +max ? +max : n);
  const lo = (n) => (n !== "" && min != null && n < +min ? +min : n);
  const nudge = (d) => { const n = parseNum(shown); const v = lo(hi(Math.round(((n === "" || n == null ? 0 : n) + d * step) * 1e6) / 1e6)); setDraft(String(v)); onChange(v); };
  return <input className="tk-num" type="text" inputMode="decimal" autoComplete="off" aria-label={label} placeholder={placeholder} value={shown}
    onFocus={() => setDraft(shown)}
    onChange={(e) => {
      const t = e.target.value, n = parseNum(t);
      if (n === null) return setDraft(t); // not a number yet: keep what they typed, change nothing
      const c = hi(n);
      setDraft(c !== n ? String(c) : t);
      if (c !== value) onChange(c);
    }}
    onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); nudge(e.key === "ArrowUp" ? 1 : -1); } }}
    onBlur={() => { const n = parseNum(draft ?? ""); if (n !== null) { const c = lo(hi(n)); if (c !== value) onChange(c); } setDraft(null); }} />;
}
export function Text({ value, onChange, label, placeholder, area, rows = 3 }) {
  return area
    ? <textarea className="tk-text" aria-label={label} placeholder={placeholder} rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    : <input className="tk-text" aria-label={label} placeholder={placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
}
// A rating nobody has picked shows as "Not set", not as whichever option happens to come first.
export function Sel({ value, onChange, opts, label, numeric }) {
  const known = opts.some((o) => String(Array.isArray(o) ? o[0] : o) === String(value ?? ""));
  return <select className="tk-sel" aria-label={label} value={known ? value : ""} onChange={(e) => onChange(numeric ? +e.target.value : e.target.value)}>
    {!known && <option value="" disabled>Not set</option>}
    {opts.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option>; })}</select>;
}
export function Dots({ value, onChange, label, n = 5 }) {
  return <span className="tk-dots" role="radiogroup" aria-label={label}>
    {Array.from({ length: n }, (_, i) => i + 1).map((k) => <button key={k} type="button" role="radio" aria-checked={value === k} aria-label={`${label} ${k} of ${n}`}
      className={k <= value ? "on" : ""} onClick={() => onChange(k)} />)}</span>;
}
export function Field({ label, hint, wide, children }) {
  return <label className={"tk-field" + (wide ? " wide" : "")}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

// A quiet line by the Export button: everything saves in this browser as you type.
export function SaveState() {
  const [st, setSt] = useState(null);
  useEffect(() => {
    let t; const t0 = Date.now();
    const f = (e) => { if (e.detail.ok && Date.now() - t0 < 1500) return; // the page filling in the sample isn't an edit
      setSt(e.detail.ok ? "saved" : "fail"); clearTimeout(t); if (e.detail.ok) t = setTimeout(() => setSt("idle"), 2200); };
    addEventListener("pmtk:saved", f); return () => { removeEventListener("pmtk:saved", f); clearTimeout(t); };
  }, []);
  const text = st === "fail" ? "Couldn't save. This browser is blocking storage, so use Export to keep a copy"
    : st === "saved" ? "Saved on this device" : st === "idle" ? "All changes saved on this device" : "Edit anything. It saves on this device as you type";
  return <p className={"tk-saved" + (st === "saved" ? " on" : "") + (st === "fail" ? " bad" : "")} role="status" aria-live="polite">
    <i aria-hidden="true">{st === "fail" ? "!" : "✓"}</i>{text}</p>;
}

// Import and export everything in the toolkit as one JSON file.
export function BackupButtons({ flash }) {
  const inp = useRef();
  return <>
    <button type="button" className="btn ghost" onClick={() => download(exportAll(), "product-toolkit.json", "application/json")}>Save all to file</button>
    <button type="button" className="btn ghost" onClick={() => inp.current.click()}>Load from file</button>
    <input ref={inp} type="file" accept="application/json,.json" hidden onChange={async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { importAll(await f.text()); flash("Loaded. Refreshing…"); setTimeout(() => location.reload(), 600); } catch (err) { flash(err.message || "Couldn't read that file"); }
      e.target.value = "";
    }} />
  </>;
}

// One Export menu per tool: a report with charts first, plain formats after, and the
// whole-toolkit backup at the bottom.
export function ExportMenu({ flash, name, report, markdown, csv, onReset, resetLabel = "Reset to the sample" }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(), inp = useRef();
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const run = (f) => () => { setOpen(false); f(); };
  const items = [
    report && ["Report with charts", "Opens in any browser", run(() => { download(report(), name + "-report.html", "text/html"); flash("Report downloaded"); })],
    report && ["Print or save as PDF", "Uses your browser's print window", run(() => { if (!printReport(report())) flash("Allow pop-ups to print"); })],
    markdown && ["Copy as text", "Markdown, ready for a doc or ticket", run(() => copy(mdCredit(markdown()), flash, "Copied as Markdown"))],
    csv && ["Spreadsheet (.csv)", "", run(() => download(csv(), name + ".csv", "text/csv"))],
  ].filter(Boolean);
  return (<>
    <div className="xm" ref={wrap}>
      <button type="button" className="btn primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Export <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>
      <AnimatePresence>{open && (
        <motion.div className="xm-menu" role="menu" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }}>
          {items.map(([t, sub, f]) => <button key={t} type="button" role="menuitem" onClick={f}><b>{t}</b>{sub && <small>{sub}</small>}</button>)}
          <hr />
          <small className="xm-h">All toolkit data</small>
          <button type="button" role="menuitem" onClick={run(() => download(exportAll(), "product-toolkit.json", "application/json"))}><b>Save everything to a file</b><small>One file with every tool, to keep or move to another device</small></button>
          <button type="button" role="menuitem" onClick={() => inp.current.click()}><b>Restore a backup</b></button>
          {onReset && <button type="button" role="menuitem" onClick={run(onReset)}><b>{resetLabel}</b></button>}
        </motion.div>)}
      </AnimatePresence>
      <input ref={inp} type="file" accept="application/json,.json" hidden onChange={async (e) => {
        const f = e.target.files[0]; if (!f) return; setOpen(false);
        try { importAll(await f.text()); flash("Restored. Refreshing…"); setTimeout(() => location.reload(), 600); } catch (err) { flash(err.message || "Couldn't read that file"); }
        e.target.value = "";
      }} />
    </div>
    <SaveState />
  </>);
}

// Charts draw on a narrower canvas on phones so their labels stay readable.
export function useChartW() {
  const q = typeof matchMedia !== "undefined" ? matchMedia("(max-width: 560px)") : null;
  const [w, setW] = useState(q?.matches ? 320 : 640);
  useEffect(() => { if (!q) return; const f = () => setW(q.matches ? 320 : 640); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  return w;
}

// Movement helpers. All of them sit still when the device asks for reduced motion.
const still = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Mount a tool with motion that respects the reduced-motion setting.
export function mount(App) {
  const el = typeof document !== "undefined" && document.getElementById("app");
  if (el) createRoot(el).render(<MotionConfig reducedMotion="user"><App /></MotionConfig>);
}

// A number that counts to its new value instead of jumping.
export function Count({ value, d = 0, className }) {
  const [shown, setShown] = useState(still() ? value : 0);
  const from = useRef(still() ? value : 0);
  useEffect(() => {
    const end = +value || 0;
    if (still()) { setShown(end); from.current = end; return; }
    const start = from.current, t0 = performance.now(), dur = 650;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 3), v = start + (end - start) * k;
      setShown(v); from.current = v;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{fmt(shown, d)}</span>;
}

// A half-circle gauge that fills to value out of max.
export function Gauge({ value, max = 100, tone = "good", label }) {
  const p = Math.max(0, Math.min(1, (+value || 0) / max));
  return (
    <svg className={"tk-gauge " + tone} viewBox="0 0 120 68" role="img" aria-label={`${label || "Gauge"}: ${fmt(value)} of ${max}`}>
      <path d="M10 62 A50 50 0 0 1 110 62" className="trk" pathLength="1" />
      <motion.path d="M10 62 A50 50 0 0 1 110 62" className="val" pathLength="1" initial={{ pathLength: 0 }} animate={{ pathLength: p }} transition={{ type: "spring", stiffness: 90, damping: 20 }} />
    </svg>
  );
}

// Remembers each item's last position so a list can show what just moved, and by how much.
export function useRankDeltas(list) {
  const prev = useRef(null);
  const [d, setD] = useState({});
  const sig = list.map((r) => r.id).join("|");
  useEffect(() => {
    const now = Object.fromEntries(list.map((r, i) => [r.id, i]));
    const before = prev.current; prev.current = now;
    if (!before) return;
    const out = {};
    for (const id in now) if (id in before && before[id] !== now[id]) out[id] = before[id] - now[id];
    if (!Object.keys(out).length) return;
    setD({ ...out, _t: Date.now() });
    const t = setTimeout(() => setD({}), 2200);
    return () => clearTimeout(t);
  }, [sig]);
  return d;
}

export function Moved({ d, t }) {
  return (
    <AnimatePresence>
      {d ? <motion.span key={t} className={"tk-delta " + (d > 0 ? "up" : "down")} initial={{ opacity: 0, y: d > 0 ? 6 : -6, scale: .8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }}
        aria-label={`Moved ${d > 0 ? "up" : "down"} ${Math.abs(d)}`}>{d > 0 ? "▲" : "▼"}{Math.abs(d)}</motion.span> : null}
    </AnimatePresence>
  );
}

// Readiness checks, the same way in every tool: what still needs fixing shows first, and the checks that pass
// fold behind one line, so a long list of ticks doesn't bury the one thing to fix.
export function Checks({ list }) {
  const rows = (list || []).map(([n, ok, t, miss]) => ({ n, ok: !!ok, t, miss })), fails = rows.filter((r) => !r.ok), pass = rows.filter((r) => r.ok);
  const li = (r) => <li key={r.n} className={r.ok ? "ok" : ""}><i aria-hidden="true">{r.ok ? "✓" : "!"}</i>{r.t != null && r.t !== "" ? <span><b>{r.n}.</b> {r.t}.</span> : <span>{r.n}{!r.ok && (r.miss ? <span className="ck-miss"> (not yet: {r.miss})</span> : <span className="sr-only"> (not yet)</span>)}</span>}</li>;
  return <div className="ck-list">
    {fails.length > 0 && <ul className="ps-checks">{fails.map(li)}</ul>}
    {pass.length > 0 && <details className="ck-pass"><summary>{fails.length ? `Show the ${pass.length} that pass` : `All ${pass.length} checks pass`}</summary><ul className="ps-checks">{pass.map(li)}</ul></details>}
  </div>;
}
