// Kano analyzer: survey answers per feature become a Kano category plus Better and Worse
// coefficients. The result can feed the prioritization studio's "Customer value" score.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Sel, Text, Field, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { PKEY, SAMPLE as PSAMPLE, validP } from "./lib/initiatives.js";

import { KANO, validKano, CATS, ANS, classify, SAMPLE, analyze } from "./lib/kano-model.js";
export { KANO, CATS, classify, SAMPLE, analyze };
const NAME = Object.fromEntries(CATS.map(([k, n]) => [k, n]));
const COLOR = Object.fromEntries(CATS.map(([k, , c]) => [k, c]));

function Plot({ rows }) {
  const W = 520, H = 340, P = 40;
  const x = (v) => P + v * (W - 2 * P), y = (v) => H - P - v * (H - 2 * P);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot kano-plot" role="img" aria-label="Better against Worse for each feature">
      <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} className="frame" />
      <line x1={x(0.5)} x2={x(0.5)} y1={P} y2={H - P} className="ax" /><line x1={P} x2={W - P} y1={y(0.5)} y2={y(0.5)} className="ax" />
      <text x={P + 8} y={P + 16} className="ql">Attractive</text>
      <text x={W - P - 8} y={P + 16} className="ql" textAnchor="end">Performance</text>
      <text x={P + 8} y={H - P - 8} className="ql">Indifferent</text>
      <text x={W - P - 8} y={H - P - 8} className="ql" textAnchor="end">Must-be</text>
      <text x={W / 2} y={H - 10} className="al" textAnchor="middle">Worse: how much its absence hurts →</text>
      <text x={13} y={H / 2} className="al" textAnchor="middle" transform={`rotate(-90 13 ${H / 2})`}>Better: how much it delights →</text>
      {rows.map((r, i) => (
        <motion.g key={r.id} initial={false} animate={{ x: x(r.worse), y: y(r.better) }} transition={spring}>
          <circle r={11} fill={COLOR[r.cat] || C.mute} fillOpacity=".9" />
          <text className="pn" textAnchor="middle" dy="4">{i + 1}</text>
        </motion.g>
      ))}
    </svg>
  );
}

function Stack({ r }) {
  return (
    <span className="kano-stack" title={CATS.map(([k, n]) => `${n}: ${r.c[k] || 0}`).join(", ")}>
      {CATS.map(([k]) => (+r.c[k] > 0) && <motion.i key={k} layout style={{ background: COLOR[k] }} animate={{ flexGrow: +r.c[k] }} transition={spring} />)}
    </span>
  );
}

function Logger({ add }) {
  const [fn, setFn] = useState(0), [dys, setDys] = useState(4);
  const cat = classify(fn, dys);
  return (
    <div className="kano-log wide">
      <b>Log one answer</b>
      <Field label="If it's there, how do you feel?"><Sel label="Functional answer" numeric value={fn} onChange={setFn} opts={ANS.map((a, i) => [i, a])} /></Field>
      <Field label="If it isn't, how do you feel?"><Sel label="Dysfunctional answer" numeric value={dys} onChange={setDys} opts={ANS.map((a, i) => [i, a])} /></Field>
      <button type="button" className="btn" onClick={() => add(cat)}>Add as <span className="kano-cat" style={{ "--c": COLOR[cat] }}>{NAME[cat]}</span></button>
    </div>
  );
}

function markdown(k, rows) {
  return [`# ${k.title}`, "", "| # | Feature | Category | Better | Worse | Answers |", "|---|---|---|---|---|---|",
    ...rows.map((r, i) => `| ${i + 1} | ${r.name} | ${NAME[r.cat] || "No answers"} | ${fmt(r.better, 2)} | -${fmt(r.worse, 2)} | ${r.n} |`),
    "", "Better = (Attractive + Performance) / (A + O + M + I). Worse = -(Performance + Must-be) / (A + O + M + I)."].join("\n");
}
function csv(rows) {
  return [["feature", ...CATS.map(([, n]) => n.toLowerCase()), "category", "better", "worse"],
    ...rows.map((r) => [`"${r.name.replace(/"/g, '""')}"`, ...CATS.map(([k]) => r.c[k] || 0), NAME[r.cat] || "", fmt(r.better, 3), fmt(-r.worse, 3)])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows) {
  const W = 560, H = 340, P = 40, x = (v) => P + v * (W - 2 * P), y = (v) => H - P - v * (H - 2 * P);
  const plot = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Better against Worse">
<rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" fill="none" stroke="${C.line}"/>
<line x1="${x(.5)}" x2="${x(.5)}" y1="${P}" y2="${H - P}" stroke="${C.line}"/><line x1="${P}" x2="${W - P}" y1="${y(.5)}" y2="${y(.5)}" stroke="${C.line}"/>
<text x="${P + 8}" y="${P + 16}" class="q">Attractive</text><text x="${W - P - 8}" y="${P + 16}" class="q" text-anchor="end">Performance</text>
<text x="${P + 8}" y="${H - P - 8}" class="q">Indifferent</text><text x="${W - P - 8}" y="${H - P - 8}" class="q" text-anchor="end">Must-be</text>
<text x="${W / 2}" y="${H - 10}" class="s" text-anchor="middle">Worse: how much its absence hurts →</text>
<text x="14" y="${H / 2}" class="s" text-anchor="middle" transform="rotate(-90 14 ${H / 2})">Better: how much it delights →</text>
${rows.map((r, i) => `<circle cx="${x(r.worse)}" cy="${y(r.better)}" r="11" fill="${COLOR[r.cat] || C.mute}"/><text x="${x(r.worse)}" y="${y(r.better) + 4}" text-anchor="middle" class="dot">${i + 1}</text>`).join("")}</svg>`;
  const count = (cat) => rows.filter((r) => r.cat === cat).length;
  const must = rows.filter((r) => r.cat === "M").map((r) => r.name);
  const body = stats([["Must-be", String(count("M")), "bad"], ["Performance", String(count("O")), "good"], ["Attractive", String(count("A"))], ["Indifferent", String(count("I"))]]) +
    `<h2>Where each feature lands</h2>${plot}<p><small>Numbers match the table below. Top right is worth investing in, bottom right is the cost of entry, top left is the surprise that sets you apart.</small></p>` +
    `<h2>How people answered</h2>` + bars(rows.map((r, i) => ({ label: `${i + 1}. ${r.name}`, sub: NAME[r.cat] || "No answers", value: r.n, parts: CATS.map(([k]) => ({ v: +r.c[k] || 0, c: COLOR[k] })) })), { label: "Answers by category" }) +
    legend(CATS.map(([, n, c]) => [c, n])) +
    `<h2>The numbers</h2>` + table(["#", "Feature", "Category", "Better", "Worse", "Suggested value"], rows.map((r, i) => [String(i + 1), esc(r.name), `<span class="tag" style="color:${COLOR[r.cat] || C.mute}">${NAME[r.cat] || "–"}</span>`, fmt(r.better, 2), `-${fmt(r.worse, 2)}`, `${r.valueScore} of 5`]));
  return reportHTML({ title: k.title, kicker: "Kano analysis", body,
    summary: (must.length ? `${must.length} feature${must.length > 1 ? "s are" : " is"} expected by customers: ${must.join(", ")}. Missing ${must.length > 1 ? "them" : "it"} will cost more than building ${must.length > 1 ? "them" : "it"}.` : "No feature is a must-have yet. Look at the top-right corner first.") + (rows.some((r) => r.cat === "A") ? ` ${new Intl.ListFormat("en").format(rows.filter((r) => r.cat === "A").map((r) => r.name))} would delight people without being expected.` : "") });
}

function App() {
  const [k, setK] = useSlice(KANO, SAMPLE, validKano);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => k.items.map(analyze), [k]);
  const up = (id, fn) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? fn(it) : it)) }));
  const pull = () => {
    const have = new Set(k.items.map((i) => i.srcId).filter(Boolean));
    const add = studio.items.filter((i) => !have.has(i.id)).map((i) => ({ id: uid(), srcId: i.id, name: i.name, c: {} }));
    setK((s) => ({ ...s, items: [...s.items, ...add] }));
    flash(add.length ? `Added ${add.length} from the studio` : "Everything in the studio is already here");
  };
  const send = () => {
    let n = 0;
    updateOther(PKEY, PSAMPLE, (p) => {
      p.items = p.items.map((it) => { const r = rows.find((x) => x.srcId === it.id && x.n); if (!r) return it; n++; return { ...it, value: r.valueScore, moscow: r.cat === "M" ? "Must" : it.moscow }; });
      return p;
    }, validP);
    flash(n ? `Updated customer value on ${n} studio item${n > 1 ? "s" : ""}` : "No linked features with answers yet");
  };
  const linked = rows.filter((r) => r.srcId && studio.items.some((i) => i.id === r.srcId)).length;

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Survey title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull features from the studio</button>
          <button type="button" className="btn" onClick={() => { const id = uid(); setK((s) => ({ ...s, items: [...s.items, { id, name: "New feature", c: {} }] })); setOpen(id); }}>Add feature</button>
          <ExportMenu flash={flash} name="kano" report={() => report(k, rows)} markdown={() => markdown(k, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your features with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="kano-top">
        <div className="panel kano-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where each feature <span className="tip-wrap">lands<Tip term="Kano">A survey method. It asks how people feel with and without a feature, then sorts it into must-be, performance, attractive or indifferent.</Tip></span></span></h2>
          <Plot rows={rows} />
          <p className="kano-keys">{CATS.slice(0, 4).map(([k, n, c, d]) => <span key={k} title={d}><i style={{ background: c }} />{n}</span>)}</p>
        </div>
        <div className="panel kano-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Feed the studio</span></h2>
          <p className="tk-help">Each feature's strongest pull, Better or Worse, becomes its Customer value score (1 to 5) in the prioritization studio. Must-be features are marked Must.</p>
          <ul className="kano-sum">
            {CATS.slice(0, 4).map(([c, n, col, d]) => <li key={c}><span className="kano-cat" style={{ "--c": col }}>{n}</span><b>{rows.filter((r) => r.cat === c).length}</b><small>{d}</small></li>)}
          </ul>
          <button type="button" className="btn primary" disabled={!linked} onClick={send}>Send to the studio</button>
          <p className="tk-help">{linked ? `${linked} feature${linked > 1 ? "s are" : " is"} linked to studio items.` : "Pull features from the studio to link them."} <a href="/toolkit/prioritize">Open the studio →</a></p>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Answers per feature</span></h2>
      <p className="tk-help">Enter how many people gave each answer, or log answers one at a time. Open a feature to edit it.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, i) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{i + 1}</span>
                <span className="kano-name">{r.name}<small>{r.n} answer{r.n === 1 ? "" : "s"}{r.srcId ? " · from the studio" : ""}</small></span>
                <Stack r={r} />
                <span className="kano-bw kb-better"><small>Better</small><b>{fmt(r.better, 2)}</b></span>
                <span className="kano-bw kb-worse"><small>Worse</small><b>-{fmt(r.worse, 2)}</b></span>
                <span className="kano-cat" style={{ "--c": COLOR[r.cat] || C.mute }}>{NAME[r.cat] || "No answers"}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Feature"><Text label="Feature" value={r.name} onChange={(v) => up(r.id, (it) => ({ ...it, name: v }))} /></Field>
                  <div className="kano-counts wide">
                    {CATS.map(([c, n, col]) => <Field key={c} label={n}><Num label={n} min={0} value={k.items.find((x) => x.id === r.id).c[c] ?? ""} onChange={(v) => up(r.id, (it) => ({ ...it, c: { ...it.c, [c]: v === "" ? "" : Math.max(0, v) } }))} /><i className="kano-sw" style={{ background: col }} /></Field>)}
                  </div>
                  <Logger add={(cat) => { up(r.id, (it) => ({ ...it, c: { ...it.c, [cat]: (+it.c[cat] || 0) + 1 } })); flash(`Added one ${NAME[cat]} answer`); }} />
                  <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this feature</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the Kano model works here</summary>
        <p>Each person answers two questions per feature: how they'd feel if it were there, and how they'd feel if it weren't. The pair of answers maps to a category using the standard Kano table. A feature's category is its most common answer.</p>
        <p>Better is the share of people who'd be pleased by it: (Attractive + Performance) divided by all useful answers. Worse is the share who'd be upset without it: (Performance + Must-be) over the same total. Reverse and Questionable answers are left out of both.</p>
        <p>Sending to the studio sets Customer value to 1 + 4 × the larger of Better and Worse, rounded. That way a must-have and a delighter can both score high, for different reasons.</p>
      </details>
    </div>
  );
}

mount(App);
