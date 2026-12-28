// North Star tree: the one metric that shows customers getting value, the inputs that drive it
// and the work behind each input. Live numbers come from the KPI dashboard; levers come from the
// OKR builder and the roadmap's Now column.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, score as rank } from "./lib/initiatives.js";
import { RSAMPLE, validR, plan } from "./lib/roadmap-model.js";
import { KKEY, KSAMPLE, validK } from "./lib/kpi-model.js";
import { OKEY, validO, SAMPLE as OSAMPLE } from "./lib/okr-model.js";
import { NKEY, validN, SAMPLE, KINDS, KIND_LINE, analyze } from "./lib/northstar-model.js";
export { SAMPLE };

// How each state reads after the metric's name in a sentence.
const STATE_PHRASE = { "Hit": "has hit its target", "On track": "is on track", "At risk": "is at risk", "Off track": "is off track", "No dates": "has no dates yet, so its pace can't be judged" };
const TONE = { "Hit": "good", "On track": "good", "At risk": "warn", "Off track": "warn", "No dates": "muted", "Needs data": "muted" };
const KIND_C = { Breadth: "#2456c9", Depth: "#0c7a6d", Frequency: "#6b5bd6", Efficiency: "#b5338a" };
const u = (m) => (m.unit === "%" ? "%" : m.unit ? " " + m.unit : "");
const nf = (v) => fmt(v, Number.isInteger(+v) ? 0 : 1);
const pc = (v) => Math.max(0, Math.min(100, v * 100));

function Tree({ a }) {
  return (
    <div className="ns-tree">
      <div className="ns-root">
        <small>North <span className="tip-wrap">Star<Tip term="North Star">The one number that best shows customers getting the value you promise. Revenue follows it, but it isn't revenue.</Tip></span></small>
        {a.ns ? <>
          <b>{a.ns.name}</b>
          <p><Count className="ns-big" value={a.ns.current} d={Number.isInteger(+a.ns.current) ? 0 : 1} /><span>{u(a.ns)} now, target {nf(a.ns.target)}{u(a.ns)}</span></p>
          <span className={"kpi-state " + TONE[a.nss.state]}>{a.nss.state}</span>
        </> : <b>Pick a metric below</b>}
      </div>
      <div className="ns-kids" style={{ "--n": Math.max(1, a.inputs.length) }}>
        {a.inputs.map((i) => (
          <motion.div key={i.id} layout transition={spring} className="ns-kid">
            <span className="ns-kind" style={{ "--c": KIND_C[i.kind] }}>{i.kind}</span>
            <b>{i.name || "New input"}</b>
            {i.m ? <>
              <span className="ns-num">{nf(i.m.current)}{u(i.m)} <small>now, target {nf(i.m.target)}{u(i.m)}</small></span>
              <span className="ok-bar"><motion.span initial={false} animate={{ width: pc(i.s.progress) + "%" }} transition={spring} style={{ background: TONE[i.s.state] === "good" ? "#0c7a6d" : "#b8460b" }} />{i.s.elapsed != null && <i style={{ left: i.s.elapsed * 100 + "%" }} />}</span>
              <span className={"kpi-state " + TONE[i.s.state]}>{i.s.state}</span>
            </> : <span className="ns-none">Not tracked yet</span>}
            <span className="ns-levers">{i.lv.length ? i.lv.map((l) => <span key={l.key} className={"ns-lv " + (l.kind === "OKR" ? "o" : "n")}><em>{l.kind}</em>{l.name}</span>) : <span className="ns-none">No work behind it</span>}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function markdown(n, a) {
  return [`# ${n.title}`, "", `North Star: ${a.ns ? `${a.ns.name}, ${a.ns.current}${u(a.ns)} now, target ${a.ns.target}${u(a.ns)} (${a.nss.state})` : "not set"}`, "", n.why || "", "",
    "| Input | Kind | Now | Target | Status | Work behind it |", "|---|---|---|---|---|---|",
    ...a.inputs.map((i) => `| ${i.name} | ${i.kind} | ${i.m ? i.m.current + u(i.m) : "–"} | ${i.m ? i.m.target + u(i.m) : "–"} | ${i.s ? i.s.state : "Not tracked"} | ${i.lv.map((l) => `${l.kind}: ${l.name}`).join("; ") || "None"} |`), "",
    ...a.checks.map(([t, ok, d]) => `- [${ok ? "x" : " "}] ${t}: ${d}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["input", "kind", "influence", "current", "target", "status", "levers"], ...a.inputs.map((i) => [q(i.name), i.kind, i.weight, i.m ? i.m.current : "", i.m ? i.m.target : "", i.s ? i.s.state : "Not tracked", q(i.lv.map((l) => `${l.kind}: ${l.name}`).join("; "))])].map((r) => r.join(",")).join("\n");
}
export function report(n, a = analyze(n, KSAMPLE(), OSAMPLE(), [])) {
  const pass = a.checks.filter((c) => c[1]).length;
  const body = stats([["North Star now", a.ns ? `${fmt(a.ns.current, 1)}${u(a.ns)}` : "Not set"], ["Target", a.ns ? `${fmt(a.ns.target, 1)}${u(a.ns)}` : "–"], ["Input health", a.health == null ? "–" : `${fmt(a.health)} of 100`, a.health >= 85 ? "good" : "warn"], ["Checks", `${pass} of ${a.checks.length}`, pass === a.checks.length ? "good" : "warn"]]) +
    (a.ns ? `<h2>${esc(a.ns.name)}</h2>${n.why ? `<p>${esc(n.why)}</p>` : ""}` : "") +
    `<h2>Inputs, by how far along they are</h2>` + bars(a.inputs.map((i) => ({ label: i.name, sub: `${i.kind} · influence ${i.weight} of 5`, value: i.s ? pc(i.s.progress) : 0, color: i.s ? (TONE[i.s.state] === "good" ? C.good : C.warn) : C.line, shown: i.s ? `${Math.round(pc(i.s.progress))}%` : "–" })), { max: 100, label: "Input progress" }) +
    legend([[C.good, "On track or hit"], [C.warn, "Behind pace"], [C.line, "Not tracked"]]) +
    `<h2>Checks</h2><ul>${a.checks.map(([t, ok, d]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(t)}. ${esc(d)}.</li>`).join("")}</ul>` +
    `<h2>Work behind each input</h2>` + table(["Input", "Kind", "Work"], a.inputs.map((i) => [esc(i.name), esc(i.kind), i.lv.length ? i.lv.map((l) => `${esc(l.kind)}: ${esc(l.name)}`).join("<br>") : `<span style="color:${C.warn}">None yet</span>`]));
  const behind = a.inputs.filter((i) => i.s && TONE[i.s.state] === "warn").length;
  return reportHTML({ title: n.title, kicker: "North Star tree", body,
    summary: `${a.ns ? `${a.ns.name} ${STATE_PHRASE[a.nss.state] || `is ${String(a.nss.state).toLowerCase()}`}.` : "No North Star is set."} ${a.inputs.length} input${a.inputs.length === 1 ? "" : "s"} drive it${behind ? `, and ${behind} ${behind > 1 ? "are" : "is"} behind pace` : ""}.` });
}

function App() {
  const [n, setN] = useSlice(NKEY, SAMPLE, validN);
  const kpi = useOther(KKEY, KSAMPLE, validK);
  const okr = useOther(OKEY, OSAMPLE, validO);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const roadmap = useOther("roadmap", RSAMPLE, validR);
  const now = useMemo(() => plan(roadmap, rank(studio)).byLane.now, [roadmap, studio]);
  const a = useMemo(() => analyze(n, kpi, okr, now), [n, kpi, okr, now]);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setN((s) => ({ ...s, inputs: s.inputs.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const pass = a.checks.filter((c) => c[1]).length;
  const leverOpts = [...okr.objectives.map((o) => ({ key: "o:" + o.id, kind: "OKR", name: o.text || "Untitled objective" })), ...now.map((r) => ({ key: "n:" + r.id, kind: "Now", name: r.name }))];
  const track = (i) => {
    const id = uid();
    updateOther(KKEY, KSAMPLE, (k) => { k.metrics.push({ id, name: i.name || "New input", unit: "", dir: "up", baseline: "", target: "", current: "", start: new Date().toISOString().slice(0, 10), due: "", owner: "", history: [], weight: "", north: false, source: "North Star tree" }); return k; }, validK);
    up(i.id, { kpiId: id });
    flash("Added to the KPI dashboard. Set its baseline and target there");
  };
  const metricOpts = [["", "Not tracked yet"], ...kpi.metrics.map((m) => [m.id, m.name])];

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => { const id = uid(); setN((s) => ({ ...s, inputs: [...s.inputs, { id, name: "", kpiId: "", kind: "Breadth", weight: "", levers: [] }] })); setOpen(id); }}>Add input</button>
          <ExportMenu flash={flash} name="north-star" report={() => report(n, a)} markdown={() => markdown(n, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your tree with the sample?")) setN(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">tree<Tip term="inputs">Inputs are numbers a team can move this quarter. When they go up, the North Star follows. Each one names the kind of value it adds: more customers, more value each, more often, or faster.</Tip></span></span></h2>
          <Tree a={a} />
          <ul className="ps-key">{KINDS.map((k) => <li key={k}><i style={{ background: KIND_C[k] }} />{k}: {KIND_LINE[k].toLowerCase()}</li>)}</ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">Checks<Tip term="input health">The weighted pace of the tracked inputs, from the KPI dashboard. 100 means every input is at or ahead of where it should be by now.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>Input health</small><b>{a.health == null ? "–" : <><Count value={a.health} /><i>of 100</i></>}</b></span>
            <span><small>Inputs tracked</small><b>{a.inputs.filter((i) => i.m).length}<i>of {a.inputs.length}</i></b></span>
          </div>
          <div className="ns-fields">
          <Field wide label="North Star metric" hint="Chosen from your KPI dashboard"><Sel label="North Star metric" value={n.nsId} onChange={(v) => setN({ ...n, nsId: v })} opts={kpi.metrics.map((m) => [m.id, m.name])} /></Field>
          <Field wide label="Why it shows customer value"><Text area rows={3} label="Why" value={n.why} onChange={(v) => setN({ ...n, why: v })} /></Field>
          </div>
          <div className="pa-top ns-pa"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts">
            <a className="btn primary" href="/toolkit/kpi">Update numbers on the KPI dashboard</a>
          </div>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Inputs<Tip term="work behind it">Link each input to the OKRs and roadmap Now items meant to move it. An input with no work behind it is a hope, not a plan.</Tip></span></span></h2>
      <p className="tk-help">Open an input to pick its metric, its kind and the work that moves it.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {a.inputs.map((i, x) => (
            <motion.li key={i.id} layout transition={spring} className={"kano-row" + (open === i.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head bl" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
                <span className="tk-idx">{x + 1}</span>
                <span className="kano-name">{i.name || "New input"}<small>{i.kind} · influence {i.weight} of 5 · {i.lv.length ? `${i.lv.length} linked item${i.lv.length > 1 ? "s" : ""}` : "no work linked"}</small></span>
                <span className="kano-bw"><small>Now</small><b>{i.m ? `${nf(i.m.current)}${i.m.unit === "%" ? "%" : ""}` : "–"}</b></span>
                <span className="kano-cat" style={{ "--c": i.s ? (TONE[i.s.state] === "good" ? "#0c7a6d" : "#b8460b") : "#5b6168" }}>{i.s ? i.s.state : "Not tracked"}</span>
              </button>
              <AnimatePresence initial={false}>{open === i.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Input"><Text label="Input" value={i.name} onChange={(v) => up(i.id, { name: v })} /></Field>
                  <Field label="Metric on the KPI dashboard"><Sel label="Metric" value={i.kpiId} onChange={(v) => up(i.id, { kpiId: v })} opts={metricOpts} /></Field>
                  <Field label="Kind of value" hint={KIND_LINE[i.kind]}><Sel label="Kind" value={i.kind} onChange={(v) => up(i.id, { kind: v })} opts={KINDS} /></Field>
                  <div className="tk-field"><span>Influence on the North Star</span><Dots label="Influence" value={i.weight === "" ? 0 : +i.weight || 1} onChange={(v) => up(i.id, { weight: v })} /></div>
                  {!i.m && <div className="tk-field"><span>No metric yet?</span><button type="button" className="btn" onClick={() => track(i)}>Add it to the KPI dashboard</button></div>}
                  <div className="dp-pick">
                    <span className="label">Work that moves it</span>
                    <div>{leverOpts.length ? leverOpts.map((l) => { const on = (i.levers || []).includes(l.key); return (
                      <label key={l.key} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => up(i.id, { levers: on ? i.levers.filter((k) => k !== l.key) : [...(i.levers || []), l.key] })} /><em className="ns-tagk">{l.kind}</em>{l.name}</label>); }) : <small>Add OKRs or roadmap Now items first.</small>}</div>
                  </div>
                  <button type="button" className="tk-remove" onClick={() => { setN((s) => ({ ...s, inputs: s.inputs.filter((y) => y.id !== i.id) })); setOpen(null); }}>Remove this input</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the tree works</summary>
        <p>The North Star and every input read their numbers from the KPI dashboard, so you update a number once. Status uses the dashboard's pace math: how far a metric has moved against how much of its time window has gone.</p>
        <p>Input health averages the tracked inputs' pace, using the influence you set as the weight. Inputs with no metric don't count toward it, and the checks flag them.</p>
        <p>Levers come from the OKR builder's objectives and the roadmap's Now column, so you can see which work is meant to move which number.</p>
      </details>
    </div>
  );
}

mount(App);
