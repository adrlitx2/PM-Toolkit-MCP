// Market sizing, bottom-up: customers × what one is worth a year per segment, narrowed to what you can
// serve (SAM) and what you can win (SOM), with segments ranked on your own weights. Feature ROI reads it.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Dots, Field, Slider, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, stats, table, meter, esc, C } from "./lib/report.js";
import { MKEY, validM, SAMPLE, CRIT, DEFAULT_W, MAX_WIN, analyze } from "./lib/market-model.js";
export { SAMPLE };

export const short = (v) => { const a = Math.abs(+v || 0); return a >= 1e9 ? "$" + fmt(a / 1e9, 1) + "B" : a >= 1e6 ? "$" + fmt(a / 1e6, a >= 1e8 ? 0 : 1) + "M" : a >= 1e3 ? "$" + fmt(a / 1e3, a >= 1e4 ? 0 : 1) + "k" : "$" + fmt(a); };
const LAYERS = [["tam", "TAM", "Everyone who could buy", "var(--surface-2)"], ["sam", "SAM", "The part you can serve", "var(--blue)"], ["som", "SOM", "What you can win", "var(--accent)"]];

function Rings({ m }) {
  const S = 280, cx = S / 2, base = S - 4, R = S / 2 - 4;
  const r = (v) => (m.tam ? Math.sqrt(v / m.tam) : 0) * R;
  return (
    <div className="mk-rings">
      <svg viewBox={`0 0 ${S} ${S}`} className="tk-plot" role="img" aria-label={`Market: ${short(m.tam)} total, ${short(m.sam)} you can serve, ${short(m.som)} you can win`}>
        {LAYERS.map(([k, , , c], n) => {
          const rr = Math.max(n === 2 ? 6 : 0, r(m[k]));
          return <motion.circle key={k} cx={cx} initial={false} animate={{ r: rr, cy: base - rr }} transition={spring} fill={c} fillOpacity={n === 1 ? 0.35 : 1} className={"mk-c " + k} />;
        })}
      </svg>
      <dl className="mk-keys">
        {LAYERS.map(([k, ab, t, c], n) => <div key={k}><dt><i className={"mk-sw " + k} style={{ background: c, opacity: n === 1 ? 0.55 : 1 }} />{ab}</dt><dd><b>{short(m[k])}</b><small>{t}</small></dd></div>)}
      </dl>
    </div>
  );
}

function markdown(s, m) {
  return [`# ${s.title}`, "", `TAM ${short(m.tam)} · SAM ${short(m.sam)} · SOM ${short(m.som)} a year, built bottom-up.`, "",
    "| # | Segment | Customers | Worth a year | Can serve | Can win | TAM | SAM | SOM | Score |", "|---|---|---|---|---|---|---|---|---|---|",
    ...m.items.map((i, n) => `| ${n + 1} | ${i.name} | ${fmt(i.customers)} | ${short(i.value)} | ${fmt(+i.serve)}% | ${fmt(+i.win)}% | ${short(i.tam)} | ${short(i.sam)} | ${short(i.som)} | ${fmt(i.score)} |`), "",
    `## Revenue toward SOM`, ...m.byYear.map((v, k) => `- Year ${k + 1}: ${short(v)}`), "",
    "## Sources", ...m.items.map((i) => `- ${i.name}: ${i.source || "not given"}`), "",
    "## Checks", ...m.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(m) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["segment", "customers", "value_per_year", "serve_pct", "win_pct", "tam", "sam", "som", "score", "growth", "access", "fit", "source"],
    ...m.items.map((i) => [q(i.name), i.customers, i.value, +i.serve, +i.win, Math.round(i.tam), Math.round(i.sam), Math.round(i.som), fmt(i.score, 1), i.growth, i.access, i.fit, q(i.source)])].map((r) => r.join(",")).join("\n");
}
function ringsSVG(m) {
  const W = 560, H = 280, cx = 140, base = H - 16, R = 120, r = (v) => (m.tam ? Math.sqrt(v / m.tam) : 0) * R;
  const col = [C.soft, C.b, C.a];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="TAM, SAM and SOM">
${["tam", "sam", "som"].map((k, n) => { const rr = Math.max(n === 2 ? 5 : 0, r(m[k])); return `<circle cx="${cx}" cy="${base - rr}" r="${rr}" fill="${col[n]}" fill-opacity="${n === 1 ? 0.35 : 1}"/>`; }).join("")}
${[["TAM", m.tam, "Everyone who could buy"], ["SAM", m.sam, "The part you can serve"], ["SOM", m.som, "What you can win"]].map(([a, v, t], n) => `<text x="300" y="${54 + n * 78}" class="q">${a}  <tspan font-weight="700">${short(v)}</tspan></text><text x="300" y="${74 + n * 78}" class="s">${t}</text>`).join("")}</svg>`;
}
export function report(s, m = analyze(s)) {
  const body = stats([["TAM", short(m.tam)], ["SAM", short(m.sam)], ["SOM", short(m.som), "good"], ["Start with", m.best?.name || "None"]]) +
    `<h2>Your market, a year</h2>` + ringsSVG(m) +
    `<h2>What you can win, by segment</h2>` + bars(m.items.map((i) => ({ label: i.name, sub: `${fmt(i.somN)} customers · ${short(i.value)} each a year`, value: i.som, shown: short(i.som), color: i === m.best ? C.a : C.b })), { label: "SOM by segment" }) +
    `<h2>Revenue toward SOM</h2>` + bars(m.byYear.map((v, k) => ({ label: `Year ${k + 1}`, value: v, shown: short(v), color: C.a2 })), { max: m.som || 1, label: "Revenue by year" }) +
    `<h2>Where to start</h2>` + table(["#", "Segment", "Score", "", ...CRIT.slice(1).map((c) => c.label)], m.items.map((i, n) => [String(n + 1), esc(i.name), fmt(i.score), meter(i.score), String(i.growth), String(i.access), String(i.fit)])) +
    `<h2>The numbers</h2>` + table(["Segment", "Customers", "Worth a year", "Serve", "Win", "Source"], m.items.map((i) => [esc(i.name), fmt(i.customers), short(i.value), `${fmt(+i.serve)}%`, `${fmt(+i.win)}%`, esc(i.source || "Not given")])) +
    `<h2>Checks</h2><ul>${m.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "Market sizing", body,
    summary: `Bottom-up, the market is ${short(m.tam)} a year. You can serve ${short(m.sam)} of it and could win about ${short(m.som)} within ${m.years} years. ${m.best ? `Start with ${m.best.name.toLowerCase()}.` : ""}` });
}

function App() {
  const [s, setS] = useSlice(MKEY, SAMPLE, validM);
  const m = useMemo(() => analyze(s), [s]);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const raw = (id) => s.items.find((x) => x.id === id) || {};
  const add = () => { const id = uid(); setS((x) => ({ ...x, items: [...x.items, { id, name: "New segment", customers: "", value: "", serve: "", win: "", growth: "", access: "", fit: "", source: "" }] })); setOpen(id); };
  const pass = m.checks.filter((c) => c[1]).length;
  const maxSom = Math.max(1, ...m.items.map((i) => i.som));

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add a segment</button>
          <ExportMenu flash={flash} name="market-sizing" report={() => report(s, m)} markdown={() => markdown(s, m)} csv={() => csv(m)}
            onReset={() => { if (confirm("Replace your segments with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Your market, a <span className="tip-wrap">year<Tip term="TAM, SAM and SOM">TAM is every customer who could buy, times what one is worth a year. SAM is the part you can serve today, given where you work and what you sell. SOM is the part you can realistically win.</Tip></span></span></h2>
          <Rings m={m} />
          <div className="au-head mk-head">
            <div><Count className="kpi-big" value={m.somN} /><small>customers to win SOM by year {m.years}</small></div>
            <div><b className="kpi-big mk-best">{m.best?.name || "None yet"}</b><small>the segment to start with</small></div>
          </div>
          <h3 className="tk-sub">Revenue toward <span className="tip-wrap">SOM<Tip term="ramp">You rarely win the whole SOM in year one. This assumes a slow start that builds to the full figure by the last year.</Tip></span></h3>
          <ol className="mk-years">
            {m.byYear.map((v, k) => <li key={k}><span>Year {k + 1}</span><i><motion.em initial={false} animate={{ width: `${m.som ? (v / m.som) * 100 : 0}%` }} transition={spring} /></i><b>{short(v)}</b></li>)}
          </ol>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Where to <span className="tip-wrap">start<Tip term="segment score">Each segment's size, growth, ease of reaching and fit, weighted by what matters to you, on a 0 to 100 scale. Size comes from the numbers. You rate the rest.</Tip></span></span></h2>
          <LayoutGroup>
            <ol className="au-rank mk-rank">
              {m.items.map((i, n) => (
                <motion.li key={i.id} layout transition={spring}>
                  <span className="tk-idx">{n + 1}</span>
                  <button type="button" className="au-name" onClick={() => setOpen(open === i.id ? null : i.id)}>
                    <b>{i.name}</b><small>{short(i.som)} to win · {fmt(i.somN)} customers</small>
                  </button>
                  <span className="tk-badge" aria-label={`Score ${fmt(i.score)} of 100`}><b>{fmt(i.score)}</b><i><motion.em animate={{ width: `${i.score}%` }} transition={spring} /></i></span>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
          <div className="pa-top"><div><b>{pass} of {m.checks.length} checks pass</b></div></div>
          <Checks list={m.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Segments<Tip term="bottom-up">Count real customers in each group and what one is worth a year, then multiply. It's slower than taking a percentage of an industry total, but every number can be checked.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {m.items.map((i) => (
              <motion.li key={i.id} className="kano-row lc-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
                  <span className="kano-name">{i.name}<small>{fmt(i.customers)} customers · {short(i.value)} each a year · serve {fmt(+i.serve)}% · win {fmt(+i.win)}%</small></span>
                  <span className="mk-bar" aria-hidden="true"><motion.i initial={false} animate={{ width: `${(i.som / maxSom) * 100}%` }} transition={spring} /></span>
                  <span className="kano-cat" style={{ "--c": +i.win > MAX_WIN ? "var(--orange)" : "var(--accent)" }}>{short(i.som)}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === i.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Segment" hint="A group of buyers with the same need and the same way to reach them"><Text label="Segment" value={raw(i.id).name} onChange={(x) => up(i.id, { name: x })} /></Field>
                        <Field label="Customers" hint="How many could buy, a year"><Num label="Customers" min={0} value={raw(i.id).customers} onChange={(x) => up(i.id, { customers: x })} /></Field>
                        <Field label="Worth a year ($)" hint="Average spend from one customer in a year"><Num label="Worth a year" min={0} value={raw(i.id).value} onChange={(x) => up(i.id, { value: x })} /></Field>
                        <Field label="Share you can serve (%)" hint="Where you work and what you offer today"><Num label="Share you can serve" min={0} max={100} value={raw(i.id).serve} onChange={(x) => up(i.id, { serve: x })} /></Field>
                        <Field label="Share you can win (%)" hint={`Of what you can serve, in ${m.years} years. Over ${MAX_WIN}% is rare`}><Num label="Share you can win" min={0} max={100} step={0.5} value={raw(i.id).win} onChange={(x) => up(i.id, { win: x })} /></Field>
                        {CRIT.slice(1).map((c) => <div className="tk-field" key={c.k}><span>{c.label}</span><Dots label={c.label} value={i[c.k]} onChange={(x) => up(i.id, { [c.k]: x })} /><small>{c.hint}</small></div>)}
                        <Field wide label="Where the customer count comes from" hint="A census table, a trade group, a license list, your own data"><Text label="Source" placeholder="Name the source so anyone can check it" value={raw(i.id).source} onChange={(x) => up(i.id, { source: x })} /></Field>
                        <div className="tk-calc"><span>TAM <b>{short(i.tam)}</b></span><span>SAM <b>{short(i.sam)}</b></span><span>SOM <b>{short(i.som)}</b></span></div>
                        <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) })); setOpen(null); }}>Remove this segment</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Your assumptions</span></h2>
        <div className="au-weights">
          <Slider label="Years to win your share" value={+s.years} min={1} max={5} step={1} suffix=" yrs" onChange={(v) => setS((x) => ({ ...x, years: v }))} hint="The horizon for SOM and the revenue ramp" />
          <div className="tk-field"><span>Top-down market size ($ a <span className="tip-wrap">year)<Tip term="top-down">A market size from an industry report or public data. It's a rough check on your bottom-up total, not a replacement for it.</Tip></span></span><Num label="Top-down market size" min={0} value={s.topDown} onChange={(v) => setS((x) => ({ ...x, topDown: v }))} /><small>{m.td ? `${short(m.td)} a year. Bottom-up is ${m.ratio.toFixed(1)}× this figure` : "Optional, for the cross-check"}</small></div>
        </div>
        <h3 className="tk-sub">What matters when you pick a segment</h3>
        <div className="au-weights">
          {CRIT.map((c) => <Slider key={c.k} label={c.label} value={s.weights[c.k]} hint={c.hint} onChange={(v) => setS((x) => ({ ...x, weights: { ...x.weights, [c.k]: v } }))} />)}
        </div>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => setS((x) => ({ ...x, weights: { ...DEFAULT_W } }))}>Reset the weights</button></div>
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>For each segment, TAM is customers × what one is worth a year. SAM keeps the share you can serve today, and SOM keeps the share of that you can win over your horizon. The totals add the segments up.</p>
        <p>The revenue ramp starts slow and reaches the full SOM in the last year. The segment score turns size (each segment's SOM against the largest) and your 1 to 5 ratings into 0 to 100, averaged by your weights.</p>
        <p>Feature ROI reads these segments. Tie a feature to a segment there and it flags any feature that claims to reach more customers than the segment has, and checks that the plan's yearly value fits inside what you can win.</p>
      </details>
    </div>
  );
}

mount(App);
