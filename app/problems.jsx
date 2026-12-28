// Problem statement builder: write who, need, why and a measure; score how painful and how proven
// each problem is; check the wording; then send the best one to the opportunity solution tree.
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, readSlice, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, copy, Text, Sel, Field, Dots, ExportMenu, mount, Tip, useRankDeltas, Moved, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { PSKEY, validPS, SAMPLE, analyze, statement, hmw, hypothesis, workaround, fillMetrics, STATUS, statusOf } from "./lib/problem-model.js";
import { SAMPLE as OSAMPLE } from "./lib/ost-model.js";
import { desc } from "./lib/checks.js";
export { SAMPLE, analyze };

const SIZE = ["", "A few people", "Some", "Many", "Most", "Nearly everyone"];
const SEV = ["", "Mild annoyance", "Annoying", "Costs time", "Costs money", "Deal breaker"];
const EV = ["", "A hunch", "A few stories", "Repeated in interviews", "Seen in data", "Measured and repeated"];
const FIT = ["", "Off strategy", "Loose fit", "Fits", "Strong fit", "Core to the goal"];
const ZONE_COLOR = { "Solve now": "#0c7a6d", "Research first": "#b8460b", "Keep an eye on": "#2456c9", "Park it": "#5b6168", "Needs data": "#8a8f96" };
const label = (p) => `${p.who || "Someone"}: ${p.need || "a need"}`;

function Plot({ rows, pick }) {
  const S = 340, P = 40, I = 22, x = (v) => P + I + ((v - 1) / 4) * (S - 2 * P - 2 * I), y = (v) => S - P - I - v * (S - 2 * P - 2 * I);
  const seen = {};
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="tk-plot ps-plot" role="img" aria-label="Problems by how painful and how proven">
      <rect className="q-win" x={x(2.5)} y={P} width={S - P - x(2.5)} height={y(0.4375) - P} rx="4" />
      <rect className="frame" x={P} y={P} width={S - 2 * P} height={S - 2 * P} />
      <line className="ax" x1={x(2.5)} y1={P} x2={x(2.5)} y2={S - P} /><line className="ax" x1={P} y1={y(0.4375)} x2={S - P} y2={y(0.4375)} />
      <text className="ql" x={S - P - 8} y={P + 18} textAnchor="end">Solve now</text>
      <text className="ql" x={P + 8} y={P + 18}>Research first</text>
      <text className="al" x={S / 2} y={S - 10} textAnchor="middle">How proven →</text>
      <text className="al" x="14" y={S / 2} textAnchor="middle" transform={`rotate(-90 14 ${S / 2})`}>How painful →</text>
      {rows.map((r, i) => {
        if (r.pain === "") return null;
        const key = (+r.ev || 1) + "-" + r.pain, k = (seen[key] = (seen[key] || 0) + 1) - 1;
        return (
          <motion.g key={r.id} initial={false} animate={{ x: x(+r.ev || 1) + k * 18, y: y(r.pain) }} transition={spring}>
            <circle r={r.id === pick ? 13 : 11} className={"ps-dot" + (r.id === pick ? " on" : "")} style={{ "--c": ZONE_COLOR[r.zone] }} />
            <text className="pn" textAnchor="middle" dy="4">{i + 1}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

function markdown(k, rows) {
  return [`# ${k.title}`, "", ...rows.flatMap((r, i) => [
    `## ${i + 1}. ${label(r)} (${fmt(r.strength)}/100, ${r.zone})`, "", `**Status:** ${statusOf(r)}`, "", `**Problem:** ${statement(r)}`, "",
    ...(workaround(r) ? [`**What they do today:** ${workaround(r).replace(/^Today, /, "").replace(/^./, (c) => c.toUpperCase())}`, ""] : []),
    ...(r.source ? [`**Evidence from:** ${r.source}`, ""] : []),
    `**How might we:** ${hmw(r)}`, "", `**Hypothesis:** ${hypothesis(r)}`, "",
    ...r.checks.map(([t, ok]) => `- [${ok ? "x" : " "}] ${t}`), ""])].join("\n");
}
function csv(rows) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["who", "need", "when", "why", "today", "evidence_source", "status", "metric", "idea", "size", "severity", "evidence", "fit", "strength", "checks_passed", "zone"],
    ...rows.map((r) => [q(r.who), q(r.need), q(r.when), q(r.why), q(r.today), q(r.source), statusOf(r), q(r.metric), q(r.idea), r.size, r.sev, r.ev, r.fit, fmt(r.strength, 1), r.passed, r.zone])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows = k.items.map(analyze).sort(desc("strength"))) {
  const top = rows[0], ready = rows.filter((r) => r.ready);
  const body = stats([["Problems", String(rows.length)], ["Ready to share", `${ready.length} of ${rows.length}`, ready.length === rows.length ? "good" : "warn"], ["Solve now", String(rows.filter((r) => r.zone === "Solve now").length), "good"], ["Research first", String(rows.filter((r) => r.zone === "Research first").length), "warn"]]) +
    (top ? `<h2>The problem to start with</h2><div class="callout"><p><b>${esc(statement(top))}</b></p>${workaround(top) ? `<p>${esc(workaround(top))}</p>` : ""}<p>${esc(hmw(top))}</p><p><small>${esc(hypothesis(top))}</small></p></div>` : "") +
    `<h2>Problem strength</h2>` + bars(rows.map((r, i) => ({ label: `${i + 1}. ${label(r)}`, sub: `${r.zone} · ${r.passed} of 5 checks`, value: r.strength, parts: [{ v: r.strength, c: ZONE_COLOR[r.zone] }] })), { max: 100, label: "Problem strength out of 100" }) +
    legend(Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => [c, z])) +
    `<p><small>Strength weighs how many people it hits (30%), how much it hurts (30%), how proven it is (25%) and how well it fits the goal (15%).</small></p>` +
    `<h2>Where each problem stands</h2>` + table(["#", "Problem", "Status", "What they do today", "Evidence from"], rows.map((r, i) => [String(i + 1), esc(label(r)), esc(statusOf(r)), esc(r.today ? r.today.trim().replace(/^./, (c) => c.toUpperCase()) : "Not written yet"), esc(r.source || "Not named yet")])) +
    `<h2>Wording checks</h2>` + table(["#", "Problem", ...rows[0]?.checks.map((c) => c[0]) || []], rows.map((r, i) => [String(i + 1), esc(label(r)), ...r.checks.map(([, ok]) => ok ? `<span style="color:${C.good}">Yes</span>` : `<span style="color:${C.warn}">Not yet</span>`)]));
  return reportHTML({ title: k.title, kicker: "Problem statements", body,
    summary: top ? `Start with "${label(top)}" at ${fmt(top.strength)} out of 100. ${ready.length} of ${rows.length} statements pass every wording check.` : "Add a problem to get started." });
}

function App() {
  const [k, setK] = useSlice(PSKEY, SAMPLE, validPS);
  useEffect(() => { const n = fillMetrics(k); if (n !== k) setK(n); }, []);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => k.items.map(analyze).sort(desc("strength")), [k]);
  const deltas = useRankDeltas(rows);
  const cur = rows.find((r) => r.id === open) || rows[0];
  const up = (id, patch) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addOne = () => { const id = uid(); setK((s) => ({ ...s, items: [...s.items, { id, who: "", need: "", when: "", why: "", today: "", source: "", status: "New", metric: "", idea: "", size: "", sev: "", ev: "", fit: "" }] })); setOpen(id); };
  const pull = () => {
    const o = readSlice("opportunity");
    if (!Array.isArray(o?.items)) { flash("Open opportunity scoring first"); return; }
    const have = new Set(k.items.map((x) => x.oppId).filter(Boolean));
    const add = o.items.map((it) => { const imp = (+it.imp || 0) / 10, sat = (+it.sat || 0) / 10; return { it, imp, score: imp + Math.max(imp - sat, 0) }; })
      .filter(({ it, score }) => score >= 10 && !have.has(it.id))
      .map(({ it, imp, score }) => ({ id: uid(), oppId: it.id, who: "Customers", need: it.name, when: "", why: "", today: "", source: "From opportunity scoring", status: "New", metric: "", idea: "", size: Math.max(1, Math.min(5, Math.round(imp / 2))), sev: Math.max(1, Math.min(5, Math.round(score / 4))), ev: "", fit: "" }));
    setK((s) => ({ ...s, items: [...s.items, ...add] }));
    flash(add.length ? `Added ${add.length} problem${add.length > 1 ? "s" : ""} from opportunity scoring` : "No new needs scoring 10 or more");
  };
  const send = (p) => {
    let fresh = false;
    updateOther("ost", OSAMPLE, (t) => {
      const opps = [...t.opps], at = opps.findIndex((o) => o.psId === p.id);
      const node = { name: `${p.who}: ${p.need}`, importance: p.size === "" || p.sev === "" ? "" : Math.max(1, Math.min(10, (+p.size || 1) + (+p.sev || 1))), satisfaction: p.sev === "" ? "" : Math.max(1, Math.min(10, 11 - (+p.sev || 1) * 2)) };
      if (at >= 0) opps[at] = { ...opps[at], ...node }; else { opps.push({ id: uid(), psId: p.id, sols: [], ...node }); fresh = true; }
      return { ...t, opps };
    }, (v) => Array.isArray(v?.opps));
    flash(fresh ? "Added to the opportunity solution tree" : "Updated it in the opportunity solution tree");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull from opportunity scoring</button>
          <button type="button" className="btn" onClick={addOne}>Add problem</button>
          <ExportMenu flash={flash} name="problems" report={() => report(k, rows)} markdown={() => markdown(k, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your problems with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Which problem <span className="tip-wrap">first<Tip term="painful and proven">Up: how many people it hits and how much it hurts. Across: how much evidence you have. Painful but unproven problems need research before anyone builds.</Tip></span></span></h2>
          <Plot rows={rows} pick={cur?.id} />
          <ul className="ps-key">{Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => <li key={z}><i style={{ background: c }} />{z}</li>)}</ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">The <span className="tip-wrap">statement<Tip term="statement">Built from what you wrote. The problem says who and why, the question opens up ideas, and the hypothesis says how you'll know a fix worked.</Tip></span></span></h2>
          {cur && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                <span className="label">Problem {rows.indexOf(cur) + 1}</span>
                <p className="ps-st">{statement(cur)}</p>
                {workaround(cur) && <p className="ps-today">{workaround(cur)}</p>}
                <span className="label">How might we</span>
                <p className="ps-hmw">{hmw(cur)}</p>
                <span className="label">Hypothesis</span>
                <p className="ps-hyp">{hypothesis(cur)}</p>
                <Checks list={cur.checks} />
                <div className="ps-acts">
                  <button type="button" className="btn primary" disabled={!cur.ready} onClick={() => send(cur)}>Send to the solution tree</button>
                  <button type="button" className="btn" onClick={() => copy(`${statement(cur)}\n\n${hmw(cur)}\n\n${hypothesis(cur)}`, flash, "Copied the statement")}>Copy</button>
                </div>
                <p className="tk-help">{cur.ready ? "Adds it as an opportunity you can attach ideas and tests to." : "Pass every check above to send it on."} <a href="/toolkit/ost">Open the tree&nbsp;→</a></p>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Your <span className="tip-wrap">problems<Tip term="strength">How many people it hits (30%), how much it hurts (30%), how proven it is (25%) and how well it fits your goal (15%), on 0 to 100.</Tip></span></span></h2>
      <p className="tk-help">Open a problem to edit it. The statement above follows the one you open.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, n) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head ps" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{r.need ? r.need.trim().replace(/^./, (c) => c.toUpperCase()) : "New problem"}<small>{r.who || "Who is it for?"} · {statusOf(r)} · {r.passed} of 5 checks</small></span>
                <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: ZONE_COLOR[r.zone] }} animate={{ width: (+r.strength || 0) + "%" }} transition={spring} /></span>
                <span className="kano-bw"><small>Strength</small><b>{fmt(r.strength)}</b></span>
                <span className="kano-cat" style={{ "--c": ZONE_COLOR[r.zone] }}>{r.zone}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field label="Who has the problem" hint="A group, like first-time renters"><Text label="Who has the problem" value={r.who} onChange={(v) => up(r.id, { who: v })} /></Field>
                  <Field label="What they need to do" hint="A verb, not a feature: get, know, avoid"><Text label="What they need to do" value={r.need} onChange={(v) => up(r.id, { need: v })} /></Field>
                  <Field wide label="When it comes up" hint="The moment it happens, like right after they request a quote. Optional"><Text label="When it comes up" value={r.when} onChange={(v) => up(r.id, { when: v })} /></Field>
                  <Field wide label="Why it matters" hint="What you saw or heard that shows it's real"><Text area rows={2} label="Why it matters" value={r.why} onChange={(v) => up(r.id, { why: v })} /></Field>
                  <Field wide label="What they do about it today" hint="Their workaround. A painful one is strong evidence the problem is real"><Text label="What they do about it today" value={r.today} onChange={(v) => up(r.id, { today: v })} /></Field>
                  <Field label="Where the evidence comes from" hint="Interviews, support tickets, sales calls, analytics"><Text label="Where the evidence comes from" value={r.source} onChange={(v) => up(r.id, { source: v })} /></Field>
                  <Field label="Status" hint="Where this problem stands"><Sel label="Status" value={statusOf(r)} opts={STATUS} onChange={(v) => up(r.id, { status: v })} /></Field>
                  <Field label="How you'll measure success" hint="A number to beat, like 22% to 30%"><Text label="How you'll measure success" value={r.metric} onChange={(v) => up(r.id, { metric: v })} /></Field>
                  <Field label="Idea to test" hint="Optional, used in the hypothesis"><Text label="Idea to test" value={r.idea} onChange={(v) => up(r.id, { idea: v })} /></Field>
                  <Field label="How many people it hits" hint={r.size === "" ? "Not rated yet" : SIZE[+r.size || 1]}><Dots label="How many people" value={r.size === "" ? 0 : +r.size || 1} onChange={(v) => up(r.id, { size: v })} /></Field>
                  <Field label="How much it hurts" hint={r.sev === "" ? "Not rated yet" : SEV[+r.sev || 1]}><Dots label="How much it hurts" value={r.sev === "" ? 0 : +r.sev || 1} onChange={(v) => up(r.id, { sev: v })} /></Field>
                  <Field label="How proven it is" hint={r.ev === "" ? "Not rated yet" : EV[+r.ev || 1]}><Dots label="How proven" value={r.ev === "" ? 0 : +r.ev || 1} onChange={(v) => up(r.id, { ev: v })} /></Field>
                  <Field label="Fit with your goal" hint={r.fit === "" ? "Not rated yet" : FIT[+r.fit || 1]}><Dots label="Fit with your goal" value={r.fit === "" ? 0 : +r.fit || 1} onChange={(v) => up(r.id, { fit: v })} /></Field>
                  <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this problem</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the builder works</summary>
        <p>A good problem statement names who has the problem, what they need to do, when it comes up and why it matters, before anyone suggests a fix. The builder turns your answers into a problem statement, a "How might we" question and a hypothesis you can test.</p>
        <p>What people do about it today, and where your evidence comes from, show how real the problem is. A clumsy workaround that people use anyway is often the strongest sign. Status tracks each problem from a new hunch through research to a fix, or parks it.</p>
        <p>Strength ranks problems by how many people they hit, how much they hurt, how proven they are and how well they fit your goal. Five wording checks catch the usual slips, like describing a feature instead of a need.</p>
      </details>
    </div>
  );
}

mount(App);
