// PRD generator: pick an initiative from the studio and the numbers come with it (rank, RICE, effort,
// roadmap lane). Fill the gaps, watch the readiness score, and copy a clean Markdown PRD.
import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, copy, Num, Sel, Text, Field, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, ring, riskGrid, stats, table, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, score } from "./lib/initiatives.js";
import { KSAMPLE, KKEY, validK } from "./lib/kpi-model.js";
import { RSAMPLE, validR, plan } from "./lib/roadmap-model.js";
import { STKEY, SAMPLE as STSAMPLE, validST, article } from "./lib/story-model.js";

const PRI = ["Must", "Should", "Could"];
export { SAMPLE } from "./lib/prd-model.js";
import { SAMPLE, blank } from "./lib/prd-model.js";
const valid = (v) => v?.docs;

import { CHECKS, readiness, markdown } from "./lib/prd-model.js";
import { blankAI, AI_FIELDS, aiCheck, aiJSON, frac } from "./lib/aispec-model.js";
import { Modal } from "./lib/modal.jsx";
import { Answer, shown } from "./lib/guided.jsx";
import { unset } from "./lib/checks.js";

function dumbbell(m) {
  const a = +m.baseline || 0, b = +m.target || 0, hi = Math.max(a, b, 1), w = 300, x = (v) => 10 + (v / hi) * (w - 20);
  return `<svg viewBox="0 0 ${w} 26" width="${w}" height="26" role="img" aria-label="${esc(m.name)} from ${a} to ${b}"><line x1="10" x2="${w - 10}" y1="13" y2="13" stroke="${C.soft}" stroke-width="6" stroke-linecap="round"/><line x1="${x(a)}" x2="${x(b)}" y1="13" y2="13" stroke="${C.a3}" stroke-width="6"/><circle cx="${x(a)}" cy="13" r="6" fill="#fff" stroke="${C.mute}" stroke-width="2"/><circle cx="${x(b)}" cy="13" r="6" fill="${C.a}"/></svg>`;
}
export function report(d, it, lane) {
  const ready = readiness(d);
  const box = (h, t) => t && t.trim() ? `<h3>${h}</h3><div class="box">${esc(t.trim())}</div>` : "";
  const rated = (r) => r.likelihood !== "" && r.impact !== "";
  const risks = [...d.risks].sort((a, b) => rated(b) - rated(a) || b.likelihood * b.impact - a.likelihood * a.impact);
  const body = stats([["Rank", it ? `#${it.rank}` : "–"], ["Score", it ? fmt(it.total) : "–"], ["Effort", it ? `${fmt(it.effort, 1)} wk` : "–"], ["Roadmap", lane || "By rank"], ["Status", d.status]]) +
    `<h2>Ready to build?</h2><div class="split">${ring(ready, { label: "Readiness", color: ready >= 80 ? C.good : ready >= 50 ? C.warn : C.bad })}<ul class="check">${CHECKS.map((c) => `<li>${c.ok(d) ? "✓" : "○"} ${esc(c.label)} <small>(${c.w})</small></li>`).join("")}</ul></div>` +
    `<h2>The problem</h2>` + box("Problem", d.problem) + box("Who it's for", d.who) + box("Evidence", d.evidence) + box("Goal", d.goal) +
    (d.metrics.length ? `<h2>How we'll know</h2>` + d.metrics.map((m) => `<div class="row"><div><b>${esc(m.name)}</b><br><small>${esc(m.baseline)} → ${esc(m.target)} ${esc(m.unit || "")}</small></div>${dumbbell(m)}</div>`).join("") + `<p class="legend"><span><i style="background:#fff;border:2px solid ${C.mute}"></i>Today</span><span><i style="background:${C.a}"></i>Target</span></p>` : "") +
    `<h2>Scope</h2>` + box("In scope", d.inScope) + box("Out of scope", d.outScope) + box("Non-goals", d.nonGoals) +
    (d.stories.length ? `<h2>Requirements</h2>` + d.stories.map((st, i) => `<div class="col" style="margin-top:10px"><span class="tag">${esc(st.pri)}</span><h3>${i + 1}. As ${article(st.as)} ${esc(st.as)}, I want ${esc(st.want)}, so that ${esc(st.so)}.</h3><div class="box">${esc(st.ac.trim())}</div></div>`).join("") : "") +
    (risks.length ? `<h2>Risks</h2><div class="split">${riskGrid(risks.filter(rated).map((r) => ({ l: r.likelihood, i: r.impact })), { size: 240 })}${table(["#", "Risk", "Score", "Plan"], risks.map((r, k) => [k + 1, esc(r.text), (rated(r) ? `<b style="color:${r.likelihood * r.impact >= 12 ? C.bad : C.ink}">${r.likelihood * r.impact}</b>` : "Not rated"), esc(r.plan)]))}</div>` : "") +
    ((d.launch.date + d.launch.rollout + d.launch.comms + d.questions).trim() ? `<h2>Launch</h2>` + stats([["Target date", d.launch.date || "Not set"], ["Owner", d.owner || "Not set"]]) + box("Rollout", d.launch.rollout) + box("Communication", d.launch.comms) + box("Open questions", d.questions) : "");
  const ai = { ...blankAI(), ...(d.ai || {}) }, ac = aiCheck(ai);
  const aiHtml = ai.on ? `<h2>AI spec</h2><p>Completeness <b>${ac.score} of 100</b>${ac.ready ? ", ready for an agent team" : ""}. Scored apart from readiness, so a PRD without AI isn't marked down for it.</p><ul class="check">${ac.parts.map((p) => `<li>${p.ok ? "✓" : "○"} ${esc(p.label)} <small>(${p.pts})</small></li>`).join("")}</ul>` +
    table(["", ""], AI_FIELDS.map((f) => [esc(f.label), esc(ai[f.id] === "" || ai[f.id] == null ? "Not set" : shown(f, f.type === "pct" ? frac(ai[f.id]) : ai[f.id]))])) : "";
  return reportHTML({ title: it ? it.name : "Untitled PRD", kicker: "Product requirements", summary: `${String(d.goal || "").trim() || "No goal written yet."} Readiness is ${fmt(ready)} of 100.${ai.on ? ` The AI spec is ${ac.score} of 100 complete.` : ""}`, body: body + aiHtml });
}

function List({ items, onChange, render, add, addLabel }) {
  return <>
    <ol className="prd-list">{items.map((x) => (
      <motion.li key={x.id} layout transition={spring}>
        {render(x, (patch) => onChange(items.map((y) => (y.id === x.id ? { ...y, ...patch } : y))))}
        <button type="button" className="tk-remove" onClick={() => onChange(items.filter((y) => y.id !== x.id))}>Remove</button>
      </motion.li>))}
    </ol>
    <button type="button" className="btn" onClick={() => onChange([...items, add()])}>{addLabel}</button>
  </>;
}

function App() {
  const [st, setSt] = useSlice("prd", SAMPLE, valid);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const roadmap = useOther("roadmap", RSAMPLE, validR);
  const ranked = useMemo(() => score(studio), [studio]);
  const [flash, toast] = useToast();
  const [tab, setTab] = useState("write");
  const [aiAsk, setAiAsk] = useState(null); // { i, one, shut }

  const qp = new URLSearchParams(location.search).get("item");
  const cur = (qp && ranked.some((r) => r.id === qp) ? qp : st.current) || ranked[0]?.id;
  const it = ranked.find((r) => r.id === cur);
  const d = { ...blank(), ...(st.docs[cur] || {}) };
  const set = (patch) => setSt((s) => ({ ...s, current: cur, docs: { ...s.docs, [cur]: { ...blank(), ...(s.docs[cur] || {}), ...patch } } }));
  const placed = useMemo(() => plan(roadmap, ranked), [roadmap, ranked]);
  const laneKey = ["now", "next", "later", "out"].find((l) => placed.byLane[l].some((x) => x.id === cur));
  const lane = laneKey === "out" ? "Not planned" : laneKey ? roadmap.lanes[laneKey].label : null;
  const ready = readiness(d);
  const md = markdown(d, it, lane);
  const ai = { ...blankAI(), ...(d.ai || {}) }, ac = aiCheck(ai);
  const setAi = (patch) => set({ ai: { ...ai, ...patch } });
  const af = aiAsk && AI_FIELDS[aiAsk.i];

  const toKpi = () => {
    const ms = d.metrics.filter((m) => m.track && m.name);
    if (!ms.length) return flash("Tick “Track” on a metric first");
    updateOther(KKEY, KSAMPLE, (k) => {
      for (const m of ms) if (!k.metrics.some((x) => x.from === m.id)) k.metrics.push({ id: uid(), from: m.id, name: m.name, unit: m.unit || "", baseline: unset(m.baseline) ? "" : +m.baseline, target: unset(m.target) ? "" : +m.target, current: unset(m.baseline) ? "" : +m.baseline, dir: +m.target >= +m.baseline ? "up" : "down", start: new Date().toISOString().slice(0, 10), due: "", owner: d.owner, history: [], weight: "", north: false, source: it ? it.name : "PRD" });
      return k;
    }, validK);
    flash(`Sent ${ms.length} metric${ms.length > 1 ? "s" : ""} to the KPI dashboard`);
  };

  // Each requirement becomes a user story with its Given, When, Then, linked back so a second send updates it.
  const toStories = () => {
    const rows = d.stories.filter((x) => String(x.want || "").trim());
    if (!rows.length) return flash("Add a requirement with an “I want” first");
    const parse = (t) => { const g = {}; String(t || "").split("\n").forEach((l) => { const m = l.trim().match(/^(given|when|then|and)\s+(.*)$/i); if (m) { const k = m[1].toLowerCase() === "and" ? (g.then ? "then" : g.when ? "when" : "given") : m[1].toLowerCase(); g[k] = g[k] ? `${g[k]} and ${m[2]}` : m[2]; } }); return g.given || g.when || g.then ? [{ id: uid(), given: g.given || "", when: g.when || "", then: g.then || "" }] : []; };
    let added = 0;
    updateOther(STKEY, STSAMPLE, (st) => {
      for (const r of rows) {
        const key = `${cur}:${r.id}`, i = st.items.findIndex((x) => x.prdKey === key);
        const v = { as: r.as, want: r.want, so: r.so, pri: r.pri || "Should", ac: parse(r.ac) };
        if (i >= 0) st.items[i] = { ...st.items[i], ...v, ac: v.ac.length ? v.ac : st.items[i].ac };
        else { st.items.push({ id: uid(), prdKey: key, pts: "", dep: "", ...v }); added++; }
      }
      return st;
    }, validST);
    flash(added ? `Sent ${added} requirement${added > 1 ? "s" : ""} to user stories. Size them in the story point estimator` : "Updated them in user stories");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <label className="prd-pick"><span className="label">Initiative</span>
          <Sel label="Initiative" value={cur} onChange={(v) => { history.replaceState(null, "", location.pathname); setSt((s) => ({ ...s, current: v })); }}
            opts={ranked.map((r) => [r.id, `#${r.rank} ${r.name}`])} />
        </label>
        <div className="tk-actions">
          <ExportMenu flash={flash} name="prd" report={() => report(d, it, lane)} markdown={() => md} />
        </div>
      </div>
      {toast}

      {it && <div className="tk-stats">
        <div><small>Rank</small><b>#{it.rank}</b></div>
        <div><small>Score</small><b>{fmt(it.total)}</b></div>
        <div><small>Effort</small><b>{fmt(it.effort, 1)} wk</b></div>
        <div><small>Roadmap</small><b>{lane || "By rank"}</b></div>
        <div><small>Readiness</small><b className={ready >= 80 ? "good" : ready >= 50 ? "warn" : "bad"}>{ready}</b></div>
      </div>}

      <div className="seg" role="tablist" aria-label="View">
        {[["write", "Write"], ["preview", "Preview"]].map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} className={"chip" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{t}</button>)}
      </div>

      {tab === "preview" ? <pre className="prd-md" tabIndex={0} aria-label="PRD in Markdown">{md}</pre> : (<>
        <div className="tk-grid">
          <section className="tk-col">
            <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The problem</span></h2>
            <Field wide label="Problem" hint="What's broken, for whom, and what it costs. No solution yet."><Text area value={d.problem} onChange={(v) => set({ problem: v })} label="Problem" /></Field>
            <Field wide label="Who it's for"><Text value={d.who} onChange={(v) => set({ who: v })} label="Who it's for" /></Field>
            <Field wide label="Evidence" hint="Data, quotes or tickets. Say where it came from."><Text area value={d.evidence} onChange={(v) => set({ evidence: v })} label="Evidence" /></Field>
            <Field wide label="Goal" hint="One sentence. What's true when this works?"><Text value={d.goal} onChange={(v) => set({ goal: v })} label="Goal" /></Field>

            <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">How you'll know</span></h2>
            <List items={d.metrics} onChange={(v) => set({ metrics: v })} addLabel="Add metric"
              add={() => ({ id: uid(), name: "", baseline: "", target: "", unit: "", track: true })}
              render={(m, up) => <div className="prd-row4">
                <Text label="Metric" placeholder="Metric" value={m.name} onChange={(v) => up({ name: v })} />
                <Num label="Baseline" placeholder="Now" value={m.baseline} onChange={(v) => up({ baseline: v })} />
                <Num label="Target" placeholder="Target" value={m.target} onChange={(v) => up({ target: v })} />
                <Text label="Unit" placeholder="Unit" value={m.unit} onChange={(v) => up({ unit: v })} />
                <label className="tk-check"><input type="checkbox" checked={!!m.track} onChange={(e) => up({ track: e.target.checked })} /> Track</label>
              </div>} />
            <button type="button" className="btn ghost prd-send" onClick={toKpi}>Send tracked metrics to the KPI dashboard</button>

            <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Scope</span></h2>
            <Field wide label="In scope"><Text area rows={2} value={d.inScope} onChange={(v) => set({ inScope: v })} label="In scope" /></Field>
            <Field wide label="Out of scope"><Text area rows={2} value={d.outScope} onChange={(v) => set({ outScope: v })} label="Out of scope" /></Field>
            <Field wide label="Non-goals"><Text area rows={2} value={d.nonGoals} onChange={(v) => set({ nonGoals: v })} label="Non-goals" /></Field>
          </section>

          <section className="tk-col">
            <h2 className="tk-h"><span className="tip-wrap">Readiness<Tip term="readiness">How complete the PRD is. Each missing section lowers the score.</Tip></span></h2>
            <div className="prd-ready">
              <div className="rm-meter big"><motion.span animate={{ width: ready + "%" }} transition={spring} /></div>
              <ul>{CHECKS.map((c) => <li key={c.label} className={c.ok(d) ? "ok" : ""}><span aria-hidden="true">{c.ok(d) ? "✓" : "○"}</span> {c.label} <small>{c.w}</small></li>)}</ul>
              <p className="tk-help">Weighted toward a clear problem, real targets and testable stories. Length doesn't count.</p>
            </div>
            <Field label="Status"><Sel label="Status" value={d.status} onChange={(v) => set({ status: v })} opts={["Draft", "In review", "Approved", "Shipped"]} /></Field>
            <Field label="Owner"><Text value={d.owner} onChange={(v) => set({ owner: v })} label="Owner" /></Field>
          </section>
        </div>

          <section className="tk-col wide">
            <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Requirements</span></h2>
            <p className="tk-help">Write each as a user story, then the Given, When, Then that proves it's done.</p>
            <List items={d.stories} onChange={(v) => set({ stories: v })} addLabel="Add story"
              add={() => ({ id: uid(), as: "", want: "", so: "", pri: "Must", ac: "Given \nWhen \nThen " })}
              render={(s, up) => <div className="prd-story">
                <div className="prd-row3">
                  <Field label="As a"><Text value={s.as} onChange={(v) => up({ as: v })} label="As a" /></Field>
                  <Field label="I want"><Text value={s.want} onChange={(v) => up({ want: v })} label="I want" /></Field>
                  <Field label="So that"><Text value={s.so} onChange={(v) => up({ so: v })} label="So that" /></Field>
                </div>
                <div className="prd-row2">
                  <Field label="Priority"><Sel label="Priority" value={s.pri} onChange={(v) => up({ pri: v })} opts={PRI} /></Field>
                  <Field label="Acceptance criteria"><Text area rows={3} value={s.ac} onChange={(v) => up({ ac: v })} label="Acceptance criteria" /></Field>
                </div>
              </div>} />
            <button type="button" className="btn ghost prd-send" onClick={toStories}>Send requirements to user stories</button>
            <p className="tk-help">Each one becomes a story with its acceptance criteria, ready to size and add to the backlog. <a href="/toolkit/stories">Open user stories&nbsp;→</a></p>

            <h2 className="tk-h"><span className="tk-step">5</span><span className="tk-ht">Risks</span></h2>
            <p className="tk-help">Score is likelihood × impact, 1 to 25. Anything 12 or over needs a plan before build.</p>
            <List items={d.risks} onChange={(v) => set({ risks: v })} addLabel="Add risk"
              add={() => ({ id: uid(), text: "", likelihood: "", impact: "", plan: "" })}
              render={(r, up) => <div className="prd-risk">
                <Text label="Risk" placeholder="What could go wrong" value={r.text} onChange={(v) => up({ text: v })} />
                <Sel numeric label="Likelihood" value={r.likelihood} onChange={(v) => up({ likelihood: v })} opts={[1, 2, 3, 4, 5].map((n) => [n, `Likelihood ${n}`])} />
                <Sel numeric label="Impact" value={r.impact} onChange={(v) => up({ impact: v })} opts={[1, 2, 3, 4, 5].map((n) => [n, `Impact ${n}`])} />
                <b className={"prd-rs " + (r.likelihood === "" || r.impact === "" ? "" : r.likelihood * r.impact >= 12 ? "bad" : r.likelihood * r.impact >= 6 ? "warn" : "good")}>{r.likelihood === "" || r.impact === "" ? "–" : r.likelihood * r.impact}</b>
                <Text label="Plan" placeholder="What you'll do about it" value={r.plan} onChange={(v) => up({ plan: v })} />
              </div>} />

            <h2 className="tk-h"><span className="tk-step">6</span><span className="tk-ht">Launch and open questions</span></h2>
            <div className="prd-row3">
              <Field label="Target date"><input className="tk-text" type="date" value={d.launch.date} onChange={(e) => set({ launch: { ...d.launch, date: e.target.value } })} /></Field>
              <Field label="Rollout"><Text value={d.launch.rollout} onChange={(v) => set({ launch: { ...d.launch, rollout: v } })} label="Rollout" /></Field>
              <Field label="Communication"><Text value={d.launch.comms} onChange={(v) => set({ launch: { ...d.launch, comms: v } })} label="Communication" /></Field>
            </div>
            <Field wide label="Open questions"><Text area rows={2} value={d.questions} onChange={(v) => set({ questions: v })} label="Open questions" /></Field>

            <h2 className="tk-h"><span className="tk-step">7</span><span className="tk-ht">AI <span className="tip-wrap">spec<Tip term="AI spec">Optional, for features where a model does part of the work. It's scored on its own, so a PRD without AI is never marked down for leaving it out, and it exports as JSON for the agent team builder.</Tip></span></span></h2>
            <button type="button" className="chip prd-ai-on" aria-pressed={ai.on} onClick={() => setAi({ on: !ai.on })}>{ai.on ? "This feature uses AI" : "Add an AI spec: this feature uses AI"}</button>
            {ai.on && <div className="prd-ai">
              <p className="tk-help"><b>{ac.score} of 100</b> complete{ac.ready ? ", ready for an agent team" : ""}. {ac.parts.filter((p) => !p.ok).map((p) => p.label.toLowerCase()).join(", ").replace(/^./, (c) => c.toUpperCase())}{ac.ready ? "" : " still to add."}</p>
              <div className="iv-acts">
                <button type="button" className="btn primary" onClick={() => setAiAsk({ i: Math.max(0, AI_FIELDS.findIndex((f) => !f.optional && !String(ai[f.id] ?? "").trim())) })}>{ac.score ? "Go through the AI questions" : "Answer the AI questions, one at a time"}</button>
                <button type="button" className="btn" onClick={() => copy(JSON.stringify(aiJSON(ai, it ? it.name : "", d.goal), null, 2), flash, "Copied the AI spec as JSON for the agent team builder")}>Copy as JSON</button>
              </div>
              <ul className="gd-answers">
                {AI_FIELDS.map((f, i) => <li key={f.id}><span>{f.label}</span><b>{String(ai[f.id] ?? "").trim() === "" ? "Not set" : f.type === "list" ? String(ai[f.id]).split(/\n+/).filter(Boolean).join("; ") : shown(f, f.type === "pct" ? frac(ai[f.id]) : ai[f.id])}</b><button type="button" className="btn gd-chg" aria-label={`Change: ${f.label}`} onClick={() => setAiAsk({ i, one: true })}>Change</button></li>)}
              </ul>
            </div>}
            <Modal open={!!af && !aiAsk?.shut} onClose={() => setAiAsk((q) => (q ? { ...q, shut: true } : q))} step={aiAsk ? aiAsk.i : ""}
              kicker={af ? `AI spec · ${aiAsk.one ? af.label : `question ${aiAsk.i + 1} of ${AI_FIELDS.length}`}` : ""} title={af ? af.ask : ""}
              foot={af && (aiAsk.one ? <button type="button" className="btn primary" onClick={() => setAiAsk((q) => ({ ...q, shut: true }))}>Done</button> : <>
                <button type="button" className="btn" disabled={!aiAsk.i} onClick={() => setAiAsk((q) => ({ ...q, i: q.i - 1 }))}>Back</button>
                {aiAsk.i < AI_FIELDS.length - 1 ? <button type="button" className="btn primary" onClick={() => setAiAsk((q) => ({ ...q, i: q.i + 1 }))}>Next</button> : <button type="button" className="btn primary" onClick={() => setAiAsk((q) => ({ ...q, shut: true }))}>Done</button>}
              </>)}>
              {af && <div className="iv-step">
                <dl className="iv-coach"><div><dt>What it means</dt><dd>{af.help}</dd></div><div><dt>How it's used</dt><dd>{af.why}</dd></div></dl>
                <Answer f={af} value={ai[af.id]} set={(v) => setAi({ [af.id]: v })} />
                <p className="gd-live" role="status">AI spec: {ac.score} of 100{ac.ready ? ", ready for an agent team" : ""}</p>
              </div>}
            </Modal>
          </section>
      </>)}
    </div>
  );
}

mount(App);
