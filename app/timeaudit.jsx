// Time audit: where a PM's week goes against the mix they want, the hours hidden costs eat,
// and the admin hours AI could take back, with a hand-off to the AI use-case picker.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, Slider, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { AKEY, validA, SAMPLE as ASAMPLE } from "./lib/aiuse-model.js";
import { TKEY, validT, SAMPLE, KINDS, KIND_NAME, AI, AI_NAME, WEEKS, analyze, toAiUse } from "./lib/timeaudit-model.js";
export { SAMPLE };

const KVAR = { admin: "var(--orange)", delivery: "var(--blue)", strategy: "color-mix(in srgb, var(--blue) 45%, var(--accent))", discovery: "var(--accent)" };
const KCOL = { admin: C.o, delivery: C.b, strategy: "#1868a0", discovery: C.a };
const pc = (v) => `${Math.round(v)}%`;
const hr = (v) => `${fmt(v, 1)} hr${Math.abs(v - 1) < 0.05 ? "" : "s"}`;

// Each kind's share of the week as a bar, with a tick where the target sits.
function Mix({ a }) {
  const W = 520, L = 132, R = 56, H = 46, max = Math.max(50, ...a.mix.map((m) => Math.max(m.pct, m.target)), a.lostPct) * 1.08;
  const x = (v) => L + (v / max) * (W - L - R);
  const rows = [...a.mix, { k: "lost", label: "Lost time", pct: a.lostPct, target: null }];
  return (
    <svg viewBox={`0 0 ${W} ${rows.length * H + 8}`} className="ta-mix" role="img" aria-label="Share of the week by kind of work, against your target">
      {rows.map((m, i) => (
        <g key={m.k} transform={`translate(0 ${i * H + 6})`}>
          <text x="0" y="22" className="ta-l">{m.label}</text>
          <rect x={L} y="10" width={W - L - R} height="16" rx="8" className="ta-track" />
          <motion.rect x={L} y="10" height="16" rx="8" initial={false} animate={{ width: Math.max(0, x(m.pct) - L) }} transition={spring}
            style={{ fill: m.k === "lost" ? "var(--muted)" : KVAR[m.k] }} />
          {m.target != null && <motion.line initial={false} animate={{ x1: x(m.target), x2: x(m.target) }} transition={spring} y1="4" y2="32" className="ta-tick" />}
          <text x={W} y="23" textAnchor="end" className="ta-v">{pc(m.pct)}</text>
        </g>
      ))}
    </svg>
  );
}
function mixSVG(a) {
  const W = 620, L = 150, R = 60, H = 40, max = Math.max(50, ...a.mix.map((m) => Math.max(m.pct, m.target)), a.lostPct) * 1.08;
  const x = (v) => L + (v / max) * (W - L - R);
  const rows = [...a.mix, { k: "lost", label: "Lost time", pct: a.lostPct, target: null }];
  return `<svg viewBox="0 0 ${W} ${rows.length * H + 10}" width="100%" role="img" aria-label="Share of the week by kind of work, against the target">` +
    rows.map((m, i) => `<g transform="translate(0 ${i * H + 6})"><text x="0" y="21" class="l">${esc(m.label)}</text>` +
      `<rect x="${L}" y="9" width="${W - L - R}" height="16" rx="8" fill="${C.soft}"/>` +
      `<rect x="${L}" y="9" width="${Math.max(0, x(m.pct) - L)}" height="16" rx="8" fill="${m.k === "lost" ? "#8a9199" : KCOL[m.k]}"/>` +
      (m.target != null ? `<line x1="${x(m.target)}" x2="${x(m.target)}" y1="3" y2="31" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>` : "") +
      `<text x="${W}" y="22" text-anchor="end" class="v">${pc(m.pct)}</text></g>`).join("") + `</svg>`;
}

function markdown(s, a) {
  return [`# ${s.title}`, "", `${hr(a.logged)} a week logged · AI could take back about ${hr(a.back)} a week`, "",
    "| Kind | Hours a week | Share | Target | Gap |", "|---|---|---|---|---|",
    ...a.mix.map((m) => `| ${m.label} | ${fmt(m.hours, 1)} | ${pc(m.pct)} | ${m.target}% | ${m.gap >= 0 ? "+" : ""}${Math.round(m.gap)} points |`),
    `| Lost time | ${fmt(a.lostH, 1)} | ${pc(a.lostPct)} | | |`, "",
    "## Activities", "| Activity | Kind | Hours a week | AI help | Hours back |", "|---|---|---|---|---|",
    ...a.items.map((i) => `| ${i.name} | ${KIND_NAME[i.kind]} | ${fmt(i.hours, 1)} | ${AI_NAME[i.ai]} | ${fmt(i.back, 1)} |`), "",
    "## Hidden costs", ...a.lost.map((l) => `- ${l.name}: ${fmt(l.hours, 1)} hours a week`), "",
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["activity", "kind", "hours_per_week", "ai_help", "hours_back_per_week"],
    ...a.items.map((i) => [q(i.name), KIND_NAME[i.kind], fmt(i.hours, 1), q(AI_NAME[i.ai]), fmt(i.back, 1)]),
    ...a.lost.map((l) => [q(l.name), "Lost time", fmt(l.hours, 1), "", ""])].map((r) => r.join(",")).join("\n");
}
export function report(s, a = analyze(s)) {
  const body = stats([["Hours logged a week", fmt(a.logged, 1)], ["Admin share", pc(a.by.admin.pct), a.by.admin.gap > 0.5 ? "warn" : "good"],
    ["Hours AI could take back", `${fmt(a.back, 1)} a week`, a.back ? "good" : ""], ["Lost to hidden costs", `${fmt(a.lostH, 1)} a week`, a.lostH ? "warn" : ""]]) +
    `<h2>Your week against your target</h2>` + mixSVG(a) + legend([[C.ink, "Your target"], ...KINDS.map((k) => [KCOL[k.k], k.label]), ["#8a9199", "Lost time"]]) +
    `<p class="note">Shares are of the hours logged, lost time included. The target is the mix you chose, not a rule.</p>` +
    `<h2>By kind</h2>` + table(["Kind", "Hours a week", "Share", "Target", "Gap", "After AI help"], a.after.map((m) => [esc(m.label), fmt(m.hours, 1), pc(m.pct), `${m.target}%`, `${m.gap >= 0 ? "+" : ""}${Math.round(m.gap)} pts`, pc(m.afterPct)])) +
    (a.moveTo && a.back ? `<p class="note">The after column moves the ${fmt(a.back, 1)} hours AI could take back into ${esc(a.moveTo.label.toLowerCase())}, the kind furthest under its target.</p>` : "") +
    `<h2>Activities</h2>` + table(["Activity", "Kind", "Hours a week", "AI help", "Hours back"], a.items.map((i) => [esc(i.name), esc(KIND_NAME[i.kind]), fmt(i.hours, 1), esc(AI_NAME[i.ai]), fmt(i.back, 1)])) +
    `<h2>Hidden costs</h2>` + (a.lost.length ? table(["Cost", "Hours a week"], a.lost.map((l) => [esc(l.name), fmt(l.hours, 1)])) : "<p>None entered.</p>") +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "Time audit", body,
    summary: `Admin takes ${pc(a.by.admin.pct)} of the week against a ${a.by.admin.target}% target, and customer time is ${pc(a.by.discovery.pct)} against ${a.by.discovery.target}%. AI could take back about ${hr(a.back)} a week${a.moveTo ? `, enough to move toward your ${a.moveTo.label.toLowerCase()} target` : ""}.` });
}

function App() {
  const [s, setS] = useSlice(TKEY, SAMPLE, validT);
  const aiuse = useOther(AKEY, ASAMPLE, validA);
  const a = useMemo(() => analyze(s), [s]);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const upL = (id, patch) => setS((x) => ({ ...x, lost: x.lost.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const add = () => { const id = uid(); setS((x) => ({ ...x, items: [...x.items, { id, name: "New activity", kind: "admin", hours: "", ai: "assist" }] })); setOpen(id); };
  const addL = () => setS((x) => ({ ...x, lost: [...x.lost, { id: uid(), name: "Something that eats time", hours: "" }] }));
  const inAi = (i) => aiuse.items.some((p) => p.from === "time:" + i.id);
  const helpable = a.items.filter((i) => i.ai !== "none" && i.hours > 0);
  const fresh = helpable.filter((i) => !inAi(i));
  const send = () => {
    if (!fresh.length) return flash("Those are already in the AI use-case picker");
    updateOther(AKEY, ASAMPLE, (p) => { fresh.forEach((i) => p.items.push(toAiUse(i))); return p; }, validA);
    flash(`Sent ${fresh.length} to the AI use-case picker`);
  };
  const pass = a.checks.filter((c) => c[1]).length;

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add an activity</button>
          <ExportMenu flash={flash} name="time-audit" report={() => report(s, a)} markdown={() => markdown(s, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your week with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Your week against your <span className="tip-wrap">target<Tip term="target mix">The share of your week you want each kind of work to take. It's yours to set: there's no right answer, and it changes with the role and the stage of the product.</Tip></span></span></h2>
          <div className="au-head">
            <div><Count className="kpi-big" value={a.back} d={1} /><small>hours a week AI could take back</small></div>
            <div><b className="kpi-big">{pc(a.by.admin.pct)}</b><small>of the week is admin, against your {a.by.admin.target}%</small></div>
          </div>
          <Mix a={a} />
          <p className="tk-help ta-keys"><span><i className="ta-tk" />Your target</span>{KINDS.map((k) => <span key={k.k}><i style={{ background: KVAR[k.k] }} />{k.label}</span>)}<span><i style={{ background: "var(--muted)" }} />Lost time</span></p>
          {a.moveTo && a.back > 0 && <p className="tk-help">Moving those {hr(a.back)} into {a.moveTo.label.toLowerCase()} would take it from {pc(a.moveTo.pct)} to {pc(a.after.find((m) => m.k === a.moveTo.k).afterPct)} of the week, against your {a.moveTo.target}% target.</p>}
        </div>
        <div className="panel sc-side ps-side">
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b><small>{fmt(a.logged, 1)} of {fmt(a.week, 1)} hours logged</small></div></div>
          <Checks list={a.checks} />
          <Field label="Hours in your work week"><Num label="Hours in your work week" min={1} value={s.week} onChange={(x) => setS({ ...s, week: x })} /></Field>
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Where the hours <span className="tip-wrap">go<Tip term="activity">Something you spend time on most weeks. Give it the kind of work it is, the hours in a normal week, and whether AI could help with it.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.items.map((i) => (
              <motion.li key={i.id} className="kano-row lc-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
                  <span className="kano-name">{i.name}<small>{KIND_NAME[i.kind]} · {hr(i.hours)} a week · {AI_NAME[i.ai]}</small></span>
                  <span className="kano-cat" style={{ "--c": KVAR[i.kind] }}>{i.back ? `${fmt(i.back, 1)} back` : KIND_NAME[i.kind]}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === i.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Activity"><Text label="Activity" value={i.name} onChange={(x) => up(i.id, { name: x })} /></Field>
                        <Field label="Kind of work" hint={KINDS.find((k) => k.k === i.kind)?.hint}><Sel label="Kind of work" value={i.kind} onChange={(x) => up(i.id, { kind: x })} opts={KINDS.map((k) => [k.k, k.label])} /></Field>
                        <Field label="Hours in a normal week"><Num label="Hours a week" min={0} step={0.5} value={i.hours} onChange={(x) => up(i.id, { hours: x })} /></Field>
                        <Field label="How AI could help" hint="Counted at 80% of the hours when AI could do most of it, 40% when it drafts and you check"><Sel label="How AI could help" value={i.ai} onChange={(x) => up(i.id, { ai: x })} opts={AI} /></Field>
                        <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) })); setOpen(null); }}>Remove this activity</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </div>

      <div className="sc-top">
        <div className="panel sc-chart ex-edit">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Hidden <span className="tip-wrap">costs<Tip term="hidden costs">Time that doesn't show up as work on your calendar: meetings that weren't planned, getting back into focus after an interruption, and redoing work after an unclear ask. A rough guess is fine.</Tip></span></span></h2>
          <p className="ta-lost-h" aria-hidden="true"><span>What eats the time</span><span>Hours a week</span></p>
          <ul className="ta-lost">
            {a.lost.map((l) => (
              <li key={l.id}>
                <Text label="Hidden cost" value={l.name} onChange={(x) => upL(l.id, { name: x })} />
                <Num label={`Hours a week, ${l.name}`} min={0} step={0.5} value={s.lost.find((y) => y.id === l.id)?.hours} onChange={(x) => upL(l.id, { hours: x })} />
                <button type="button" className="tk-remove" aria-label={`Remove ${l.name}`} onClick={() => setS((x) => ({ ...x, lost: x.lost.filter((y) => y.id !== l.id) }))}>Remove</button>
              </li>
            ))}
          </ul>
          <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={addL}>Add a hidden cost</button></div>
        </div>
        <div className="panel sc-side ex-edit">
          <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">The mix you <span className="tip-wrap">want<Tip term="your target">Set the share of the week you want for each kind of work. They should add up to 100%.</Tip></span></span></h2>
          <div className="au-weights">
            {KINDS.map((k) => <Slider key={k.k} label={k.label} hint={k.hint} value={s.target[k.k]} onChange={(v) => setS((x) => ({ ...x, target: { ...x.target, [k.k]: v } }))} />)}
          </div>
          <p className={`tk-help ta-sum${Math.abs(a.tsum - 100) < 0.5 ? "" : " ta-off"}`}>Adds up to {Math.round(a.tsum)}%</p>
        </div>
      </div>

      <div className="panel sc-chart">
        <h2 className="tk-h"><span className="tk-step">5</span><span className="tk-ht">Take the hours <span className="tip-wrap">back<Tip term="hours back">The activities you marked for AI help can go to the AI use-case picker, which scores them against your other ideas, or straight into an agent team with people approving the work.</Tip></span></span></h2>
        <p className="tk-help">{helpable.length ? `${helpable.length} activities could get AI help, about ${hr(a.back)} a week or ${fmt(a.back * WEEKS)} hours a month.` : "Mark activities that AI could help with to see the hours you'd get back."}</p>
        <p className="tk-help">An agent team can take the status updates and the approval chasing, so you get those hours back for customers.</p>
        <div className="dl-adds">
          <button type="button" className="btn primary" disabled={!fresh.length} onClick={send}>{fresh.length ? `Send ${fresh.length} to the AI use-case picker` : helpable.length ? "They're in the AI use-case picker" : "Nothing marked for AI yet"}</button>
          <a className="btn ghost dl-btn" href="/toolkit/agentteam">Build an agent team</a>
        </div>
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>Each kind's share is its hours over all the hours you logged, lost time included. The gap is that share minus your target, in points, and in hours it's the gap times the hours logged.</p>
        <p>Hours back count 80% of an activity when AI could do most of it and 40% when AI drafts and you check, the same rates as the AI use-case picker. The after view moves those hours to the kind furthest under its target.</p>
        <p>The target is the mix you choose. There's no standard split, so set what fits your role and check it again each quarter.</p>
      </details>
    </div>
  );
}

mount(App);
