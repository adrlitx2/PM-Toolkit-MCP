// Opportunity solution tree: outcome, then opportunities scored on importance and satisfaction,
// then solutions scored on impact, confidence and effort, then the experiments that test them.
// Experiment results move a solution's confidence, and a solution can be sent to the prioritization studio.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Sel, Text, Field, Dots, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP } from "./lib/initiatives.js";

const KINDS = ["Desirable", "Viable", "Feasible", "Usable"];
const STATES = ["Not started", "Running", "Passed", "Failed"];
export { SAMPLE } from "./lib/ost-model.js";
import { SAMPLE } from "./lib/ost-model.js";
const valid = (v) => Array.isArray(v?.opps);

import { rank, solScore, effConf, oppScore } from "./lib/ost-model.js";
export { rank };

function markdown(t, r) {
  const L = [`# Opportunity solution tree`, "", `Outcome: ${t.outcome}`, `Measured by: ${t.metric}`, ""];
  r.opps.forEach((o) => {
    L.push(`## ${o.name} (opportunity score ${fmt(o.score, 1)})`, `Importance ${o.importance === "" ? "not set" : `${o.importance}/10`}, satisfaction ${o.satisfaction === "" ? "not set" : `${o.satisfaction}/10`}.`, "");
    o.sols.forEach((s) => {
      L.push(`- ${s.name}: impact ${s.impact}/5, confidence ${fmt(s.conf2)}%, effort ${s.effort} wk`);
      s.exps.forEach((e) => L.push(`  - ${e.state}, ${e.kind.toLowerCase()}: ${e.assumption}. Test: ${e.test}. Passes if: ${e.pass}.`));
    });
    L.push("");
  });
  L.push("## Best bets", ...r.bets.slice(0, 5).map((b, i) => `${i + 1}. ${b.name} (for "${b.opp}", priority ${fmt(b.priority)})`));
  return L.join("\n");
}

export function report(t, r) {
  const stc = { Passed: C.good, Failed: C.bad, Running: C.warn, "Not started": C.mute };
  const tree = `<div class="box" style="text-align:center;background:${C.a};color:#fff;font-weight:600">${esc(t.outcome)}<br><small style="font-weight:400">${esc(t.metric)}</small></div>` +
    `<div class="cols">${r.opps.map((o) => `<div class="col"><span class="tag">Opportunity ${fmt(o.score, 1)}</span><h3>${esc(o.name)}</h3><small>Importance ${o.importance}/10 · satisfied ${o.satisfaction}/10</small>` +
      o.sols.map((x) => `<div class="card"><b>${esc(x.name)}</b><small>${fmt(x.conf2)}% sure · impact ${x.impact}/5 · ${x.effort} wk</small>${x.exps.map((e) => `<small style="color:${stc[e.state]}">● ${esc(e.state)}: ${esc(e.kind.toLowerCase())} test</small>`).join("")}</div>`).join("") + `</div>`).join("")}</div>`;
  const tests = r.opps.flatMap((o) => o.sols.flatMap((x) => x.exps));
  const body = stats([["Opportunities", String(r.opps.length)], ["Solutions", String(r.bets.length)], ["Tests passed", String(tests.filter((e) => e.state === "Passed").length), "good"], ["Tests failed", String(tests.filter((e) => e.state === "Failed").length), "bad"]]) +
    `<h2>The tree</h2>` + tree +
    `<h2>Which needs matter most</h2><p><small>Opportunity score is importance plus how unmet the need is, 0 to 20. Above 10 is worth exploring.</small></p>` +
    bars(r.opps.map((o) => ({ label: o.name, value: o.score, color: o.score >= 15 ? C.a2 : o.score >= 10 ? C.a : C.a3 })), { max: 20, label: "Opportunity scores" }) +
    `<h2>Best bets</h2><p><small>Each solution's value (impact × confidence, per person-week) weighed by the size of its opportunity.</small></p>` +
    bars(r.bets.map((b, i) => ({ label: `#${i + 1} ${b.name}`, sub: b.opp, value: b.priority, parts: [{ v: b.priority, c: C.a }] })), { max: 100, label: "Best bets" });
  const top = r.bets[0];
  const untested = r.opps.flatMap((o) => o.sols).filter((x) => !x.exps.length).length;
  return reportHTML({ title: t.outcome || "Opportunity solution tree", kicker: "Opportunity solution tree", summary: top ? `The best bet right now is ${top.name}, for the need "${top.opp}".${untested ? ` ${untested} solution${untested > 1 ? "s have" : " has"} no test yet.` : ""}` : "Add a need and a solution to see the best bet.", body });
}

function App() {
  const [t, setT] = useSlice("ost", SAMPLE, valid);
  const r = useMemo(() => rank(t), [t]);
  const [flash, toast] = useToast();
  const [openSol, setOpenSol] = useState(null);
  const [shut, setShut] = useState({});
  const setOpp = (id, patch) => setT((s) => ({ ...s, opps: s.opps.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
  const setSol = (oid, sid, patch) => setT((s) => ({ ...s, opps: s.opps.map((o) => (o.id !== oid ? o : { ...o, sols: o.sols.map((x) => (x.id === sid ? { ...x, ...patch } : x)) })) }));
  const send = (o, sol) => {
    updateOther(PKEY, PSAMPLE, (p) => {
      if (!p.items.some((i) => i.from === sol.id)) {
        const c = effConf(sol);
        p.items.push({ id: "t" + uid(), from: sol.id, name: sol.name, reach: "", impact: sol.impact === "" ? "" : [0.25, 0.5, 1, 2, 3][sol.impact - 1] ?? 1, conf: c === "" ? "" : c >= 80 ? 1 : c >= 50 ? 0.8 : 0.5, effort: sol.effort === "" ? "" : +sol.effort || 1, ease: "",
          value: oppScore(o) === "" ? "" : Math.min(5, Math.max(1, Math.round(oppScore(o) / 4))), fit: "", urgency: "", risk: c === "" ? "" : c >= 60 ? 2 : 4, moscow: "" });
      }
      return p;
    }, validP);
    setSol(o.id, sol.id, { sent: true });
    flash("Sent to the prioritization studio. Set its reach there.");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <div className="ost-outcome">
          <span className="label">Outcome</span>
          <input className="tk-scenario" aria-label="Outcome" value={t.outcome} onChange={(e) => setT({ ...t, outcome: e.target.value })} />
          <input className="tk-text" aria-label="How the outcome is measured" placeholder="How you'll measure it" value={t.metric} onChange={(e) => setT({ ...t, metric: e.target.value })} />
        </div>
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => setT((s) => ({ ...s, opps: [...s.opps, { id: "o" + uid(), name: "New opportunity", importance: "", satisfaction: "", sols: [] }] }))}>Add opportunity</button>
          <ExportMenu flash={flash} name="opportunity-tree" report={() => report(t, r)} markdown={() => markdown(t, r)}
            onReset={() => { if (confirm("Replace your tree with the sample?")) setT(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="tk-grid">
        <section className="tk-col">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Map the <span className="tip-wrap">tree<Tip term="opportunity solution tree">A map from one outcome to the customer needs behind it, then to ideas and the small tests that check them.</Tip></span></span></h2>
          <p className="tk-help">Opportunities are needs and pain points, not features. Rate how much each matters to customers and how well they're served today, both out of 10.</p>
          <LayoutGroup>
            <ol className="ost-tree">
              {r.opps.map((o) => (
                <motion.li key={o.id} layout transition={spring} className="ost-opp">
                  <div className="ost-opp-head">
                    <input className="ost-name" aria-label="Opportunity" value={o.name} onChange={(e) => setOpp(o.id, { name: e.target.value })} />
                    <b className={"ost-score " + (o.score >= 15 ? "bad" : o.score >= 10 ? "warn" : "muted")} title="Opportunity score, 0 to 20">{o.score === "" ? "Not rated" : fmt(o.score, 1)}</b>
                    <button type="button" className={"ost-fold" + (shut[o.id] ? "" : " open")} aria-expanded={!shut[o.id]} aria-label={(shut[o.id] ? "Show " : "Hide ") + o.sols.length + " solutions for " + o.name}
                      onClick={() => setShut((x) => ({ ...x, [o.id]: !x[o.id] }))}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg><span>{o.sols.length}</span></button>
                  </div>
                  <div className="ost-rates">
                    <Field label="Importance"><Num label="Importance" min={1} max={10} value={o.importance} onChange={(v) => setOpp(o.id, { importance: Math.max(1, Math.min(10, +v || 1)) })} /></Field>
                    <Field label="Satisfaction today"><Num label="Satisfaction" min={1} max={10} value={o.satisfaction} onChange={(v) => setOpp(o.id, { satisfaction: Math.max(1, Math.min(10, +v || 1)) })} /></Field>
                    <button type="button" className="tk-remove" onClick={() => setT((s) => ({ ...s, opps: s.opps.filter((x) => x.id !== o.id) }))}>Remove</button>
                  </div>
                  <AnimatePresence initial={false}>{!shut[o.id] && (
                  <motion.ul className="ost-sols" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }} style={{ overflow: "hidden" }}>
                    {o.sols.map((s, si) => {
                      const isOpen = openSol === s.id;
                      return (
                        <motion.li key={s.id} className="ost-sol" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * si + 0.05, duration: 0.3 }}>
                          <button type="button" className="ost-sol-head" aria-expanded={isOpen} onClick={() => setOpenSol(isOpen ? null : s.id)}>
                            <span>{s.name}</span>
                            <small>{s.exps.length} test{s.exps.length === 1 ? "" : "s"} · <b>{fmt(s.conf2)}%</b> sure</small>
                          </button>
                          <AnimatePresence initial={false}>{isOpen && (
                            <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                              <Field wide label="Solution"><Text label="Solution" value={s.name} onChange={(v) => setSol(o.id, s.id, { name: v })} /></Field>
                              <div className="tk-field"><span>Impact on the outcome</span><Dots label="Impact" value={s.impact === "" ? "" : +s.impact} onChange={(v) => setSol(o.id, s.id, { impact: v })} /></div>
                              <Field label="Starting confidence, %" hint={`Tests bring it to ${fmt(s.conf2)}%`}><Num label="Confidence" min={5} max={95} step={5} value={s.conf} onChange={(v) => setSol(o.id, s.id, { conf: Math.max(5, Math.min(95, +v || 5)) })} /></Field>
                              <Field label="Effort, person-weeks"><Num label="Effort" min={0.5} step={0.5} value={s.effort} onChange={(v) => setSol(o.id, s.id, { effort: v })} /></Field>
                              <div className="tk-field wide"><span>Assumption tests</span>
                                <ol className="ost-exps">{s.exps.map((e) => {
                                  const upE = (patch) => setSol(o.id, s.id, { exps: s.exps.map((x) => (x.id === e.id ? { ...x, ...patch } : x)) });
                                  return (
                                    <li key={e.id} className={"ost-exp st-" + e.state.replace(" ", "").toLowerCase()}>
                                      <div className="prd-row2">
                                        <Sel label="Assumption type" value={e.kind} onChange={(v) => upE({ kind: v })} opts={KINDS} />
                                        <Sel label="Result" value={e.state} onChange={(v) => upE({ state: v })} opts={STATES} />
                                      </div>
                                      <Text label="Assumption" placeholder="We believe that…" value={e.assumption} onChange={(v) => upE({ assumption: v })} />
                                      <Text label="Test" placeholder="We'll test it by…" value={e.test} onChange={(v) => upE({ test: v })} />
                                      <Text label="Pass criterion" placeholder="It passes if…" value={e.pass} onChange={(v) => upE({ pass: v })} />
                                      <button type="button" className="tk-remove" onClick={() => setSol(o.id, s.id, { exps: s.exps.filter((x) => x.id !== e.id) })}>Remove test</button>
                                    </li>);
                                })}</ol>
                                <button type="button" className="btn" onClick={() => setSol(o.id, s.id, { exps: [...s.exps, { id: "e" + uid(), kind: "Desirable", assumption: "", test: "", pass: "", state: "Not started" }] })}>Add test</button>
                              </div>
                              <div className="tk-calc"><span>Bet value <b>{fmt((solScore(s) / Math.max(1e-9, ...r.bets.map((b) => b.raw))) * 100)}</b></span><span>Confidence <b>{fmt(s.conf2)}%</b></span></div>
                              <div className="ost-sol-foot">
                                <button type="button" className="btn" disabled={s.sent} onClick={() => send(o, s)}>{s.sent ? "In the studio" : "Send to prioritization studio"}</button>
                                <button type="button" className="tk-remove" onClick={() => setOpp(o.id, { sols: o.sols.filter((x) => x.id !== s.id) })}>Remove solution</button>
                              </div>
                            </motion.div>)}
                          </AnimatePresence>
                        </motion.li>
                      );
                    })}
                    <li><button type="button" className="ost-add" onClick={() => { const id = "v" + uid(); setOpp(o.id, { sols: [...o.sols, { id, name: "New solution", impact: "", conf: "", effort: "", sent: false, exps: [] }] }); setOpenSol(id); }}>+ Add a solution</button></li>
                  </motion.ul>)}</AnimatePresence>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
        </section>

        <section className="tk-col">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Pick the best bets</span></h2>
          <p className="tk-help">Each solution's value (impact × confidence, per person-week) weighed by how big its opportunity is.</p>
          <LayoutGroup>
            <ol className="ost-bets">
              {r.bets.map((b, i) => (
                <motion.li key={b.id} layout transition={spring}>
                  <span className="tk-rank">#{i + 1}</span>
                  <span className="ost-bet-name">{b.name}<small>{b.opp}</small></span>
                  <span className="rm-meter"><motion.span initial={{ width: 0 }} animate={{ width: b.priority + "%" }} transition={spring} /></span>
                  <b className="tk-total">{fmt(b.priority)}</b>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
          <details className="tk-how">
            <summary>How the scores are calculated</summary>
            <p>Opportunity score is importance plus the gap between importance and satisfaction, from 0 to 20. Above 10 is worth exploring, above 15 is a strong need nobody meets well.</p>
            <p>Each passed test adds 15 points to a solution's confidence and each failed test takes away 25, so evidence counts more than optimism.</p>
            <p>Bet value is impact × confidence divided by the square root of effort, scaled so the best solution is 100. Priority multiplies that by the opportunity score out of 20.</p>
          </details>
          <p className="tk-next">Sent solutions show up in the <a href="/toolkit/prioritize">prioritization studio</a> with impact, confidence and effort filled in. Add reach there.</p>
        </section>
      </div>
    </div>
  );
}

mount(App);
