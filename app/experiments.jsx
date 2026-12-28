// Experiment planner: write the hypothesis, size the test, see how long it runs at your traffic,
// then read the result with its range, so nobody calls a winner on noise.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { DKEY, SAMPLE as DSAMPLE, validD } from "./lib/decision-model.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C, clip } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, score as rank } from "./lib/initiatives.js";
import { RSAMPLE, validR, plan as roadmapPlan } from "./lib/roadmap-model.js";
import { KKEY, KSAMPLE, validK } from "./lib/kpi-model.js";
import { XKEY, validX, SAMPLE, STATUS, CONF, POWER, analyze, plan, result, verdict } from "./lib/exp-model.js";
export { SAMPLE };

const TONE = { good: "var(--accent)", warn: "var(--orange)", mute: "var(--muted)" };
const pct = (v, d = 1) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v * 100), d)}%`;
const days = (d) => (d === "" ? "not planned yet, numbers missing" : Number.isFinite(d) ? `${fmt(d)} day${d === 1 ? "" : "s"}` : "never at this traffic");
const metricName = (x, kpi) => kpi.metrics.find((m) => m.id === x.metricId)?.name || x.metric || "No metric yet";
const hyp = (x) => `We believe ${x.change || "…"} for ${x.who || "…"} will make them ${x.result || "…"}.`;

// One row of the results chart: the lift and its range against a zero line, or progress toward the sample.
function Track({ x, span }) {
  const pos = (v) => `${50 + (Math.max(-span, Math.min(span, v)) / span) * 50}%`;
  if (x.r && x.v.key !== "short") return (
    <div className="ex-track" aria-label={`Lift ${pct(x.r.lift)}, range ${pct(x.r.lo)} to ${pct(x.r.hi)}`}>
      <i className="ex-zero" />
      <motion.b className={"ex-ci " + x.v.tone} initial={false} animate={{ left: pos(x.r.lo), width: `calc(${pos(x.r.hi)} - ${pos(x.r.lo)})` }} transition={spring} />
      <motion.em className={"ex-dot " + x.v.tone} initial={false} animate={{ left: pos(x.r.lift) }} transition={spring} />
    </div>);
  const share = Math.min(1, x.v.share || 0);
  return <div className="ex-track ex-prog" aria-label={`${Math.round(share * 100)}% of the planned sample`}><motion.b initial={false} animate={{ width: `${share * 100}%` }} transition={spring} /></div>;
}

function markdown(s, a, kpi) {
  return [`# ${s.title}`, "", ...a.items.flatMap((x) => [`## ${x.name}`, hyp(x), `- Metric: ${metricName(x, kpi)}, baseline ${x.baseline}%, smallest lift worth finding ${x.mde}%`,
    `- Needs ${fmt(x.p.n)} visitors in each arm, about ${days(x.p.days)} at ${fmt(x.traffic)} a day`, `- Status: ${STATUS.find((t) => t[0] === x.status)[1]}. ${x.v.label}${x.r ? `, lift ${pct(x.r.lift)} (range ${pct(x.r.lo)} to ${pct(x.r.hi)}, p = ${x.r.pval.toFixed(3)})` : ""}`, ""]),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(s, a, kpi) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["experiment", "metric", "baseline_pct", "mde_pct", "per_arm", "days", "status", "n_a", "conv_a", "n_b", "conv_b", "lift_pct", "p_value", "verdict"],
    ...a.items.map((x) => [q(x.name), q(metricName(x, kpi)), x.baseline, x.mde, x.p.n, Number.isFinite(x.p.days) ? x.p.days : "", x.status, x.nA, x.cA, x.nB, x.cB, x.r ? (x.r.lift * 100).toFixed(1) : "", x.r ? x.r.pval.toFixed(4) : "", q(x.v.label)])].map((r) => r.join(",")).join("\n");
}
export function report(s, kpi = KSAMPLE(), a = analyze(s)) {
  const span = 0.5, w = 640, row = 46, X = (v) => 220 + ((Math.max(-span, Math.min(span, v)) + span) / (2 * span)) * (w - 240);
  const col = { good: C.a, warn: C.o, mute: C.mute };
  const svg = `<svg viewBox="0 0 ${w} ${a.items.length * row + 30}" width="${w}" role="img" aria-label="Experiment results"><line x1="${X(0)}" x2="${X(0)}" y1="4" y2="${a.items.length * row + 6}" stroke="${C.line}" stroke-width="2"/>` +
    a.items.map((x, i) => { const y = i * row + 24; const lab = `<text x="0" y="${y + 4}" font-size="12" fill="${C.ink}">${esc(clip(x.name, 30))}</text>`;
      if (x.r && x.v.key !== "short") return lab + `<line x1="${X(x.r.lo)}" x2="${X(x.r.hi)}" y1="${y}" y2="${y}" stroke="${col[x.v.tone]}" stroke-width="6" stroke-linecap="round" opacity=".45"/><circle cx="${X(x.r.lift)}" cy="${y}" r="6" fill="${col[x.v.tone]}"/><text x="${X(x.r.hi) + 10}" y="${y + 4}" font-size="11" fill="${C.mute}">${pct(x.r.lift)}</text>`;
      const sh = Math.min(1, x.v.share || 0); return lab + `<rect x="220" y="${y - 4}" width="${w - 240}" height="8" rx="4" fill="${C.soft}"/><rect x="220" y="${y - 4}" width="${(w - 240) * sh}" height="8" rx="4" fill="${C.b}"/><text x="220" y="${y + 18}" font-size="11" fill="${C.mute}">${esc(x.v.label)}</text>`; }).join("") +
    `<text x="${X(-span)}" y="${a.items.length * row + 26}" font-size="10" fill="${C.mute}">−50%</text><text x="${X(0) - 4}" y="${a.items.length * row + 26}" font-size="10" fill="${C.mute}">0</text><text x="${X(span) - 26}" y="${a.items.length * row + 26}" font-size="10" fill="${C.mute}">+50%</text></svg>`;
  const body = stats([["Experiments", String(a.items.length)], ["Winners", String(a.wins), a.wins ? "good" : ""], ["Running", String(a.running)], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`]]) +
    `<h2>Results</h2><p><small>The dot is the lift. The bar is the range it probably falls in. A range that crosses zero is not a result yet.</small></p>${svg}` + legend([[C.a, "Wins"], [C.o, "Loses or called early"], [C.b, "Progress toward the sample"]]) +
    `<h2>The plan</h2>` + table(["Experiment", "Metric", "Per arm", "Runs for", "Result"], a.items.map((x) => [esc(x.name), esc(metricName(x, kpi)), fmt(x.p.n), esc(days(x.p.days)), `<span style="color:${col[x.v.tone]}">${esc(x.v.label)}</span>`])) +
    `<h2>Hypotheses</h2><ul>${a.items.map((x) => `<li><b>${esc(x.name)}.</b> ${esc(hyp(x))}</li>`).join("")}</ul>` +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  const top = a.items.find((x) => x.v.key === "win");
  return reportHTML({ title: s.title, kicker: "Experiment plan", body,
    summary: `${a.items.length} experiments, ${a.wins} clear ${a.wins === 1 ? "winner" : "winners"} and ${a.running} running.${top ? ` “${top.name}” lifted ${metricName(top, kpi).toLowerCase()} by ${pct(top.r.lift)}.` : ""}` });
}

function App() {
  const [s, setS] = useSlice(XKEY, SAMPLE, validX);
  // A finished test becomes a proposed decision: ship the change or keep things as they are, with the
  // result as the reason. A person still makes the call in the decision log.
  const toDecision = (i) => {
    if (!i.r) return;
    const win = i.v.key === "win", lose = i.v.key === "lose", flat = i.v.key === "flat";
    const why = `${i.v.label}: ${(i.r.lift * 100).toFixed(1)}% lift (${(i.r.lo * 100).toFixed(1)}% to ${(i.r.hi * 100).toFixed(1)}%) on ${fmt(Math.min(+i.nA || 0, +i.nB || 0))} visitors per arm.`;
    let fresh = false;
    updateOther(DKEY, DSAMPLE, (d) => {
      const at = d.items.findIndex((x) => x.expId === i.id);
      const next = { expId: i.id, name: `Ship ${String(i.change || i.name).replace(/^./, (m) => m.toLowerCase())}, or keep things as they are`, date: new Date().toISOString().slice(0, 10), owner: "", status: "proposed", door: "two",
        initId: i.initId || "", metricId: i.metricId || "", revisit: "", context: `Experiment: ${i.name}. Expected ${i.who || "people"} to ${i.result || "change behavior"}.`,
        criteria: [{ id: "c1", name: "Test result", w: "" }, { id: "c2", name: "Cost to keep", w: "" }],
        options: [{ id: "o1", name: "Ship the change", s: { c1: win ? 5 : lose ? 1 : flat ? 3 : "", c2: "" } }, { id: "o2", name: "Keep things as they are", s: { c1: win ? 1 : lose ? 5 : flat ? 3 : "", c2: "" } }],
        chosen: win ? "o1" : lose ? "o2" : "", why, outcome: "" };
      if (at >= 0) { const items = [...d.items]; items[at] = { ...items[at], ...next, id: items[at].id, status: items[at].status, owner: items[at].owner, outcome: items[at].outcome }; return { ...d, items }; }
      fresh = true; return { ...d, items: [{ id: uid(), ...next }, ...d.items] };
    }, validD);
    flash(fresh ? "Added to the decision log as proposed" : "Updated it in the decision log");
  };
  const kpi = useOther(KKEY, KSAMPLE, validK);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const roadmap = useOther("roadmap", RSAMPLE, validR);
  const now = useMemo(() => roadmapPlan(roadmap, rank(studio)).byLane.now, [roadmap, studio]);
  const a = useMemo(() => analyze(s), [s]);
  const [cur, setCur] = useState(s.items[0]?.id);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((v) => ({ ...v, items: v.items.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const x = a.items.find((i) => i.id === cur) || a.items[0];
  const span = 0.5;
  const pickMetric = (id, v) => {
    const m = kpi.metrics.find((k) => k.id === v);
    up(id, { metricId: v, ...(m && m.unit === "%" ? { baseline: +m.current || 0 } : {}) });
    if (m && m.unit === "%") flash(`Baseline set to ${m.name}'s current ${m.current}%`);
  };
  const add = () => { const id = uid(); setS((v) => ({ ...v, items: [...v.items, { id, name: "New experiment", change: "", who: "", result: "", metricId: "", metric: "", baseline: "", mde: "", traffic: "", conf: 95, power: 80, status: "planned", start: "", initId: "", nA: 0, cA: 0, nB: 0, cB: 0 }] })); setOpen(id); setCur(id); };
  const pass = a.checks.filter((c) => c[1]).length;

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add an experiment</button>
          <ExportMenu flash={flash} name="experiments" report={() => report(s, kpi, a)} markdown={() => markdown(s, a, kpi)} csv={() => csv(s, a, kpi)}
            onReset={() => { if (confirm("Replace your experiments with the sample?")) { setS(SAMPLE()); setCur("x1"); } }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht"><span className="tip-wrap">Results<Tip term="confidence range">The dot is the measured lift. The bar is where the true lift probably sits, at the confidence you set. If the bar crosses zero, the test hasn't shown a difference yet.</Tip></span></span></h2>
          <p className="tk-help">Pick an experiment to size it on the right. Tests still collecting show how close they are to their sample.</p>
          <div className="ex-scale"><span>−50%</span><span>No change</span><span>+50%</span></div>
          <LayoutGroup>
            <ol className="ex-list">
              {a.items.map((i) => (
                <motion.li key={i.id} layout transition={spring} className={i.id === x?.id ? "sel" : ""}>
                  <button type="button" className="ex-row" onClick={() => setCur(i.id)} aria-pressed={i.id === x?.id}>
                    <span className="ex-name">{i.name}<small>{metricName(i, kpi)}</small></span>
                    <Track x={i} span={span} />
                    <span className="ex-v" style={{ color: TONE[i.v.tone] }}>{i.r && i.v.key !== "short" ? pct(i.r.lift) : ""}<small>{i.v.label}</small></span>
                  </button>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Size the <span className="tip-wrap">test<Tip term="sample size">How many visitors each version needs before a lift this size would show up reliably. A smaller lift, a lower baseline or higher confidence all need more visitors.</Tip></span></span></h2>
          {x && <>
            <p className="ex-for">{x.name}</p>
            <div className="ex-calc">
              <Field label="Baseline rate, %" hint="How often it happens today"><Num label="Baseline rate" min={0.1} max={99} step={0.1} value={x.baseline} onChange={(v) => up(x.id, { baseline: v })} /></Field>
              <Field label="Smallest lift, %" hint="The smallest relative gain worth finding"><Num label="Smallest lift" min={1} max={500} value={x.mde} onChange={(v) => up(x.id, { mde: v })} /></Field>
              <Field label="Visitors a day" hint="Across both versions"><Num label="Visitors a day" min={0} value={x.traffic} onChange={(v) => up(x.id, { traffic: v })} /></Field>
              <Field label="Confidence"><Sel label="Confidence" numeric value={x.conf} onChange={(v) => up(x.id, { conf: v })} opts={CONF} /></Field>
              <Field label="Power"><Sel label="Power" numeric value={x.power} onChange={(v) => up(x.id, { power: v })} opts={POWER} /></Field>
            </div>
            <div className="us-big">
              <span><small>Visitors per version</small><b>{Number.isFinite(x.p.n) ? <Count value={x.p.n} /> : "–"}</b></span>
              <span><small>Runs for</small><b>{Number.isFinite(x.p.weeks) ? <><Count value={x.p.weeks} /><i>{x.p.weeks === 1 ? " week" : " weeks"}</i></> : "–"}</b></span>
            </div>
            <p className="tk-help ex-note">{Number.isFinite(x.p.days) ? `${fmt(x.p.days)} days of traffic, rounded up to whole weeks so weekdays and weekends both count.` : "Add the baseline, daily visitors and a lift above zero to see how long it runs."}</p>
          </>}
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Experiments<Tip term="hypothesis">A testable guess: what you'll change, for whom, and what should happen. If you can't say what result would prove it wrong, it isn't ready to test.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.items.map((i, n) => (
              <motion.li key={i.id} className="kano-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="kano-head sc-head bl" aria-expanded={open === i.id} onClick={() => { setOpen(open === i.id ? null : i.id); setCur(i.id); }}>
                  <span className="tk-idx">{n + 1}</span>
                  <span className="kano-name">{i.name}<small>{STATUS.find((t) => t[0] === i.status)[1]} · {metricName(i, kpi)}</small></span>
                  <span className="kano-cat" style={{ "--c": TONE[i.v.tone] }}>{i.v.label}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === i.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Name"><Text label="Name" value={i.name} onChange={(v) => up(i.id, { name: v })} /></Field>
                        <p className="ex-hyp wide">{hyp(i)}</p>
                        <Field wide label="We believe…" hint="The change you'll make"><Text label="Change" value={i.change} onChange={(v) => up(i.id, { change: v })} /></Field>
                        <Field label="for…" hint="Who sees it"><Text label="Who" value={i.who} onChange={(v) => up(i.id, { who: v })} /></Field>
                        <Field label="will make them…" hint="What should happen"><Text label="Result" value={i.result} onChange={(v) => up(i.id, { result: v })} /></Field>
                        <Field label="Success metric" hint="One metric, chosen before the test"><Sel label="Success metric" value={i.metricId || ""} onChange={(v) => pickMetric(i.id, v)} opts={[["", "Something else"], ...kpi.metrics.map((m) => [m.id, m.name])]} /></Field>
                        {!i.metricId && <Field label="Metric name"><Text label="Metric name" value={i.metric} onChange={(v) => up(i.id, { metric: v })} /></Field>}
                        <Field label="Status"><Sel label="Status" value={i.status} onChange={(v) => up(i.id, { status: v, ...(v === "running" && !i.start ? { start: new Date().toISOString().slice(0, 10) } : {}) })} opts={STATUS} /></Field>
                        <Field label="Started"><input type="date" className="tk-num" aria-label="Started" value={i.start || ""} onChange={(e) => up(i.id, { start: e.target.value })} /></Field>
                        {i.status !== "planned" && <div className="ex-res wide">
                          <span className="label">Results so far</span>
                          <div>
                            <Field label="Today's version: visitors"><Num label="Control visitors" min={0} value={i.nA} onChange={(v) => up(i.id, { nA: v })} /></Field>
                            <Field label="conversions"><Num label="Control conversions" min={0} value={i.cA} onChange={(v) => up(i.id, { cA: v })} /></Field>
                            <Field label="The change: visitors"><Num label="Variant visitors" min={0} value={i.nB} onChange={(v) => up(i.id, { nB: v })} /></Field>
                            <Field label="conversions"><Num label="Variant conversions" min={0} value={i.cB} onChange={(v) => up(i.id, { cB: v })} /></Field>
                          </div>
                          {i.r && <small>Today's version converts at {fmt(i.r.pA * 100, 1)}%, the change at {fmt(i.r.pB * 100, 1)}%. The chance of a gap this big with no real difference is {fmt(i.r.pval * 100, 1)}%.</small>}
                        </div>}
                        {now.length > 0 && <div className="dp-pick wide"><span className="label">Which Now item it tests</span><div>{now.map((it) => (
                          <label key={it.id} className={i.initId === it.id ? "on" : ""}><input type="radio" name={"init-" + i.id} checked={i.initId === it.id} onChange={() => up(i.id, { initId: it.id })} />{it.name}</label>))}</div></div>}
                        {i.status === "done" && i.r && <button type="button" className="btn ghost dl-btn" onClick={() => toDecision(i)}>Send the result to the decision log</button>}
                        <button type="button" className="tk-remove" onClick={() => setS((v) => ({ ...v, items: v.items.filter((y) => y.id !== i.id) }))}>Remove this experiment</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>Sample size uses the standard two-proportion formula: your baseline rate, the baseline raised by the smallest lift you care about, two-sided at the confidence you pick, with the power you pick. Runs for is twice that sample divided by daily visitors, rounded up to whole weeks.</p>
        <p>Results use a two-proportion z-test. The range is the lift's confidence interval at the same confidence. A test that hasn't reached its sample shows its progress, not a winner, because early peeks are how teams ship noise.</p>
      </details>
    </div>
  );
}

mount(App);
