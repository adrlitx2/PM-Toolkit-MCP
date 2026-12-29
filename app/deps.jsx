// Dependency mapper: draw what waits on what, find the longest chain and any loops, flag backlog
// order that puts work above what it needs, and give every outside dependency a ROAM status.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, useToast, Text, Sel, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C, clip } from "./lib/report.js";
import { STKEY, validST, SAMPLE as STSAMPLE } from "./lib/story-model.js";
import { BKEY, validB, SAMPLE as BSAMPLE, live } from "./lib/backlog-model.js";
import { DKEY, validD, SAMPLE, ROAM, ROAM_LINE, analyze } from "./lib/dep-model.js";
export { SAMPLE };

const NW = 200, NH = 74, GX = 64, GY = 14, PAD = 8;
function layout(nodes) {
  const cols = new Map();
  [...nodes].sort((a, b) => (a.ext === b.ext ? 0 : a.ext ? 1 : -1)).forEach((n) => { if (!cols.has(n.level)) cols.set(n.level, []); cols.get(n.level).push(n); });
  const pos = new Map(); let maxRows = 0;
  [...cols.entries()].forEach(([lv, list]) => { maxRows = Math.max(maxRows, list.length); list.forEach((n, i) => pos.set(n.id, { x: PAD + lv * (NW + GX), y: PAD + i * (NH + GY) })); });
  const levels = Math.max(1, ...nodes.map((n) => n.level + 1));
  return { pos, W: PAD * 2 + levels * NW + (levels - 1) * GX, H: PAD * 2 + maxRows * NH + (maxRows - 1) * GY };
}
// A title on up to two lines of k characters, so it stays inside its box; the second line ends in … when cut.
const two = (t, k) => { const w = String(t).split(/\s+/); let a = ""; while (w.length && (a ? a.length + 1 + w[0].length : w[0].length) <= k) a = a ? a + " " + w.shift() : w.shift(); if (!a) { a = clip(w.shift(), k); } return w.length ? [a, clip(w.join(" "), k)] : [a]; };
const curve = (a, b) => { const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2, m = (x1 + x2) / 2; return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2 - 6},${y2}`; };

function Graph({ a, sel, onPick }) {
  const { pos, W, H } = layout(a.nodes);
  return (
    <>
    <p className="dp-swipe">Swipe sideways to see the whole map.</p>
    <div className="dp-scroll">
      <div className="dp-graph" style={{ width: W, height: H }}>
        <svg width={W} height={H} aria-hidden="true">
          <defs><marker id="dp-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className="dp-head" /></marker></defs>
          {a.edges.map((e) => { const p = pos.get(e.from), q = pos.get(e.to); if (!p || !q) return null;
            const crit = a.critical.path.includes(e.from) && a.critical.path.includes(e.to) && a.critical.path.indexOf(e.to) === a.critical.path.indexOf(e.from) + 1;
            const bad = a.conflicts.some((c) => c.from === e.from && c.to === e.to);
            const on = sel && (e.from === sel || e.to === sel);
            return <path key={e.from + e.to} d={curve(p, q)} className={"dp-edge" + (crit ? " crit" : "") + (bad ? " bad" : "") + (on ? " on" : "")} markerEnd="url(#dp-arr)" />; })}
        </svg>
        {a.nodes.map((n) => { const p = pos.get(n.id); return (
          <motion.button key={n.id} type="button" initial={false} animate={{ left: p.x, top: p.y }} transition={spring} className={"dp-node" + (n.ext ? " out" : "") + (n.crit ? " crit" : "") + (n.loop ? " loop" : "") + (sel === n.id ? " sel" : "")}
            style={{ width: NW, height: NH }} title={n.title || undefined} onClick={() => onPick(n.id)} aria-pressed={sel === n.id}>
            <b>{n.title || "New item"}</b>
            <small>{n.ext ? `${n.team || "Outside team"}${n.roam ? ` · ${n.roam}` : " · no plan"}` : `${n.pts || "?"} pts${n.feeds.length ? ` · ${n.feeds.length} wait${n.feeds.length > 1 ? "" : "s"} on it` : ""}`}</small>
          </motion.button>); })}
      </div>
    </div>
    </>
  );
}

function markdown(d, a) {
  const name = (id) => a.nodes.find((n) => n.id === id)?.title || id;
  return [`# ${d.title}`, "", `Longest chain (${a.critical.w} points): ${a.critical.path.map(name).join(" → ")}`, "",
    "| Item | Team | Waits on | Outside | ROAM |", "|---|---|---|---|---|",
    ...a.nodes.map((n) => `| ${n.title} | ${n.team || ""} | ${n.needs.map(name).join("; ")} | ${n.ext ? "Yes" : ""} | ${n.roam || ""} |`), "",
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`, name = (id) => a.nodes.find((n) => n.id === id)?.title || id;
  return [["item", "team", "outside", "roam", "expected", "waits_on", "needed_by", "on_longest_chain"], ...a.nodes.map((n) => [q(n.title), q(n.team), n.ext ? "yes" : "no", n.roam || "", q(n.when), q(n.needs.map(name).join("; ")), q(n.feeds.map(name).join("; ")), n.crit ? "yes" : "no"])].map((x) => x.join(",")).join("\n");
}
export function report(d, a = analyze(d, BSAMPLE(), STSAMPLE())) {
  const { pos, W, H } = layout(a.nodes), name = (id) => a.nodes.find((n) => n.id === id)?.title || id;
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Dependency map"><defs><marker id="a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.line}"/></marker></defs>` +
    a.edges.map((e) => { const crit = a.critical.path.indexOf(e.to) === a.critical.path.indexOf(e.from) + 1 && a.critical.path.includes(e.from); const bad = a.conflicts.some((c) => c.from === e.from && c.to === e.to);
      return `<path d="${curve(pos.get(e.from), pos.get(e.to))}" fill="none" stroke="${bad ? C.warn : crit ? C.a : C.line}" stroke-width="${crit || bad ? 2.5 : 1.5}" marker-end="url(#a)"/>`; }).join("") +
    a.nodes.map((n) => { const p = pos.get(n.id); return `<rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="8" fill="${n.ext ? "#fff7ed" : "#fff"}" stroke="${n.crit ? C.a : n.ext ? C.warn : C.line}" stroke-width="${n.crit ? 2 : 1}" ${n.ext ? 'stroke-dasharray="5 4"' : ""}/>` +
      `<g><title>${esc(n.title || "New item")}</title>${two(n.title || "New item", 24).map((ln, j) => `<text x="${p.x + 10}" y="${p.y + 22 + j * 17}" class="l">${esc(ln)}</text>`).join("")}<text x="${p.x + 10}" y="${p.y + 62}" class="s">${esc(clip(n.ext ? `${n.team || "Outside"} · ${n.roam || "no plan"}` : `${n.pts || "?"} pts`, 30))}</text></g>`; }).join("") + `</svg>`;
  const ext = a.nodes.filter((n) => n.ext);
  const body = stats([["Items", String(a.nodes.length)], ["Links", String(a.edges.length)], ["Longest chain", `${a.critical.w} pts`], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`, a.checks.every((c) => c[1]) ? "good" : "warn"]]) +
    `<h2>The map</h2>${svg}` + legend([[C.a, "Longest chain"], [C.warn, "Outside work, or ordered wrong"], [C.line, "Other links"]]) +
    `<div class="callout"><p><b>Longest chain, ${a.critical.w} points</b></p><p>${a.critical.path.map((id) => esc(name(id))).join(" → ")}</p></div>` +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>` +
    (ext.length ? `<h2>Outside dependencies</h2>` + table(["Item", "Team", "Expected", "ROAM"], ext.map((n) => [esc(n.title), esc(n.team || ""), esc(n.when || "Not set"), n.roam ? esc(n.roam) : `<span style="color:${C.warn}">Not set</span>`])) : "") +
    `<p><small>ROAM: Resolved, Owned, Accepted or Mitigated.</small></p>`;
  const fails = a.checks.filter((c) => !c[1]).length;
  return reportHTML({ title: d.title, kicker: "Dependency map", body,
    summary: `The longest chain is ${a.critical.path.length} items and ${a.critical.w} points. ${fails ? `${fails} check${fails > 1 ? "s need" : " needs"} attention.` : "All four checks pass."}` });
}

function App() {
  const [d, setD] = useSlice(DKEY, SAMPLE, validD);
  const bl = useOther(BKEY, BSAMPLE, validB);
  const st = useOther(STKEY, STSAMPLE, validST);
  const [sel, setSel] = useState(null);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const a = useMemo(() => analyze(d, bl, st), [d, bl, st]);
  const name = (id) => a.nodes.find((n) => n.id === id)?.title || "New item";
  const cur = a.nodes.find((n) => n.id === sel) || a.nodes.find((n) => n.id === a.critical.path[a.critical.path.length - 1]) || a.nodes[0];
  const up = (id, patch) => setD((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  const toggleDep = (to, from) => setD((s) => { const has = s.edges.some((e) => e.from === from && e.to === to);
    return { ...s, edges: has ? s.edges.filter((e) => !(e.from === from && e.to === to)) : [...s.edges, { from, to }] }; });
  const pull = () => {
    const have = new Set(d.nodes.map((n) => n.bkId).filter(Boolean));
    const add = live(bl, st).filter((r) => !have.has(r.id)).map((r) => ({ id: uid(), bkId: r.id, title: r.title, team: "" }));
    setD((s) => ({ ...s, nodes: [...s.nodes, ...add] }));
    flash(add.length ? `Added ${add.length} backlog item${add.length > 1 ? "s" : ""}. Open one to say what it waits on.` : "Every backlog item is already on the map");
  };
  const addOne = (ext) => { const id = uid(); setD((s) => ({ ...s, nodes: [...s.nodes, ext ? { id, ext: true, title: "", team: "", roam: "", when: "" } : { id, title: "", team: "" }] })); setOpen(id); setSel(id); };
  const rows = [...a.nodes].sort((x, y) => x.level - y.level || (x.ext === y.ext ? 0 : x.ext ? 1 : -1));

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull in the backlog</button>
          <button type="button" className="btn" onClick={() => addOne(true)}>Add outside work</button>
          <ExportMenu flash={flash} name="dependency-map" report={() => report(d, a)} markdown={() => markdown(d, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your map with the sample?")) setD(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="panel dp-panel">
        <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">map<Tip term="longest chain">The chain of work, linked by what waits on what, with the most story points. It sets the shortest time the whole set can take, so a slip anywhere on it moves the finish.</Tip></span></span></h2>
        <p className="tk-help">Work flows left to right. Pick an item to see what it waits on and what waits on it.</p>
        <Graph a={a} sel={sel} onPick={(id) => setSel(sel === id ? null : id)} />
        <ul className="ps-key"><li><i className="dp-k crit" />Longest chain, {a.critical.w} pts</li><li><i className="dp-k out" />Outside work</li><li><i className="dp-k bad" />Ordered wrong in the backlog</li></ul>
      </div>

      <div className="sc-top dp-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">{cur ? (cur.title || "New item") : "Pick an item"}</span></h2>
          {cur && <>
            <p className="dp-sub">{cur.ext ? `Outside work · ${cur.team || "no team yet"}${cur.when ? ` · expected ${cur.when}` : ""}` : `${cur.pts || "?"} points${cur.team ? ` · ${cur.team}` : ""}${cur.order != null ? ` · number ${cur.order + 1} in the backlog` : ""}`}</p>
            <div className="dp-two">
              <div><span className="label">Waits on</span>{cur.needs.length ? <ul className="dp-list">{cur.needs.map((id) => <li key={id}><button type="button" onClick={() => setSel(id)}>{name(id)}</button></li>)}</ul> : <p className="dp-none">Nothing. It can start now.</p>}</div>
              <div><span className="label">Needed by</span>{cur.feeds.length ? <ul className="dp-list">{cur.feeds.map((id) => <li key={id}><button type="button" onClick={() => setSel(id)}>{name(id)}</button></li>)}</ul> : <p className="dp-none">Nothing waits on it.</p>}</div>
            </div>
            {cur.ext && <p className={"dp-roam" + (cur.roam ? "" : " warn")}>{cur.roam ? <><b>{cur.roam}.</b> {ROAM_LINE[cur.roam]}.</> : "No ROAM status yet. Agree who owns it and what happens if it slips."}</p>}
            <div className="ps-acts"><button type="button" className="btn primary" onClick={() => setOpen(cur.id)}>Edit this item</button></div>
          </>}
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Checks<Tip term="ROAM">A way to agree what happens with each risk or dependency: Resolved, Owned, Accepted or Mitigated.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{a.checks.filter((c) => c[1]).length} of {a.checks.length} pass</b><small>{a.bottleneck ? `${a.bottleneck.title} has ${a.bottleneck.feeds.length} items waiting on it` : "No single item holds up several others"}</small></div></div>
          <Checks list={a.checks} />
          {a.conflicts.length > 0 && <div className="ps-acts"><a className="btn" href="/toolkit/backlog">Reorder the backlog</a></div>}
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Items and <span className="tip-wrap">links<Tip term="links">Open an item and tick what it waits on. Backlog items take their name and size from the backlog.</Tip></span></span></h2>
      <div className="dp-add"><button type="button" className="btn" onClick={() => addOne(false)}>Add an item</button></div>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((n, i) => (
            <motion.li key={n.id} layout transition={spring} className={"kano-row" + (open === n.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head dp" aria-expanded={open === n.id} onClick={() => { setOpen(open === n.id ? null : n.id); setSel(n.id); }}>
                <span className="tk-idx">{i + 1}</span>
                <span className="kano-name">{n.title || "New item"}<small>{n.needs.length ? `Waits on ${n.needs.length}` : "Can start now"}{n.feeds.length ? ` · ${n.feeds.length} wait${n.feeds.length > 1 ? "" : "s"} on it` : ""}{n.linked ? " · from the backlog" : ""}</small></span>
                <span className="kano-cat" style={{ "--c": n.ext ? (n.roam ? "#2456c9" : "#b8460b") : n.crit ? "#0c7a6d" : "#6b7280" }}>{n.ext ? (n.roam || "No plan") : n.crit ? "Longest chain" : "Backlog"}</span>
              </button>
              <AnimatePresence initial={false}>{open === n.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  {!n.linked && <Field wide label="Item"><Text label="Item" value={n.title} onChange={(v) => up(n.id, { title: v })} /></Field>}
                  <Field label="Team" hint={n.ext ? "Who owns the outside work" : "Who does it"}><Text label="Team" value={n.team} onChange={(v) => up(n.id, { team: v })} /></Field>
                  {n.ext && <>
                    <Field label="Expected" hint="A date or a sprint"><Text label="Expected" value={n.when} onChange={(v) => up(n.id, { when: v })} /></Field>
                    <Field label="ROAM status"><Sel label="ROAM status" value={n.roam || ""} onChange={(v) => up(n.id, { roam: v })} opts={ROAM.map((r) => [r, r || "Not set"])} /></Field>
                  </>}
                  <div className="dp-pick">
                    <span className="label">Waits on</span>
                    <div>{a.nodes.filter((o) => o.id !== n.id).map((o) => { const on = n.needs.includes(o.id); return (
                      <label key={o.id} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => toggleDep(n.id, o.id)} />{o.title || "New item"}</label>); })}</div>
                  </div>
                  <button type="button" className="tk-remove" onClick={() => { setD((s) => ({ ...s, nodes: s.nodes.filter((x) => x.id !== n.id), edges: s.edges.filter((e) => e.from !== n.id && e.to !== n.id) })); setOpen(null); setSel(null); }}>Remove from the map</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

    </div>
  );
}

mount(App);
