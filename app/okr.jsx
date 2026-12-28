// OKR builder: a few qualitative objectives, each measured by two to five key results.
// Key results use the KPI dashboard's pace math, link to the roadmap's Now items and can be sent
// to the dashboard to track week by week.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, score as rank } from "./lib/initiatives.js";
import { RSAMPLE, validR, plan } from "./lib/roadmap-model.js";
import { KKEY, KSAMPLE, validK } from "./lib/kpi-model.js";
import { OKEY, validO, SAMPLE, analyze, grade, onPace } from "./lib/okr-model.js";
import { unset } from "./lib/checks.js";
export { SAMPLE };

// Theme colors, so the scores keep their contrast in dark mode too.
const GOOD = "var(--accent)", PART = "var(--orange)";
const tone = (v, e) => (v >= 0.7 ? GOOD : e == null ? "var(--blue)" : onPace(v, e) ? GOOD : PART);
const toneR = (v, e) => (v >= 0.7 ? C.good : e == null ? C.b : onPace(v, e) ? C.good : C.warn);
const pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100);
const g1 = (v) => fmt(v, 1);
const unitOf = (k) => (k.unit === "%" ? "%" : k.unit ? " " + k.unit : "");

function Scores({ a }) {
  const E = a.elapsed;
  const tick = E != null && <i style={{ left: E * 100 + "%" }} />;
  return (
    <div className="ok-chart">
      {a.objs.map((ob, i) => (
        <ul key={ob.id} className="ok-krs">
          <li className="ok-top">
            <b className="ok-kn">{i + 1}. {ob.text || "Untitled objective"}</b>
            <span className="ok-bar big" title={`Score ${g1(ob.score)} of 1.0`}><motion.span initial={false} animate={{ width: pct(ob.score) + "%" }} transition={spring} style={{ background: tone(ob.score, E) }} />{tick}</span>
            <span className="ok-kv" style={{ color: tone(ob.score, E) }}>{g1(ob.score)}</span>
          </li>
          {ob.krs.map((k) => (
            <li key={k.id}>
              <span className="ok-kn">{k.name || "New key result"}{k.task ? <em> reads like a task</em> : null}</span>
              <span className="ok-bar"><motion.span initial={false} animate={{ width: pct(k.s.score) + "%" }} transition={spring} style={{ background: k.task ? "var(--muted)" : tone(k.s.score, E) }} />{tick}</span>
              <span className="ok-kv">{g1(k.s.score)}</span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function markdown(o, a) {
  return [`# ${o.title}`, "", `${o.start} to ${o.end}. Overall score ${g1(a.score)} of 1.0.`, "",
    ...a.objs.flatMap((ob, i) => [`## ${i + 1}. ${ob.text} (${g1(ob.score)})`, "", "| Key result | Baseline | Now | Target | Score | Confidence | Owner |", "|---|---|---|---|---|---|---|",
      ...ob.krs.map((k) => `| ${k.name} | ${k.baseline}${unitOf(k)} | ${k.current}${unitOf(k)} | ${k.target}${unitOf(k)} | ${g1(k.s.score)} | ${k.conf === "" ? "–" : k.conf}/10 | ${k.owner || ""} |`), ""]),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["objective", "key_result", "unit", "baseline", "current", "target", "score", "confidence", "owner", "reads_like_task"],
    ...a.objs.flatMap((ob) => ob.krs.map((k) => [q(ob.text), q(k.name), q(k.unit), k.baseline, k.current, k.target, fmt(k.s.score, 2), k.conf, q(k.owner), k.task ? "yes" : "no"]))].map((r) => r.join(",")).join("\n");
}
export function report(o, a = analyze(o, [])) {
  const pass = a.checks.filter((c) => c[1]).length;
  const body = stats([["Overall score", `${g1(a.score)} of 1.0`, a.score >= 0.7 ? "good" : "warn"], ["Time gone", a.elapsed == null ? "No dates" : `${pct(a.elapsed)}%`], ["Objectives", String(a.objs.length)], ["Quality checks", `${pass} of ${a.checks.length}`, pass === a.checks.length ? "good" : "warn"]]) +
    `<h2>Objectives</h2>` + bars(a.objs.map((ob) => ({ label: ob.text, sub: `${ob.krs.length} key results · confidence ${fmt(ob.conf, 1)} of 10`, value: pct(ob.score), color: toneR(ob.score, a.elapsed), shown: g1(ob.score) })), { max: 100, label: "Objective scores" }) +
    (a.elapsed == null ? legend([[C.good, "0.7 and up"], [C.b, "Under 0.7, with no dates to judge pace"]]) : legend([[C.good, "On pace for the time gone, or 0.7 and up"], [C.warn, "Behind pace"]])) +
    a.objs.map((ob, i) => `<h2>${i + 1}. ${esc(ob.text)}</h2>` + bars(ob.krs.map((k) => ({ label: k.name, sub: `${fmt(k.baseline, 1)} → ${fmt(k.current, 1)} of ${fmt(k.target, 1)}${unitOf(k)}${k.owner ? " · " + k.owner : ""}`, value: pct(k.s.score), color: k.task ? C.line : toneR(k.s.score, a.elapsed), shown: g1(k.s.score) })), { max: 100, label: `Key results for ${ob.text}` })).join("") +
    `<h2>Quality checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>` +
    `<h2>Every key result</h2>` + table(["Key result", "Now", "Target", "Score", "Confidence"], a.objs.flatMap((ob) => ob.krs.map((k) => [esc(k.name), `${fmt(k.current, 1)}${esc(unitOf(k))}`, `${fmt(k.target, 1)}${esc(unitOf(k))}`, g1(k.s.score), `${k.conf} of 10`])));
  const low = a.elapsed == null ? 0 : a.objs.filter((x) => !onPace(x.score, a.elapsed)).length;
  return reportHTML({ title: o.title, kicker: "OKR scorecard", body,
    summary: `The overall score is ${g1(a.score)} of 1.0 with ${a.elapsed == null ? "no dates set" : `${pct(a.elapsed)}% of the time gone`}.${a.elapsed == null ? " Add a start and end date to see which objectives are behind pace." : low ? ` ${low} objective${low > 1 ? "s are" : " is"} behind pace.` : " Every objective is on pace."}` });
}

function App() {
  const [o, setO] = useSlice(OKEY, SAMPLE, validO);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const roadmap = useOther("roadmap", RSAMPLE, validR);
  const now = useMemo(() => plan(roadmap, rank(studio)).byLane.now, [roadmap, studio]);
  const a = useMemo(() => analyze(o, now), [o, now]);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const upO = (id, patch) => setO((s) => ({ ...s, objectives: s.objectives.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const upK = (oid, kid, patch) => setO((s) => ({ ...s, objectives: s.objectives.map((x) => (x.id !== oid ? x : { ...x, krs: x.krs.map((k) => (k.id === kid ? { ...k, ...patch } : k)) })) }));
  const addK = (oid) => setO((s) => ({ ...s, objectives: s.objectives.map((x) => (x.id !== oid ? x : { ...x, krs: [...x.krs, { id: uid(), name: "", unit: "", baseline: "", target: "", current: "", conf: "", owner: "" }] })) }));
  const addO = () => { const id = uid(); setO((s) => ({ ...s, objectives: [...s.objectives, { id, text: "", inits: [], krs: [] }] })); setOpen(id); };
  const pass = a.checks.filter((c) => c[1]).length;
  const toKpi = () => {
    const ks = a.objs.flatMap((ob) => ob.krs.filter((k) => !k.task && k.name).map((k) => ({ k, ob })));
    let n = 0;
    updateOther(KKEY, KSAMPLE, (kp) => {
      const same = (m, k) => m.from === k.id || String(m.name).trim().toLowerCase() === String(k.name).trim().toLowerCase();
      for (const { k, ob } of ks) { const hit = kp.metrics.find((m) => same(m, k)); if (hit) { hit.from = hit.from || k.id; continue; } n++; kp.metrics.push({ id: uid(), from: k.id, name: k.name, unit: k.unit || "", baseline: unset(k.baseline) ? "" : +k.baseline, target: unset(k.target) ? "" : +k.target, current: unset(k.current) ? "" : +k.current, dir: +k.target >= +k.baseline ? "up" : "down", start: o.start, due: o.end, owner: k.owner || "", history: unset(k.current) ? [] : [+k.current], weight: "", north: false, source: `OKR: ${ob.text}` }); }
      return kp;
    }, validK);
    flash(n ? `Sent ${n} key result${n > 1 ? "s" : ""} to the KPI dashboard` : "Every key result is already on the KPI dashboard");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={o.title} onChange={(e) => setO({ ...o, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={addO}>Add objective</button>
          <ExportMenu flash={flash} name="okrs" report={() => report(o, a)} markdown={() => markdown(o, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your OKRs with the sample?")) setO(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Scores so <span className="tip-wrap">far<Tip term="score">Each key result scores 0 to 1.0 for how far it has moved from its baseline to its target. An objective's score is the average of its key results. Teams that set stretch goals treat 0.7 as a strong result.</Tip></span></span></h2>
          <p className="tk-help">The tick on each bar marks how much of the period has gone.</p>
          <Scores a={a} />
          <ul className="ps-key"><li><i style={{ background: GOOD }} />On pace or 0.7 and up</li><li><i style={{ background: PART }} />Behind pace</li><li><i style={{ background: "var(--muted)" }} />Reads like a task</li></ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Quality <span className="tip-wrap">checks<Tip term="good OKRs">An objective says where you want to go, in words. Key results are the numbers that prove you got there. A task, like “ship the import”, is how you plan to move a key result, not a key result.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>Overall score</small><b><Count value={a.score} d={1} /><i>of 1.0</i></b></span>
            <span><small>Time gone</small><b>{a.elapsed == null ? "–" : <><Count value={pct(a.elapsed)} /><i>%</i></>}</b></span>
          </div>
          <div className="ok-dates">
            <Field label="Starts"><input className="tk-text" type="date" value={o.start || ""} onChange={(e) => setO({ ...o, start: e.target.value })} /></Field>
            <Field label="Ends"><input className="tk-text" type="date" value={o.end || ""} onChange={(e) => setO({ ...o, end: e.target.value })} /></Field>
          </div>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b><small>{a.all.length} key results across {a.objs.length} objectives</small></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts">
            <button type="button" className="btn primary" onClick={toKpi}>Track on the KPI dashboard</button>
            <a className="btn" href="/toolkit/roadmap">Open the roadmap</a>
          </div>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Objectives and key <span className="tip-wrap">results<Tip term="objective">An objective is a short, plain goal people remember. Link it to the roadmap's Now items that should move it, so every piece of work this quarter has a reason.</Tip></span></span></h2>
      <p className="tk-help">Open an objective to edit its key results and the roadmap work behind it.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {a.objs.map((ob, i) => (
            <motion.li key={ob.id} layout transition={spring} className={"kano-row" + (open === ob.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head bl" aria-expanded={open === ob.id} onClick={() => setOpen(open === ob.id ? null : ob.id)}>
                <span className="tk-idx">{i + 1}</span>
                <span className="kano-name">{ob.text || "New objective"}<small>{ob.krs.length} key result{ob.krs.length === 1 ? "" : "s"} · confidence {fmt(ob.conf, 1)} of 10{ob.inits?.length ? ` · ${ob.inits.length} roadmap item${ob.inits.length > 1 ? "s" : ""}` : ""}</small></span>
                <span className="kano-bw"><small>Score</small><b>{g1(ob.score)}</b></span>
                <span className="kano-cat" style={{ "--c": tone(ob.score, a.elapsed) }}>{grade(ob.score, a.elapsed)}</span>
              </button>
              <AnimatePresence initial={false}>{open === ob.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Objective" hint="Plain words, no numbers"><Text label="Objective" value={ob.text} onChange={(v) => upO(ob.id, { text: v })} /></Field>
                  <div className="dp-pick">
                    <span className="label">Delivered by, from the roadmap's Now column</span>
                    <div>{now.length ? now.map((n) => { const on = (ob.inits || []).includes(n.id); return (
                      <label key={n.id} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => upO(ob.id, { inits: on ? ob.inits.filter((x) => x !== n.id) : [...(ob.inits || []), n.id] })} />{n.name}</label>); }) : <small>Nothing is in Now yet.</small>}</div>
                  </div>
                  <div className="ok-kedit">
                    <span className="label">Key results</span>
                    {ob.krs.map((k, j) => (
                      <div key={k.id} className="ok-krow">
                        <Field wide label={`Key result ${j + 1}`} hint={k.task ? "This reads like a task. What number should it move?" : null}><Text label="Key result" value={k.name} onChange={(v) => upK(ob.id, k.id, { name: v })} /></Field>
                        <Field label="Baseline"><Num label="Baseline" value={k.baseline} onChange={(v) => upK(ob.id, k.id, { baseline: v })} /></Field>
                        <Field label="Target"><Num label="Target" value={k.target} onChange={(v) => upK(ob.id, k.id, { target: v })} /></Field>
                        <Field label="Now"><Num label="Now" value={k.current} onChange={(v) => upK(ob.id, k.id, { current: v })} /></Field>
                        <Field label="Unit"><Text label="Unit" value={k.unit} onChange={(v) => upK(ob.id, k.id, { unit: v })} /></Field>
                        <Field label="Confidence" hint="1 to 10, how sure you are"><Num label="Confidence" min={1} max={10} value={k.conf} onChange={(v) => upK(ob.id, k.id, { conf: v })} /></Field>
                        <Field label="Owner"><Text label="Owner" value={k.owner} onChange={(v) => upK(ob.id, k.id, { owner: v })} /></Field>
                        <button type="button" className="tk-remove" onClick={() => upO(ob.id, { krs: ob.krs.filter((x) => x.id !== k.id) })}>Remove this key result</button>
                      </div>
                    ))}
                    <button type="button" className="btn" onClick={() => addK(ob.id)}>Add a key result</button>
                  </div>
                  <button type="button" className="tk-remove" onClick={() => { setO((s) => ({ ...s, objectives: s.objectives.filter((x) => x.id !== ob.id) })); setOpen(null); }}>Remove this objective</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How scoring works</summary>
        <p>A key result's score is how far it has moved from its baseline toward its target, from 0 to 1.0. It works the same when the goal is to bring a number down. An objective's score is the average of its key results, and the overall score is the average of the objectives.</p>
        <p>Scores are judged against time. Halfway through the period, 0.5 is on pace. At the end, 0.7 is a strong result for a stretch goal. A string of 1.0 scores usually means the goals were too safe.</p>
        <p>Sending key results to the KPI dashboard adds them as metrics with this period's dates, so you can log readings each week. Key results that read like tasks stay here.</p>
      </details>
    </div>
  );
}

mount(App);
