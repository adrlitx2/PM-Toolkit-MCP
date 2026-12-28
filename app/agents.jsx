// Agent controls planner: who directs, approves, limits and hears from each AI agent crew,
// the guardrails and review gate on each one, and a readiness check for the whole setup.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, useToast, Text, Sel, Field, Num, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, stats, table, legend, esc, C } from "./lib/report.js";
import { GKEY, validG, SAMPLE, DUTIES, AUTONOMY, AUTO_NAME, DATA, DATA_NAME, POWERS, HABITS, TIERS, MAX_LOAD, analyze, toCrew, STAKES, STAKES_NEED, JUDGE_DEF, judgeOf, MISS_MAX, CATCH_MIN, hitlOf, HITL, HITL_MODES, TRACK_MIN } from "./lib/agents-model.js";
import { AKEY, validA, SAMPLE as ASAMPLE, MODE_NAME } from "./lib/aiuse-model.js";
export { SAMPLE };

const TCOL = { High: C.o, Medium: C.b, Low: C.a };
const TVAR = { High: "var(--orange)", Medium: "var(--blue)", Low: "var(--accent)" };
const VCOL = { "Ready to run": C.good, Close: C.warn, "Not ready": C.bad, "Add a crew": C.mute };
const LOADLAB = { dir: "directs", app: "approves", lim: "sets limits", esc: "escalations" };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const powers = (c) => POWERS.filter((p) => c[p.k]).map((p) => p.label.toLowerCase());

function markdown(s, a) {
  const rn = (id) => a.roleName[id] || "Not set";
  return [`# ${s.title}`, "", `${a.verdict} · ${a.readyN} of ${a.crews.length} crews ready · ${a.pass} of ${a.checks.length} checks pass`, "",
    "## Who does what", "", "| Crew | Risk | How it works | Directs | Approves | Sets limits | Gets escalations |", "|---|---|---|---|---|---|---|",
    ...a.crews.map((c) => `| ${c.name} | ${c.tier} | ${AUTO_NAME[c.auto] || ""} | ${rn(c.dir)} | ${rn(c.app)} | ${rn(c.lim)} | ${rn(c.esc)} |`), "",
    "## Guardrails and gates", "",
    ...a.crews.flatMap((c) => [`### ${c.name}`, c.job ? `${c.job}.` : "", `- Data: ${DATA_NAME[c.data] || ""}`, `- Can reach: ${c.reach || "Not written yet"}`,
      `- Powers: ${cap(powers(c).join("; ")) || "None beyond drafting"}`, ...HABITS.map((h) => `- [${c[h.k] ? "x" : " "}] ${h.label}`),
      `- Review gate: ${c.gate || "Not written yet"}`, ...(c.jc ? [`- Review threshold: the judge checks ${c.jc.what || "(not written)"}; work scoring ${c.jc.score} or more skips a person. Owner: ${rn(c.jc.owner)}. Look again by ${c.jc.review || "not set"}. Always a person: ${STAKES.filter((k) => c.jc[k.k]).map((k) => k.label.toLowerCase()).join(", ") || "none"}. Judge wrong on ${c.jc.miss != null ? `${c.jc.miss}% of ${c.jc.spotN} spot checks` : "no spot checks yet"}; reviewers caught ${c.jc.caught != null ? `${c.jc.caught}% of ${c.jc.plant} planted errors` : "no planted errors yet"}.`] : []), ...(c.need.length ? ["- To fix: " + c.need.join("; ")] : ["- Ready to run"]), ""]),
    ...(a.escalations.length ? ["## Escalation design", "", "| Crew | Mode | Right, used | From | Confidence to act alone | Goes through alone | To a person each day |", "|---|---|---|---|---|---|---|",
      ...a.escalations.map((x) => `| ${x.name} | ${x.modeName} | ${pc(x.acc)} | ${x.accFrom === "track record" ? `track record, ${x.track.ok} of ${x.track.n}` : "estimate"} | ${x.mode === "gated" ? pc(x.threshold) : "-"} | ${pc(x.auto)} | ${x.queue == null ? "Not set" : x.queue} |`), "",
      ...a.escalations.flatMap((x) => x.flags.map((f) => `- ${x.name}: ${f}.`)), "", HITL_NOTE, ""] : []),
    "## Roles and their load", "", ...a.load.map((r) => `- ${r.name}${r.about ? ` (${r.about})` : ""}: ${DUTIES.map((d) => `${d.label.toLowerCase()} ${r.by[d.k].length}`).join(", ")}${r.over ? " (over the limit)" : ""}`), "",
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`),
    ...(a.picks?.length ? ["", "## From the AI use-case picker", "", ...a.picks.map((u) => `- [${u.linked ? "x" : " "}] ${u.name} (${u.team || "no team"}, ${MODE_NAME[u.mode].toLowerCase()}, about ${u.hours} hours a month): ${u.linked ? "has a crew" : "needs a crew"}`)] : [])].filter((l) => l !== null).join("\n");
}
const pc = (x) => `${Math.round(x * 100)}%`;
const HITL_NOTE = `Risk is the cost of a mistake (60%) plus how hard it is to undo (40%), from 1 to 5. ${HITL.mandatory_from} or more means a person approves every action, under ${HITL.gated_from} means it acts alone with a ${HITL.sample}% sample checked afterward, and between them it acts alone only above its confidence bar. Once a person has checked ${TRACK_MIN} of its actions, the design uses the low end of what its track record shows instead of the estimate, and a serious mistake in the last 90 days keeps it from acting alone. These cut-offs are starting points, not a standard.`;
function csv(a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rn = (id) => a.roleName[id] || "";
  return [["crew", "job", "risk", "autonomy", "data", "directs", "approves", "sets_limits", "gets_escalations", ...POWERS.map((p) => p.k), ...HABITS.map((h) => h.k), "review_gate", "judge_threshold", "threshold_owner", "judge_wrong_pct", "reviewers_caught_pct", "can_reach", "ready", "to_fix"],
    ...a.crews.map((c) => [q(c.name), q(c.job), c.tier, q(AUTO_NAME[c.auto]), q(DATA_NAME[c.data]), q(rn(c.dir)), q(rn(c.app)), q(rn(c.lim)), q(rn(c.esc)),
      ...POWERS.map((p) => (c[p.k] ? "yes" : "no")), ...HABITS.map((h) => (c[h.k] ? "yes" : "no")), q(c.gate), c.jc ? c.jc.score : "", q(c.jc ? rn(c.jc.owner) : ""), c.jc?.miss ?? "", c.jc?.caught ?? "", q(c.reach), c.ready ? "yes" : "no", q(c.need.join("; "))])].map((r) => r.join(",")).join("\n");
}
export function report(s, a = analyze(s)) {
  const cell = (c, r) => DUTIES.filter((d) => c[d.k] === r.id).map((d) => `<b style="color:${TCOL[c.tier]}">${d.short}</b>`).join(" ");
  const body = stats([["Verdict", a.verdict, a.verdict === "Ready to run" ? "good" : "warn"], ["Crews ready", `${a.readyN} of ${a.crews.length}`], ["Checks passing", `${a.pass} of ${a.checks.length}`], ["High risk crews", String(a.tiers.High)]]) +
    `<h2>Who does what</h2>` + table(["Crew", ...a.load.map((r) => r.name)], a.crews.map((c) => [`${esc(c.name)} <small>${c.tier} risk</small>`, ...a.load.map((r) => cell(c, r))])) +
    `<p class="note">${DUTIES.map((d) => `<b>${d.short}</b> ${esc(d.label.toLowerCase())}`).join(" · ")}. Letters take the color of the crew's risk.</p>` + legend(TIERS.map(([t]) => [TCOL[t], `${t} risk`])) +
    `<h2>Guardrails and gates</h2>` + table(["Crew", "How it works", "Data", "Powers", "Review gate", "Status"], a.crews.map((c) => [esc(c.name) + (c.job ? `<br><small>${esc(c.job)}</small>` : ""), esc(AUTO_NAME[c.auto] || ""), esc(DATA_NAME[c.data] || ""), esc(cap(powers(c).join(", ")) || "Drafting only"), esc(c.gate || "Not written yet"),
      c.ready ? `<span style="color:${C.good}">Ready</span>` : `<span style="color:${C.warn}">Fix ${c.need.length}</span><br><small>${esc(c.need.join("; "))}</small>`])) +
    (a.judges.length ? `<h2>Review thresholds</h2>` + table(["Crew", "Judge checks", "Threshold", "Owner", "Always a person", "Judge wrong", "Reviewers caught", "Look again by"], a.judges.map((j) => [esc(j.name), esc(j.what || "-"), `${j.score}+`, esc(j.ownerName || "Not set"),
      esc(STAKES.filter((k) => j[k.k]).map((k) => k.label).join(", ") || "None"), j.miss != null ? `<span style="color:${j.miss > MISS_MAX ? C.warn : C.good}">${j.miss}%</span> <small>of ${j.spotN}</small>` : "Not measured",
      j.caught != null ? `<span style="color:${j.caught < CATCH_MIN ? C.warn : C.good}">${j.caught}%</span> <small>of ${j.plant}</small>` : `<span style="color:${C.warn}">Not measured</span>`, esc(j.review || "Not set")])) +
      `<p class="note">Work at or above the threshold goes on without a person. Limits: the judge wrong on ${MISS_MAX}% or less of spot checks, reviewers catching ${CATCH_MIN}% or more of planted errors.</p>` : "") +
    (a.escalations.length ? `<h2>Escalation design</h2>` + table(["Crew", "Mode", "Risk", "Right", "Confidence to act alone", "Goes through alone", "To a person each day"], a.escalations.map((x) => [esc(x.name) + (x.flags.length ? `<br><small style="color:${C.warn}">${esc(x.flags.join(". "))}</small>` : ""), esc(x.modeName), x.risk.toFixed(1), x.accFrom === "track record" ? `${pc(x.acc)}<br><small>record, ${x.track.ok} of ${x.track.n}</small>` : `${pc(x.acc)}<br><small>estimate</small>`, x.mode === "gated" ? pc(x.threshold) : "-", pc(x.auto), x.queue == null ? "Not set" : String(x.queue)])) +
      `<p class="note">${esc(HITL_NOTE)}</p>` : "") +
    `<h2>Roles and their load</h2>` + table(["Role", ...DUTIES.map((d) => d.label), "Total"], a.load.map((r) => [esc(r.name) + (r.about ? `<br><small>${esc(r.about)}</small>` : "") + (r.over ? ` <small style="color:${C.warn}">over ${MAX_LOAD}</small>` : ""), ...DUTIES.map((d) => String(r.by[d.k].length)), String(r.total)])) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>` +
    (a.picks?.length ? `<h2>From the AI use-case picker</h2>` + table(["Use case", "How", "Hours a month", "Crew"], a.picks.map((u) => [esc(u.name) + (u.team ? ` <small>· ${esc(u.team)}</small>` : ""), esc(MODE_NAME[u.mode]), String(u.hours),
      u.linked ? `<span style="color:${C.good}">Has a crew</span>` : `<span style="color:${C.warn}">Needs a crew</span>`])) +
      `<p class="note">Use cases the picker rates worth doing now or soon and sets to automate or assist. Each one needs a crew with people who direct and approve it.</p>` : "");
  return reportHTML({ title: s.title, kicker: "Agent controls planner", body,
    summary: `${a.verdict}. ${a.readyN} of ${plural(a.crews.length, "crew")} ${a.readyN === 1 ? "is" : "are"} ready to run, and ${a.pass} of ${a.checks.length} team checks pass.` });
}

function RoleSel({ roles, value, onChange, label }) {
  return <Sel label={label} value={value || ""} onChange={onChange} opts={[["", "Not set"], ...roles.map((r) => [r.id, r.name || "Unnamed role"])]} />;
}

// A crew's review threshold: what the automated judge checks, who owns the threshold, what always reaches a
// person, and the evidence that the judge and the reviewers are both doing their jobs.
function JudgeFields({ c, roles, set }) {
  const j = judgeOf(c), jc = c.jc, needs = STAKES_NEED(c);
  return <details className="tk-more wide ag-judge" open={j.on}>
    <summary>Review threshold <small>{j.on ? `Judge passes ${j.score}+${jc && jc.miss != null ? `, wrong on ${jc.miss}% of spot checks` : ""}` : "Off: a person reviews everything at the gate"}</small></summary>
    <label className="tk-check vl-check"><input type="checkbox" checked={j.on} onChange={(e) => set({ on: e.target.checked })} /> An automated judge scores this crew's work, and work at or above the threshold goes on without a person</label>
    {j.on && <div className="ex-form">
      <Field wide label="What the judge checks"><Text label="What the judge checks" value={j.what} onChange={(x) => set({ what: x })} /></Field>
      <Field label="Threshold" hint="Score out of 100 the judge must give for work to skip a person"><Num label="Threshold" min={0} max={100} value={j.score} onChange={(x) => set({ score: x })} /></Field>
      <Field label="Owns the threshold" hint="Answers for it when the judge is wrong"><RoleSel label="Owns the threshold" roles={roles} value={j.owner} onChange={(x) => set({ owner: x })} /></Field>
      <Field label="Look at it again by"><input type="date" className="tk-text" aria-label="Look at the threshold again by" value={j.review || ""} onChange={(e) => set({ review: e.target.value })} /></Field>
      <div className="dp-pick wide"><span className="label">Always goes to a person, whatever the score</span><div>{STAKES.map((k) => (
        <label key={k.k} className={j[k.k] ? "on" : ""} title={k.hint}><input type="checkbox" checked={!!j[k.k]} onChange={() => set({ [k.k]: !j[k.k] })} />{k.label}{needs.includes(k.k) && !j[k.k] ? " (this crew needs it)" : ""}</label>))}</div></div>
      <Field label="Spot-check share" hint="Percent of judge-passed work a person still reviews"><Num label="Spot-check share" min={0} max={100} value={j.spot} onChange={(x) => set({ spot: x })} /></Field>
      <Field label="Spot checks done"><Num label="Spot checks done" min={0} max={100000} value={j.spotN} onChange={(x) => set({ spotN: x })} /></Field>
      <Field label="Judge was wrong" hint="Spot checks where the judge passed work a person rejected"><Num label="Judge was wrong" min={0} max={100000} value={j.spotMiss} onChange={(x) => set({ spotMiss: x })} /></Field>
      <Field label="Errors planted" hint="Known mistakes slipped in to test reviewers"><Num label="Errors planted" min={0} max={100000} value={j.plant} onChange={(x) => set({ plant: x })} /></Field>
      <Field label="Reviewers caught"><Num label="Reviewers caught" min={0} max={100000} value={j.plantCaught} onChange={(x) => set({ plantCaught: x })} /></Field>
      <div className="tk-calc wide"><span>Judge wrong <b>{jc?.miss != null ? `${jc.miss}%` : "not measured"}</b></span><span>Reviewers caught <b>{jc?.caught != null ? `${jc.caught}%` : "not measured"}</b></span><span>Limits <b>{MISS_MAX}% wrong, {CATCH_MIN}% caught</b></span></div>
    </div>}
  </details>;
}

// A crew's escalation design: how costly and how reversible its mistakes are set the confidence it needs to act
// alone, which share of its work goes through on its own, and how much lands in a person's queue each day.
const SCALE5 = (lo, hi) => [1, 2, 3, 4, 5].map((n) => [String(n), n === 1 ? `1: ${lo}` : n === 5 ? `5: ${hi}` : String(n)]);
function EscalationFields({ c, set }) {
  const h = hitlOf(c), x = c.hx;
  return <details className="tk-more wide ag-judge" open={h.on}>
    <summary>Escalation design <small>{x ? `${x.modeName}${x.mode === "gated" ? ` at ${pc(x.threshold)} confidence` : ""}` : "Off"}</small></summary>
    <label className="tk-check vl-check"><input type="checkbox" checked={h.on} onChange={(e) => set({ on: e.target.checked })} /> Work out when this crew can act alone and when it asks a person</label>
    {h.on && <div className="ex-form">
      <Field label="What a mistake costs" hint="Money or trust, from 1 (little) to 5 (a lot)"><Sel label="What a mistake costs" value={String(h.cost)} opts={SCALE5("little", "a lot")} onChange={(v) => set({ cost: +v })} /></Field>
      <Field label="How easy it is to undo" hint="1 can't be undone, 5 is one click"><Sel label="How easy it is to undo" value={String(h.rev)} opts={SCALE5("can't be undone", "one click")} onChange={(v) => set({ rev: +v })} /></Field>
      <Field label="How often it's right" hint="Percent of its answers that are right today, from your evals"><Num label="How often it's right, percent" min={0} max={100} value={Math.round((+h.acc || 0) * 100)} onChange={(v) => set({ acc: (+v || 0) / 100 })} /></Field>
      <Field label="Longest wait for a person" hint="In seconds. 3600 is an hour"><Num label="Longest wait for a person, seconds" min={0} max={604800} value={h.sla} onChange={(v) => set({ sla: v })} /></Field>
      <Field label="Actions a person checked" hint={`Its track record. From ${TRACK_MIN}, the design uses it instead of the estimate`}><Num label="Actions a person checked" min={0} max={10000000} value={h.trackN} onChange={(v) => set({ trackN: v })} /></Field>
      <Field label="Of those, how many were right"><Num label="Checked actions that were right" min={0} max={10000000} value={h.trackOk} onChange={(v) => set({ trackOk: v })} /></Field>
      <Field label="Serious mistakes, last 90 days" hint="One keeps it from acting alone"><Num label="Serious mistakes in the last 90 days" min={0} max={100000} value={h.incidents} onChange={(v) => set({ incidents: v })} /></Field>
      <Field label="Actions a day" hint="Optional, to size the queue"><Num label="Actions a day" min={0} max={10000000} value={h.perDay} onChange={(v) => set({ perDay: v })} /></Field>
      {x && <div className="tk-calc wide"><span>Risk <b>{x.risk.toFixed(1)} of 5</b></span><span>Right <b>{pc(x.acc)}</b> {x.accFrom === "track record" ? `from its record, ${x.track.ok} of ${x.track.n}` : "estimated"}</span><span>{x.mode === "gated" ? <>Acts alone at <b>{pc(x.threshold)}</b> confidence or more</> : <b>{x.modeName}</b>}</span><span>Goes through alone <b>{pc(x.auto)}</b></span>{x.queue != null && <span>To a person <b>{x.queue} a day</b></span>}</div>}
      {x && x.flags.map((f) => <p key={f} className="tk-help ag-warn">{f}.</p>)}
    </div>}
  </details>;
}

function App() {
  const [s, setS] = useSlice(GKEY, SAMPLE, validG);
  const ai = useOther(AKEY, ASAMPLE, validA);
  const a = useMemo(() => analyze(s, ai), [s, ai]);
  const todo = a.picks.filter((u) => !u.linked);
  const addPicks = (us) => {
    const add = us.map(toCrew);
    setS((x) => ({ ...x, crews: [...x.crews, ...add.filter((c) => !x.crews.some((y) => y.from === c.from))] }));
    if (add.length === 1) setOpen(add[0].id);
    flash(add.length === 1 ? `Added a crew for “${us[0].name}”. Name who directs and approves it` : `Added ${add.length} crews. Name who directs and approves each one`);
  };
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((x) => ({ ...x, crews: x.crews.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const upRole = (id, patch) => setS((x) => ({ ...x, roles: x.roles.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const addCrew = () => { const id = uid(); setS((x) => ({ ...x, crews: [...x.crews, { id, name: "New crew", job: "", auto: "draft", data: "internal", dir: "", app: "", lim: "", esc: "", publish: false, prod: false, spend: false, spawn: false, log: true, handback: true, gate: "", reach: "" }] })); setOpen(id); };
  const addRole = () => setS((x) => ({ ...x, roles: [...x.roles, { id: uid(), name: "New role", about: "" }] }));
  const dropRole = (id) => setS((x) => ({ ...x, roles: x.roles.filter((r) => r.id !== id), crews: x.crews.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, DUTIES.some((d) => d.k === k) && v === id ? "" : v]))) }));
  const vtone = a.verdict === "Ready to run" ? "var(--accent)" : a.verdict === "Close" ? "var(--blue)" : "var(--orange)";

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={addCrew}>Add a crew</button>
          <ExportMenu flash={flash} name="agent-controls" report={() => report(s, a)} markdown={() => markdown(s, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your crews and roles with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Is the team ready to run its <span className="tip-wrap">crews?<Tip term="crew">A group of AI agents that does one job for the team, like drafting specs or running tests. Each crew answers to people: one directs it, one approves its work, one sets its limits and one hears from it when it's stuck.</Tip></span></span></h2>
          <div className="au-head">
            <div><b className="kpi-big" style={{ color: vtone }}>{a.verdict}</b><small>{a.pass} of {a.checks.length} team checks pass</small></div>
            <div><b className="kpi-big">{a.readyN} of {a.crews.length}</b><small>crews ready to run</small></div>
          </div>
          <LayoutGroup>
            <ol className="au-rank ag">
              {a.crews.map((c, n) => (
                <motion.li key={c.id} layout transition={spring}>
                  <span className="tk-idx">{n + 1}</span>
                  <button type="button" className="au-name" onClick={() => setOpen(open === c.id ? null : c.id)}>
                    <b>{c.name || "Untitled crew"}</b><small>{a.roleName[c.dir] ? `Directed by ${a.roleName[c.dir].toLowerCase()}` : "No director yet"} · {c.ready ? "ready" : `${plural(c.need.length, "thing")} to fix`}</small>
                  </button>
                  <span className="kano-cat" style={{ "--c": TVAR[c.tier] }}>{c.tier} risk</span>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
          <p className="tk-help au-keys ag-keys">{TIERS.map(([t, d]) => <span key={t} title={d}><i style={{ background: TVAR[t] }} />{t} risk</span>)}</p>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Team <span className="tip-wrap">checks<Tip term="separation of duties">The person who gives a crew its work shouldn't be the only one who signs off on it once the risk goes up. A second pair of eyes catches what the director is too close to see.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{a.pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Crews<Tip term="review gate">The one check a crew's work passes before anyone uses it, written as who checks what. For example, the engineering lead signs off before a spec goes into a sprint.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.crews.map((c) => (
              <motion.li key={c.id} className="kano-row lc-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
                  <span className="kano-name">{c.name || "Untitled crew"}<small>{AUTO_NAME[c.auto]} · {DATA_NAME[c.data]}{powers(c).length ? ` · can ${powers(c).length === 1 ? powers(c)[0] : `do ${powers(c).length} risky things`}` : ""}</small></span>
                  <span className="kano-cat" style={{ "--c": c.ready ? "var(--accent)" : "var(--orange)" }}>{c.ready ? "Ready" : `Fix ${c.need.length}`}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === c.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field label="Crew"><Text label="Crew" value={c.name} onChange={(x) => up(c.id, { name: x })} /></Field>
                        <Field label="Its job" hint="What it makes or does, in a line"><Text label="Its job" value={c.job} onChange={(x) => up(c.id, { job: x })} /></Field>
                        <Field label="How it works" hint="How far it goes without a person"><Sel label="How it works" value={c.auto} onChange={(x) => up(c.id, { auto: x })} opts={AUTONOMY} /></Field>
                        <Field label="Data it touches"><Sel label="Data it touches" value={c.data} onChange={(x) => up(c.id, { data: x })} opts={DATA} /></Field>
                        {DUTIES.map((d) => <Field key={d.k} label={d.label} hint={d.hint}><RoleSel label={d.label} roles={s.roles} value={c[d.k]} onChange={(x) => up(c.id, { [d.k]: x })} /></Field>)}
                        <div className="dp-pick"><span className="label">What it's allowed to do</span><div>{POWERS.map((p) => (
                          <label key={p.k} className={c[p.k] ? "on" : ""}><input type="checkbox" checked={!!c[p.k]} onChange={() => up(c.id, { [p.k]: !c[p.k] })} />{p.label}</label>))}</div></div>
                        <div className="dp-pick"><span className="label">How it behaves</span><div>{HABITS.map((h) => (
                          <label key={h.k} className={c[h.k] ? "on" : ""}><input type="checkbox" checked={!!c[h.k]} onChange={() => up(c.id, { [h.k]: !c[h.k] })} />{h.label}</label>))}</div></div>
                        <Field wide label="What it can reach" hint="The folders, tools and systems it can read or write"><Text label="What it can reach" value={c.reach} onChange={(x) => up(c.id, { reach: x })} /></Field>
                        <Field wide label="Review gate" hint="Who checks what before its work is used"><Text label="Review gate" value={c.gate} onChange={(x) => up(c.id, { gate: x })} /></Field>
                        <JudgeFields c={c} roles={s.roles} set={(patch) => up(c.id, { judge: { ...judgeOf(c), ...patch } })} />
                        <EscalationFields c={c} set={(patch) => up(c.id, { hitl: { ...hitlOf(c), ...patch } })} />
                        <div className="tk-calc"><span>Risk <b>{c.tier}</b></span><span>Status <b>{c.ready ? "Ready" : `${plural(c.need.length, "fix")} left`}</b></span></div>
                        {!c.ready && <ul className="ps-checks ag-need">{c.need.map((t) => <li key={t}><i aria-hidden="true">!</i><span>{t}.</span></li>)}</ul>}
                        <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, crews: x.crews.filter((y) => y.id !== c.id) })); setOpen(null); }}>Remove this crew</button>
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
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Review <span className="tip-wrap">thresholds<Tip term="review threshold">An automated judge scores a crew's work, and work at or above the threshold goes on without a person. A named person owns each threshold, some work always reaches a person, spot checks show how often the judge is wrong, and planted errors show whether reviewers catch mistakes.</Tip></span></span></h2>
        {a.judges.length ? <div className="at-reg ag-judges"><table><thead><tr><th>Crew</th><th>Threshold</th><th>Owner</th><th>Judge wrong</th><th>Reviewers caught</th><th>Look again by</th></tr></thead>
          <tbody>{a.judges.map((j) => <tr key={j.id}><td><button type="button" className="linkish" onClick={() => setOpen(j.id)}>{j.name || "Untitled crew"}</button></td><td>{j.score}+</td><td>{j.ownerName || <span className="ag-warn">Not set</span>}</td>
            <td className={j.miss != null && j.miss > MISS_MAX ? "ag-warn" : ""}>{j.miss != null ? `${j.miss}% of ${j.spotN}` : "Not measured"}</td>
            <td className={j.caught == null || j.caught < CATCH_MIN ? "ag-warn" : ""}>{j.caught != null ? `${j.caught}% of ${j.plant}` : "Not measured"}</td><td>{j.review || <span className="ag-warn">Not set</span>}</td></tr>)}</tbody></table></div>
          : <p className="tk-help">No crew uses an automated judge yet. Open a crew and turn on its review threshold when a judge scores its work.</p>}
        <p className="tk-help">The judge can check the routine work, but a person stays accountable. Keep the judge wrong on {MISS_MAX}% or less of spot checks, and have reviewers catch {CATCH_MIN}% or more of planted errors. Score a judge's test cases in the <a href="/toolkit/evals">AI eval scorecard</a>.</p>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">5</span><span className="tk-ht">Roles and their <span className="tip-wrap">load<Tip term="role">A job on the team, not a person's name, so the controls still hold when someone is out or the team changes. One person can hold more than one role. A chief of staff role can run a coordinator crew and sort what needs a person's call, so the leads only see the decisions that are theirs.</Tip></span></span></h2>
        <ul className="ag-roles">
          {a.load.map((r) => (
            <li key={r.id} className={r.over ? "over" : ""}>
              <Text label="Role" value={r.name} onChange={(x) => upRole(r.id, { name: x })} />
              <Text area rows={3} label="What this role does" placeholder="What this role does" value={r.about || ""} onChange={(x) => upRole(r.id, { about: x })} />
              <div className="ag-duties">{DUTIES.map((d) => <span key={d.k} title={r.by[d.k].map((c) => c.name).join(", ") || "None"}><b>{r.by[d.k].length}</b>{LOADLAB[d.k]}</span>)}</div>
              {r.over && <small className="ag-warn">Directs or approves more than {MAX_LOAD} crews</small>}
              <button type="button" className="tk-remove" onClick={() => dropRole(r.id)}>Remove</button>
            </li>
          ))}
        </ul>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={addRole}>Add a role</button></div>
      </div>

      {a.picks.length > 0 && (
        <div className="panel sc-chart ex-edit">
          <h2 className="tk-h"><span className="tk-step">6</span><span className="tk-ht">From the AI use-case <span className="tip-wrap">picker<Tip term="AI use-case picker">The use cases your AI use-case picker rates worth doing now or soon, and sets to automate or assist. Each one is work an agent would do, so each needs a crew with people who direct and approve it.</Tip></span></span></h2>
          <ul className="ps-checks ag-picks">{a.picks.map((u) => (
            <li key={u.id} className={u.linked ? "ok" : ""}><i aria-hidden="true">{u.linked ? "✓" : "!"}</i>
              <span><b>{u.name}.</b> {u.team ? `${u.team} · ` : ""}{MODE_NAME[u.mode]} · about {u.hours} hours a month{u.linked ? " · has a crew" : ""}</span>
              {!u.linked && <button type="button" className="btn ghost dl-btn" onClick={() => addPicks([u])}>Add a crew</button>}
            </li>))}</ul>
          {todo.length > 1 && <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => addPicks(todo)}>Add all {todo.length}</button></div>}
          <p className="tk-help"><a href="/toolkit/aiuse">Open the AI use-case picker</a> to change what's on this list.</p>
        </div>
      )}

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>An escalation design is optional for each crew. Its risk is what a mistake costs times 0.6 plus how hard it is to undo times 0.4, from 1 to 5. At 4 or more a person approves every action first. Under 2.5 the crew acts alone and a person checks a sample afterward (10%, or the crew's spot-check share). In between, it acts alone only when it's at least 65% plus 6.5 points per point of risk sure, and the share that goes through alone is how far its accuracy clears that bar less 15 points, over a 20-point range. These numbers are starting points to adjust, not a standard. Once a person has checked 30 of a crew's actions, the design uses its track record instead of the estimate, at the low end of the likely range (a 95% Wilson bound), so a short lucky run can't buy autonomy. A serious mistake in the last 90 days keeps it asking a person below the confidence bar.</p>
        <p>Each crew gets a risk level from three things: how far it goes without a person (drafts only, acts after each approval, or acts on its own), the data it touches, and the powers it has. Publishing, changing live systems and spending each count double, and starting other agents counts once.</p>
        <p>Low risk crews need a director and an approver. Medium risk crews also need someone other than the director to approve their work, and a written review gate. High risk crews also need their limits and escalations owned by someone other than their director.</p>
        <p>On top of that, every crew logs its assumptions and hands back when unsure, crews touching customer or restricted data have limits set by the data's owner, and no crew that acts on its own can start other agents. No one should direct or approve more than three crews, or work waits on them. A crew that holds customer or restricted data and can publish or send outside the team must also remove or mask personal details, like names, emails, phone numbers and account numbers, before anything leaves.</p>
        <p>The verdict is ready to run when every crew and every check passes, close when two or fewer checks fail, and not ready otherwise.</p>
        <p>Use cases from the AI use-case picker that are worth doing now or soon, and set to automate or assist, show up as crews to add. Automate becomes a crew that acts on its own inside its limits; assist becomes one that drafts for a person to act on. Each comes in with the data it touches and no one named yet, so the checks tell you what it still needs.</p>
      </details>
    </div>
  );
}

mount(App);
