// Model drift tracker: quality, fallbacks, overrides and speed now against launch, and what to do about it.
import React from "react";
import { uid, useOther, updateOther } from "./lib/store.js";
import { mountGuided, reportOf } from "./lib/guided.jsx";
import * as X from "./lib/drift-model.js";
import { EKEY, SAMPLE as ESAMPLE, validE } from "./lib/eval-model.js";
import { BKEY, SAMPLE as BSAMPLE, validB } from "./lib/backlog-model.js";
export const SAMPLE = X.SAMPLE, analyze = X.analyze;
const M = { ...X, KEY: X.XKEY, valid: X.validX, NAME: "Model drift tracker", STEP1: "How far each feature has", STEP1_TIP: ["drifted", "Only change since launch counts: eval drop, more fallbacks, more overrides and slower answers. 50 and up, or an eval drop of 5 points, is critical."] };
export const report = (s, a = X.analyze(s)) => reportOf(M, s, a);
// The eval scorecard's pass rate over every test that has been run.
export const evalRate = (e) => { const run = (e?.cases || []).filter((k) => k.result === "pass" || k.result === "fail"); return run.length ? run.filter((k) => k.result === "pass").length / run.length : null; };
function Baseline({ r, up, flash }) {
  const ev = useOther(EKEY, ESAMPLE, validE), rate = evalRate(ev);
  if (rate == null) return <p className="tk-help">Run tests in the <a href="/toolkit/evals">AI eval scorecard</a> to fill in pass rates from it.</p>;
  const pc = Math.round(rate * 100), v = Math.round(rate * 1000) / 1000;
  return <div className="gd-send"><span className="tk-help">The AI eval scorecard passes {pc}% of the tests run.</span>
    <button type="button" className="btn" onClick={() => { up(r.id, { baseline_eval_pass_rate: v }); flash(`Set the launch pass rate to ${pc}%`); }}>Use it as the launch pass rate</button>
    <button type="button" className="btn" onClick={() => { up(r.id, { current_eval_pass_rate: v }); flash(`Set the pass rate now to ${pc}%`); }}>Use it as the pass rate now</button></div>;
}
function ToBacklog({ a, flash }) {
  const send = () => {
    let n = 0;
    updateOther(BKEY, BSAMPLE, (v) => {
      const have = new Set(v.items.map((i) => i.driftId).filter(Boolean));
      const add = a.rows.filter((r) => r.ready && r.verdict !== "Healthy" && !have.has(r.id)).map((r) => (n++, { id: uid(), driftId: r.id, type: r.verdict === "Critical" ? "Bug" : "Improvement", title: `${r.verdict === "Critical" ? "Roll back" : "Look into"} drift on ${r.name}: ${(r.flags[0] || "").replace(/\.$/, "").toLowerCase()}`, pts: 3, pri: r.verdict === "Critical" ? "Must" : "Should", value: r.verdict === "Critical" ? 5 : 3, ready: false }));
      return { ...v, items: [...add, ...v.items] };
    }, validB);
    flash(n ? `Added ${n} to the top of the backlog` : "Nothing new to send: healthy features stay off the backlog");
  };
  return <button type="button" className="btn" onClick={send}>Send warnings to the backlog</button>;
}
mountGuided(M, { top: (c) => <ToBacklog {...c} />, row: (c, r) => <Baseline r={r} up={c.up} flash={c.flash} /> });
