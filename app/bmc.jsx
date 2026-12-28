// Business Model Canvas: the nine blocks on one page, each entry rated for importance and evidence,
// with the riskiest assumptions ranked, the monthly margin worked out and segments pulled from personas.
import React, { useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { PKEY as PERKEY, validP as validPer, SAMPLE as PERSAMPLE } from "./lib/persona-model.js";
import { BMKEY, validBM, SAMPLE, BLOCKS, EV, MONEY, analyze, risk } from "./lib/bmc-model.js";
export { SAMPLE };

const EVC = { 1: "#b8460b", 2: "#2456c9", 3: "#0c7a6d" };
const EVN = Object.fromEntries(EV);
const money = (v) => (v < 0 ? "−$" : "$") + fmt(Math.abs(v));

function Canvas({ m, sel, onPick }) {
  return (
    <div className="bm-grid">
      {BLOCKS.map(([k, name, line]) => (
        <button key={k} type="button" className={"bm-cell bm-" + k + (sel === k ? " sel" : "")} onClick={() => onPick(k)} aria-pressed={sel === k}>
          <span className="bm-h">{name}</span>
          <ul>{(m.blocks[k] || []).filter((x) => String(x.text || "").trim()).map((x) => (
            <li key={x.id}><i style={{ background: EVC[x.ev] }} title={EVN[x.ev]} />{x.text}{MONEY.has(k) && x.amt ? <b>{money(x.amt)}</b> : null}</li>))}</ul>
          {!(m.blocks[k] || []).length && <small>{line}</small>}
        </button>
      ))}
    </div>
  );
}

function markdown(m, a) {
  return [`# ${m.title}`, "", ...BLOCKS.flatMap(([k, name]) => [`## ${name}`, ...(m.blocks[k] || []).map((x) => `- ${x.text}${MONEY.has(k) ? ` (${money(x.amt || 0)} a month)` : ""} · ${EVN[x.ev]} · importance ${x.imp} of 5`), ""]),
    `Monthly revenue ${money(a.rev)}, costs ${money(a.cost)}.`, "", "## Riskiest assumptions", ...a.risky.slice(0, 5).map((x, i) => `${i + 1}. ${x.text} (${x.blockName})`), "",
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(m) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["block", "entry", "evidence", "importance", "monthly_amount", "risk"], ...BLOCKS.flatMap(([k, name]) => (m.blocks[k] || []).map((x) => [q(name), q(x.text), EVN[x.ev], x.imp, MONEY.has(k) ? x.amt || 0 : "", risk(x)]))].map((r) => r.join(",")).join("\n");
}
export function report(m, a = analyze(m)) {
  const area = { partners: "1/1/3/3", activities: "1/3/2/5", resources: "2/3/3/5", vp: "1/5/3/7", relationships: "1/7/2/9", channels: "2/7/3/9", segments: "1/9/3/11", costs: "3/1/4/6", revenue: "3/6/4/11" };
  const grid = `<style>@media (max-width:620px){.bmg{grid-template-columns:1fr!important}.bmg>div{grid-area:auto!important}}</style><div class="bmg" style="display:grid;grid-template-columns:repeat(10,1fr);gap:0;border:1px solid ${C.line};border-radius:8px;overflow:hidden;font-size:11.5px;margin:12px 0">` +
    BLOCKS.map(([k, name]) => `<div style="grid-area:${area[k]};padding:8px 9px;border:1px solid ${C.line};min-height:70px"><b style="font:600 11px 'Space Grotesk';color:${C.mute}">${esc(name)}</b>${(m.blocks[k] || []).map((x) => `<div style="margin-top:4px"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${EVC[x.ev] || C.line};margin-right:5px"></span>${esc(x.text)}${MONEY.has(k) && x.amt ? ` <b>${money(x.amt)}</b>` : ""}</div>`).join("")}</div>`).join("") + `</div>`;
  const body = stats([["Monthly revenue", money(a.rev)], ["Monthly costs", money(a.cost)], ["Margin", a.margin == null ? "–" : `${Math.round(a.margin * 100)}%`, a.margin >= 0 ? "good" : "warn"], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`]]) +
    `<h2>The canvas</h2>${grid}` + legend([[EVC[3], "Proven"], [EVC[2], "Some evidence"], [EVC[1], "A guess"]]) +
    `<h2>Riskiest assumptions</h2><p><small>Importance times how little evidence backs it. Test these first.</small></p>` + table(["#", "Assumption", "Block", "Evidence", "Importance"], a.risky.slice(0, 6).map((x, i) => [String(i + 1), esc(x.text), esc(x.blockName), `<span style="color:${EVC[x.ev]}">${EVN[x.ev]}</span>`, `${x.imp} of 5`])) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: m.title, kicker: "Business Model Canvas", body,
    summary: `${a.margin == null ? "No revenue is set yet." : `Revenue of ${money(a.rev)} a month against ${money(a.cost)} in costs.`} ${a.risky[0] ? `The riskiest assumption is “${a.risky[0].text}”.` : "Nothing rests on a guess."}` });
}

function App() {
  const [m, setM] = useSlice(BMKEY, SAMPLE, validBM);
  const personas = useOther(PERKEY, PERSAMPLE, validPer);
  const a = useMemo(() => analyze(m), [m]);
  const [sel, setSel] = useState("segments");
  const [flash, toast] = useToast();
  const edRef = useRef(null);
  const list = m.blocks[sel] || [];
  const setList = (k, fn) => setM((s) => ({ ...s, blocks: { ...s.blocks, [k]: fn(s.blocks[k] || []) } }));
  const up = (id, patch) => setList(sel, (l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const pick = (k) => { setSel(k); if (matchMedia("(max-width: 900px)").matches) setTimeout(() => edRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  const pull = () => {
    const have = new Set((m.blocks.segments || []).map((x) => x.personaId).filter(Boolean));
    const add = personas.items.filter((p) => !have.has(p.id)).map((p) => ({ id: uid(), text: p.role || p.name, ev: p.ev === "" ? "" : +p.ev >= 4 ? 3 : +p.ev >= 3 ? 2 : 1, imp: p.value === "" ? "" : Math.max(1, Math.min(5, +p.value || 3)), personaId: p.id }));
    setList("segments", (l) => [...l, ...add]); setSel("segments");
    flash(add.length ? `Added ${add.length} segment${add.length > 1 ? "s" : ""} from your personas` : "Every persona is already a segment");
  };
  const pass = a.checks.filter((c) => c[1]).length;
  const meta = BLOCKS.find((b) => b[0] === sel);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull in personas</button>
          <ExportMenu flash={flash} name="business-model" report={() => report(m, a)} markdown={() => markdown(m, a)} csv={() => csv(m)}
            onReset={() => { if (confirm("Replace your canvas with the sample?")) setM(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="panel bm-panel">
        <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">canvas<Tip term="Business Model Canvas">Nine blocks that describe how a business makes, delivers and earns from value. The right side faces customers, the left side is how you run it, and the bottom is the money.</Tip></span></span></h2>
        <p className="tk-help">Pick a block to edit it below. The dot shows how much evidence backs each entry.</p>
        <Canvas m={m} sel={sel} onPick={pick} />
        <ul className="ps-key"><li><i style={{ background: EVC[3] }} />Proven</li><li><i style={{ background: EVC[2] }} />Some evidence</li><li><i style={{ background: EVC[1] }} />A guess</li></ul>
      </div>

      <div className="sc-top bm-top">
        <div className="panel sc-chart" ref={edRef}>
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">{meta[1]}<Tip term="evidence">A guess is what you believe. Some evidence means interviews, a small test or early numbers. Proven means it holds up in real sales or behavior.</Tip></span></span></h2>
          <p className="tk-help">{meta[2]}.</p>
          <div className="bm-tabs" role="tablist" aria-label="Blocks">{BLOCKS.map(([k, name]) => <button key={k} type="button" role="tab" aria-selected={sel === k} className={sel === k ? "on" : ""} onClick={() => setSel(k)}>{name}</button>)}</div>
          <ol className="bm-list">
            <AnimatePresence initial={false}>
              {list.map((x) => (
                <motion.li key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring}>
                  <div className="bm-row">
                    <Field wide label="Entry"><Text label="Entry" value={x.text} onChange={(v) => up(x.id, { text: v })} /></Field>
                    <Field label="Evidence"><Sel label="Evidence" numeric value={x.ev} onChange={(v) => up(x.id, { ev: v })} opts={EV} /></Field>
                    <div className="tk-field"><span>Importance</span><Dots label="Importance" value={x.imp === "" ? 0 : +x.imp || 1} onChange={(v) => up(x.id, { imp: v })} /></div>
                    {MONEY.has(sel) && <Field label="Per month, $"><Num label="Per month" min={0} value={x.amt ?? 0} onChange={(v) => up(x.id, { amt: v })} /></Field>}
                    {sel === "vp" && <div className="dp-pick"><span className="label">For which segments</span><div>{(m.blocks.segments || []).map((g) => { const on = (x.seg || []).includes(g.id); return (
                      <label key={g.id} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => up(x.id, { seg: on ? x.seg.filter((y) => y !== g.id) : [...(x.seg || []), g.id] })} />{g.text || "Untitled segment"}</label>); })}</div></div>}
                    <button type="button" className="tk-remove" onClick={() => setList(sel, (l) => l.filter((y) => y.id !== x.id))}>Remove</button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          <button type="button" className="btn" onClick={() => setList(sel, (l) => [...l, { id: uid(), text: "", ev: "", imp: "", ...(MONEY.has(sel) ? { amt: "" } : {}), ...(sel === "vp" ? { seg: [] } : {}) }])}>Add to {meta[1].toLowerCase()}</button>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Risks and <span className="tip-wrap">checks<Tip term="riskiest assumption">An entry's risk is its importance times how little evidence backs it. The top of this list is what to test next.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>Monthly margin</small><b>{a.margin == null ? "–" : <><Count value={a.margin * 100} /><i>%</i></>}</b></span>
            <span><small>Revenue less costs</small><b className="bm-net">{money(a.rev - a.cost)}</b></span>
          </div>
          <span className="label">Riskiest assumptions</span>
          <ol className="bm-risk">{a.risky.slice(0, 4).map((x) => <li key={x.id}><button type="button" onClick={() => setSel(x.block)}><b>{x.text}</b><small>{x.blockName} · {EVN[x.ev].toLowerCase()} · importance {x.imp}</small></button></li>)}</ol>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <details className="tk-how">
        <summary>How the canvas is scored</summary>
        <p>Each entry has an importance from 1 to 5 and an evidence level. Risk is importance times the evidence gap: a guess counts double, some evidence counts once and proven counts zero.</p>
        <p>The margin is monthly revenue less monthly costs, divided by revenue. Pulling in personas adds each one as a customer segment, with its evidence level carried over.</p>
      </details>
    </div>
  );
}

mount(App);
