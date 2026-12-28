// SWOT with weights: rate each item, see which strategy the balance points to, and write the TOWS
// moves. Pulls strengths and gaps from the competitor matrix and needs from opportunity scoring;
// sends threats to the risk matrix.
import React, { useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther, readSlice, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Text, Field, Dots, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, stats, table, esc, C } from "./lib/report.js";
import { SKEY, validS, SAMPLE, QUADS, MOVES, PLAN_WORD, analyze } from "./lib/swot-model.js";
import { CKEY, validC, SAMPLE as CSAMPLE, gaps } from "./lib/competitor-model.js";
import { RKEY, validRisk, SAMPLE as RSAMPLE } from "./lib/risk-model.js";
export { SAMPLE, analyze };

const ONE = { s: "strength", w: "weakness", o: "opportunity", t: "threat" };
const W_WORDS = ["", "Minor", "Some", "Notable", "Big", "Critical"];
const L_WORDS = ["", "Rare", "Unlikely", "Possible", "Likely", "Almost certain"];
const PLAN_HINT = {
  so: "You're stronger than you are weak, and the outside is mostly opening up. Push on your strengths.",
  wo: "The outside is opening up, but weaknesses would stop you taking it. Fix the biggest one first.",
  st: "You're strong, but the threats outweigh the openings. Use your strengths to hold your ground.",
  wt: "Weaknesses and threats both lead. Cut exposure before you chase anything new.",
};

function Position({ a }) {
  const S = 300, P = 28, m = (S - 2 * P) / 2, x = P + m + (a.inside / 100) * (m - 14), y = P + m - (a.outside / 100) * (m - 14);
  const q = [["wo", P, P], ["so", P + m, P], ["wt", P, P + m], ["st", P + m, P + m]];
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="tk-plot sw-pos" role="img" aria-label={`Position: ${PLAN_WORD[a.plan]}`}>
      {q.map(([id, qx, qy]) => (
        <g key={id}>
          <rect x={qx + 2} y={qy + 2} width={m - 4} height={m - 4} rx="6" className={"sw-q" + (a.plan === id ? " on" : "")} />
          <text x={qx + m / 2} y={qy + (qy === P ? 22 : m - 12)} textAnchor="middle" className="ql">{PLAN_WORD[id]}</text>
        </g>
      ))}
      <text x={S - 4} y={P + m - 6} textAnchor="end" className="al">Strong →</text>
      <text x={P + m + 6} y={P - 10} className="al">Opening up ↑</text>
      <motion.circle r="11" className="sw-dot" initial={false} animate={{ cx: x, cy: y }} transition={spring} />
    </svg>
  );
}

function markdown(k, a) {
  const out = [`# ${k.title}`, "", `Strategy the weights point to: ${PLAN_WORD[a.plan]}`, ""];
  QUADS.forEach(([q, name]) => { out.push(`## ${name}`, ...k[q].map((x) => `- ${x.name} (matters ${x.w}/5${q === "t" ? `, likely ${x.l || 3}/5` : ""})`), ""); });
  out.push("## Moves", ...MOVES.map(([id, label]) => `- **${label}:** ${k.moves?.[id] || "Not written yet"}`));
  return out.join("\n");
}
function csv(k) {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  return [["list", "item", "matters", "likely"], ...QUADS.flatMap(([id, name]) => k[id].map((x) => [name, q(x.name), x.w, id === "t" ? x.l || 3 : ""]))].map((r) => r.join(",")).join("\n");
}
export function report(k, a = analyze(k)) {
  const COL = { s: C.a, w: C.o, o: C.b, t: C.o };
  const list = (id) => `<ul>${[...k[id]].sort((x, y) => y.w - x.w).map((x) => `<li>${esc(x.name)} <small>${x.w}/5${id === "t" ? `, likely ${x.l || 3}/5` : ""}</small></li>`).join("")}</ul>`;
  const grid = `<table class="swot"><tr>${QUADS.slice(0, 2).map(([id, n]) => `<td style="border-top:3px solid ${COL[id]}"><b>${n}</b>${list(id)}</td>`).join("")}</tr><tr>${QUADS.slice(2).map(([id, n]) => `<td style="border-top:3px solid ${COL[id]}"><b>${n}</b>${list(id)}</td>`).join("")}</tr></table>`;
  const body = stats([["Strategy", PLAN_WORD[a.plan], a.plan === "so" ? "good" : a.plan === "wt" ? "warn" : ""], ["Inside balance", `${a.inside >= 0 ? "+" : ""}${fmt(a.inside)}`, a.inside >= 0 ? "good" : "warn"], ["Outside balance", `${a.outside >= 0 ? "+" : ""}${fmt(a.outside)}`, a.outside >= 0 ? "good" : "warn"], ["Items", String(QUADS.reduce((n, [q]) => n + k[q].length, 0))]]) +
    `<h2>Weight on each side</h2>` + bars(QUADS.map(([id, n]) => ({ label: n, value: id === "t" ? a.T : a[id.toUpperCase()], parts: [{ v: id === "t" ? a.T : a[id.toUpperCase()], c: COL[id] }] })), { label: "Total weight per list" }) +
    `<p><small>Each item counts by how much it matters, 1 to 5. Threats also count by how likely they are.</small></p>` +
    `<h2>The four lists</h2>${grid}` +
    `<h2>Moves</h2>` + table(["Move", "What we'll do"], MOVES.map(([id, label]) => [`${id === a.plan ? "<b>" : ""}${esc(label)}${id === a.plan ? "</b>" : ""}`, esc(k.moves?.[id] || "Not written yet")]));
  const topT = [...k.t].sort((x, y) => y.w * (y.l || 3) - x.w * (x.l || 3))[0];
  return reportHTML({ title: k.title, kicker: "SWOT", body,
    summary: (`The weights point to "${PLAN_WORD[a.plan]}". ${PLAN_HINT[a.plan]}` + (k.moves?.[a.plan] ? ` The move: ${k.moves[a.plan]}` : "")) + (topT ? ` The threat to watch: ${topT.name}.` : "") });
}

function App() {
  const [k, setK] = useSlice(SKEY, SAMPLE, validS);
  const cm = useOther(CKEY, CSAMPLE, validC);
  const [flash, toast] = useToast();
  const a = useMemo(() => analyze(k), [k]);
  const up = (q, id, patch) => setK((s) => ({ ...s, [q]: s[q].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const add = (q) => setK((s) => ({ ...s, [q]: [...s[q], { id: uid(), name: "", w: "", ...(q === "t" ? { l: "" } : {}) }] }));
  const del = (q, id) => setK((s) => ({ ...s, [q]: s[q].filter((x) => x.id !== id) }));

  const pullCm = () => {
    const gs = gaps(cm), have = new Set([...k.s, ...k.w].map((x) => x.cmId).filter(Boolean));
    const w = (g) => Math.max(1, Math.min(5, Math.round(g.share * 20)));
    const s = gs.filter((g) => g.kind === "Strength" && !have.has(g.id)).map((g) => ({ id: uid(), cmId: g.id, name: `Ahead of rivals on ${g.name.toLowerCase()}`, w: w(g) }));
    const ws = gs.filter((g) => g.kind === "Gap" && !have.has(g.id)).map((g) => ({ id: uid(), cmId: g.id, name: `Behind ${g.best} on ${g.name.toLowerCase()}`, w: w(g) }));
    setK((x) => ({ ...x, s: [...x.s, ...s], w: [...x.w, ...ws] }));
    flash(s.length + ws.length ? `Added ${s.length} strength${s.length === 1 ? "" : "s"} and ${ws.length} weakness${ws.length === 1 ? "" : "es"}` : "Everything from the matrix is already here");
  };
  const pullOpp = () => {
    const o = readSlice("opportunity");
    if (!Array.isArray(o?.items)) { flash("Open opportunity scoring first"); return; }
    const have = new Set(k.o.map((x) => x.oppId).filter(Boolean));
    const add = o.items.map((it) => { const imp = (+it.imp || 0) / 10, sat = (+it.sat || 0) / 10; return { it, score: imp + Math.max(imp - sat, 0) }; })
      .filter(({ it, score }) => score >= 10 && !have.has(it.id))
      .map(({ it, score }) => ({ id: uid(), oppId: it.id, name: `Customers want: ${it.name}`, w: Math.max(1, Math.min(5, Math.round(score / 4))) }));
    setK((x) => ({ ...x, o: [...x.o, ...add] }));
    flash(add.length ? `Added ${add.length} opportunit${add.length > 1 ? "ies" : "y"} from opportunity scoring` : "No new needs scoring 10 or more");
  };
  const sendT = () => {
    let added = 0, changed = 0;
    updateOther(RKEY, RSAMPLE, (r) => {
      const items = [...r.items];
      k.t.filter((t) => t.name.trim()).forEach((t) => {
        const at = items.findIndex((x) => x.swotId === t.id), patch = { name: t.name, l: t.l === "" ? "" : +t.l || 3, i: t.w === "" ? "" : +t.w || 3 };
        if (at >= 0) { items[at] = { ...items[at], ...patch }; changed++; }
        else { items.push({ id: uid(), swotId: t.id, init: "", response: "Reduce", plan: "", owner: "", ...patch, l2: patch.l, i2: patch.i }); added++; }
      });
      return { ...r, items };
    }, validRisk);
    flash(added + changed ? `Sent ${added + changed} threat${added + changed > 1 ? "s" : ""} to the risk matrix` : "Write a threat first");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="SWOT title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <ExportMenu flash={flash} name="swot" report={() => report(k, a)} markdown={() => markdown(k, a)} csv={() => csv(k)}
            onReset={() => { if (confirm("Replace your SWOT with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart sw-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where the weights <span className="tip-wrap">point<Tip term="position">Across: strengths against weaknesses. Up: opportunities against threats. Each item counts by how much it matters; threats also count by how likely they are.</Tip></span></span></h2>
          <div className="sw-chart-body">
            <Position a={a} />
            <div className="sw-read">
              <span className="label">Strategy</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.b key={a.plan} className="sw-plan" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>{PLAN_WORD[a.plan]}</motion.b>
              </AnimatePresence>
              <p>{PLAN_HINT[a.plan]}</p>
              {a.unrated.length > 0 && <p className="tk-help">{a.unrated.length === 1 ? "1 item isn't" : `${a.unrated.length} items aren't`} rated yet, so {a.unrated.length === 1 ? "it doesn't" : "they don't"} count toward this.</p>}
              <dl className="sw-bal">
                <div><dt>Inside</dt><dd>{a.inside >= 0 ? "+" : ""}{fmt(a.inside)}</dd></div>
                <div><dt>Outside</dt><dd>{a.outside >= 0 ? "+" : ""}{fmt(a.outside)}</dd></div>
              </dl>
            </div>
          </div>
        </div>
        <div className="panel sc-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Connect your other <span className="tip-wrap">tools<Tip term="connected">Pulling adds items without touching the ones you wrote. Running it again only adds what's new.</Tip></span></span></h2>
          <div className="sw-links">
            <button type="button" className="btn" onClick={pullCm}>Pull from the competitor matrix</button>
            <p className="tk-help">Where you lead becomes a strength, and where you trail becomes a weakness.</p>
            <button type="button" className="btn" onClick={pullOpp}>Pull from opportunity scoring</button>
            <p className="tk-help">Needs that score 10 or more become opportunities.</p>
            <button type="button" className="btn primary" disabled={!k.t.length} onClick={sendT}>Send threats to the risk matrix</button>
            <p className="tk-help">Each threat becomes a risk you can plan for. <a href="/toolkit/risk">Open the risk matrix&nbsp;→</a></p>
          </div>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">The four <span className="tip-wrap">lists<Tip term="matters">How much the item would change your results, from 1 (minor) to 5 (critical). For threats, also rate how likely it is.</Tip></span></span></h2>
      <div className="sw-grid">
        {QUADS.map(([q, name, line]) => (
          <section key={q} className={"panel sw-box sw-" + q} aria-label={name}>
            <header><b>{name}</b><small>{line}</small></header>
            <ul>
              <AnimatePresence initial={false}>
                {k[q].map((x) => (
                  <motion.li key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}>
                    <div className="sw-item">
                      <Text area rows={1} label={name + " item"} placeholder="Write one clear point" value={x.name} onChange={(v) => up(q, x.id, { name: v })} />
                      <button type="button" className="sw-x" aria-label={"Remove " + (x.name || "item")} onClick={() => del(q, x.id)}>×</button>
                    </div>
                    <div className="sw-rate">
                      <span className="sw-r"><small>Matters</small><Dots label={"How much " + (x.name || "this") + " matters"} value={x.w === "" ? 0 : +x.w || 3} onChange={(v) => up(q, x.id, { w: v })} /><em>{x.w === "" ? "Not rated" : W_WORDS[+x.w || 3]}</em></span>
                      {q === "t" && <span className="sw-r"><small>Likely</small><Dots label={"How likely " + (x.name || "this") + " is"} value={x.l === "" ? 0 : +x.l || 3} onChange={(v) => up(q, x.id, { l: v })} /><em>{x.l === "" ? "Not rated" : L_WORDS[+x.l || 3]}</em></span>}
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <button type="button" className="sw-add" onClick={() => add(q)}>+ Add {ONE[q]}</button>
          </section>
        ))}
      </div>

      <h2 className="tk-h sw-moves-h"><span className="tk-step">4</span><span className="tk-ht">Your <span className="tip-wrap">moves<Tip term="TOWS">Pair the lists to turn them into actions. The highlighted pair is the one your weights point to, so start there.</Tip></span></span></h2>
      <div className="sw-moves">
        {MOVES.map(([id, label, x, y]) => {
          const tx = a.top(x), ty = a.top(y);
          return (
            <Field key={id} label={<>{label}{id === a.plan && <span className="kano-cat" style={{ "--c": "#2456c9" }}>Start here</span>}</>}
              hint={tx && ty ? `Pairs your top ${x === "s" ? "strength" : "weakness"} with your top ${y === "o" ? "opportunity" : "threat"}: "${tx.name}" and "${ty.name}".` : "Add items to both lists to get a pairing."}>
              <Text area rows={2} label={label} placeholder="One concrete move" value={k.moves?.[id] || ""} onChange={(v) => setK((s) => ({ ...s, moves: { ...s.moves, [id]: v } }))} />
            </Field>
          );
        })}
      </div>

      <details className="tk-how">
        <summary>How the SWOT works</summary>
        <p>Strengths and weaknesses are about your own company. Opportunities and threats come from outside it. Rate each item from 1 to 5 for how much it would change your results, and rate threats for how likely they are too.</p>
        <p>The position chart compares the weight of strengths against weaknesses, and opportunities against threats. Where the dot lands suggests a strategy. Write a move for each pair, starting with the highlighted one.</p>
      </details>
    </div>
  );
}

mount(App);
