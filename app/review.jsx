// Product review brief: a one-page pre-read for a leadership review with the decision, options,
// recommendation, risks and what you need from the room. Sends the decision to the decision log.
import React, { useMemo } from "react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { useToast, copy, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { DKEY, validD, SAMPLE as DSAMPLE } from "./lib/decision-model.js";
import { RVKEY, validRV, SAMPLE, RISK, analyze, toDecision } from "./lib/review-model.js";
export { SAMPLE, analyze };

const VTONE = { "Ready to send": "var(--accent)", "Almost ready": "var(--blue)", "Needs work": "var(--orange)" };
const RHEX = { Low: C.good, Medium: C.b, High: C.warn };
const nice = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "");

export function briefText(b, a = analyze(b)) {
  const rec = a.rec;
  return [`# ${b.title}`, "", `**Decision needed:** ${b.question}`, b.decideBy ? `**Decide by:** ${nice(b.decideBy)}` : "", b.audience ? `**In the room:** ${b.audience}` : "", "",
    rec ? `**Recommendation:** ${rec.name}. ${b.why}` : "", "", "## Context", "", b.context, "",
    ...(b.facts.length ? ["## Key facts", "", ...b.facts.map((f) => `- ${f.label}: ${f.value}`), ""] : []),
    "## Options", "", ...a.options.flatMap((o, i) => [`${i + 1}. **${o.name}**${o.isRec ? " (recommended)" : ""}: ${o.summary}`, `   - For: ${o.pros || "-"}`, `   - Against: ${o.cons || "-"}`, (o.score === "" ? "   - Not rated yet" : `   - Impact ${o.impact} of 5, effort ${o.effort} of 5, ${String(o.risk).toLowerCase()} risk`)]), "",
    ...(b.risks.length ? ["## Risks and plans", "", ...b.risks.map((r) => `- ${r.text}. Plan: ${r.plan || "not set"}`), ""] : []),
    "## What we need from the room", "", ...b.needs.map((n) => `- ${n.text}`), "", ...(b.out ? [`**Not in this review:** ${b.out}`, ""] : [])].filter((x, i, arr) => !(x === "" && arr[i - 1] === "")).join("\n").trim();
}
function markdown(b, a) { return briefText(b, a) + `\n\n${a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`).join("\n")}`; }
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["option", "recommended", "impact", "effort", "risk", "score", "for", "against"], ...a.options.map((o) => [q(o.name), o.isRec ? "yes" : "no", o.impact, o.effort, o.risk, o.score, q(o.pros), q(o.cons)])].map((x) => x.join(",")).join("\n");
}
export function report(b, a = analyze(b)) {
  const body = stats([["Decide by", nice(b.decideBy) || "Not set", b.decideBy ? undefined : "warn"], ["Options", String(a.options.length)], ["Recommendation", a.rec?.name || "None yet", a.rec ? "good" : "warn"], ["Brief checks", `${a.passed} of ${a.checks.length}`, a.passed === a.checks.length ? "good" : "warn"]]) +
    `<div class="callout"><p><b>${esc(b.question)}</b></p>${a.rec ? `<p>We recommend <b>${esc(a.rec.name)}</b>. ${esc(b.why)}</p>` : ""}</div>` +
    `<h2>Context</h2><p>${esc(b.context)}</p>` + (b.facts.length ? table(["Fact", "Value"], b.facts.map((f) => [esc(f.label), `<b>${esc(f.value)}</b>`])) : "") +
    `<h2>Options</h2>` + table(["Option", "For", "Against", "Risk"], a.options.map((o) => [`<b>${esc(o.name)}</b>${o.isRec ? ` <span style="color:${C.good}">· recommended</span>` : ""}<br><small>${esc(o.summary)}</small>`, esc(o.pros), esc(o.cons), `<span style="color:${RHEX[o.risk] || C.mute}">${esc(o.risk)}</span>`])) +
    bars(a.options.map((o) => ({ label: o.name, sub: o.score === "" ? "Not rated yet" : `Impact ${o.impact} · effort ${o.effort} · ${String(o.risk).toLowerCase()} risk`, value: o.score, color: o.isRec ? C.a : C.a3 })), { max: 100, label: "Option read from impact, effort and risk" }) +
    legend([[C.a, "Recommended"], [C.a3, "Other options"]]) + `<p><small>A rough read from the brief's own ratings: impact counts half, ease a quarter and low risk a quarter. The recommendation rests on the reasoning above, not this number.</small></p>` +
    (b.risks.length ? `<h2>Risks and plans</h2>` + table(["Risk", "Plan"], b.risks.map((r) => [esc(r.text), esc(r.plan || "Not set")])) : "") +
    `<h2>What we need from the room</h2><ul>${b.needs.map((n) => `<li><b>${esc(n.text)}</b></li>`).join("")}</ul>` + (b.out ? `<p><small><b>Not in this review:</b> ${esc(b.out)}</small></p>` : "");
  return reportHTML({ title: b.title, kicker: `Product review pre-read${b.meeting ? ` · ${nice(b.meeting)}` : ""}`, body,
    summary: a.rec ? `Decision needed${b.decideBy ? ` by ${nice(b.decideBy)}` : ""}: ${b.question} We recommend ${a.rec.name}.` : `Decision needed: ${b.question}` });
}

function Rows({ items, onChange, fields, addLabel }) {
  const set = (id, patch) => onChange(items.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  return <div className="up-lines">
    {items.map((x) => <div key={x.id} className="up-line">{fields.map(([k, label, ph]) => <Text key={k} label={label} placeholder={ph} value={x[k] || ""} onChange={(v) => set(x.id, { [k]: v })} />)}
      <button type="button" className="tk-remove" onClick={() => onChange(items.filter((y) => y.id !== x.id))}>Remove</button></div>)}
    <button type="button" className="btn ghost dl-btn" onClick={() => onChange([...items, Object.fromEntries([["id", uid()], ...fields.map(([k]) => [k, ""])])])}>{addLabel}</button>
  </div>;
}

function App() {
  const [b, setB] = useSlice(RVKEY, SAMPLE, validRV);
  const [flash, toast] = useToast();
  const a = useMemo(() => analyze(b), [b]);
  const set = (k) => (v) => setB((x) => ({ ...x, [k]: v }));
  const upO = (id, patch) => setB((x) => ({ ...x, options: x.options.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
  const send = () => {
    let fresh = false;
    updateOther(DKEY, DSAMPLE, (d) => {
      const at = d.items.findIndex((i) => i.reviewId === (b.id || "review"));
      const next = toDecision(b, at >= 0 ? d.items[at].id : uid());
      if (at >= 0) { const items = [...d.items]; items[at] = { ...items[at], ...next, status: items[at].status, owner: items[at].owner, outcome: items[at].outcome }; return { ...d, items }; }
      fresh = true; return { ...d, items: [next, ...d.items] };
    }, validD);
    flash(fresh ? "Added to the decision log as proposed" : "Updated it in the decision log");
  };

  return (
    <div className="tk tk-grow">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => copy(briefText(b, a), flash, "Copied the brief")}>Copy the brief</button>
          <ExportMenu flash={flash} name="review-brief" report={() => report(b, a)} markdown={() => markdown(b, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your brief with the sample?")) setB(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">decision<Tip term="pre-read">A short brief the room reads before the meeting, so the time goes on the decision instead of catching up.</Tip></span></span></h2>
          <div className="ex-form">
            <Field wide label="The question" hint="Write it so the room can answer yes, no or pick one"><Text area rows={2} label="The question" value={b.question} onChange={set("question")} /></Field>
            <Field label="Review date"><input type="date" className="tk-text" aria-label="Review date" value={b.meeting || ""} onChange={(e) => set("meeting")(e.target.value)} /></Field>
            <Field label="Decide by"><input type="date" className="tk-text" aria-label="Decide by" value={b.decideBy || ""} onChange={(e) => set("decideBy")(e.target.value)} /></Field>
            <Field label="In the room" hint="Who decides and who advises"><Text label="In the room" value={b.audience} onChange={set("audience")} /></Field>
            <Field label="Can it be undone?"><Sel label="Can it be undone?" value={b.door} opts={[["two", "Easy to undo"], ["one", "Hard to undo"]]} onChange={set("door")} /></Field>
            <Field wide label="Context" hint="What the room needs to know, in a few sentences"><Text area rows={4} label="Context" value={b.context} onChange={set("context")} /></Field>
          </div>
          <span className="label">Key facts</span>
          <Rows items={b.facts} onChange={set("facts")} fields={[["label", "Fact", "What you measured or know"], ["value", "Value", "The number or answer"]]} addLabel="Add a fact" />
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Ready to send?</span></h2>
          <div className="pa-top"><div><b style={{ color: VTONE[a.verdict] }}>{a.verdict}</b><small> · {a.passed} of {a.checks.length} checks pass</small></div></div>
          <Checks list={a.checks} />
          {a.recDiffers && <p className="tk-help es-ask">Your ratings favor {a.best.name}. Say in the recommendation why you'd still pick {a.rec.name}, since the room will ask.</p>}
          <div className="ps-acts">
            <button type="button" className="btn primary" disabled={!String(b.question || "").trim() || a.options.length < 2} onClick={send}>Send to the decision log</button>
            <button type="button" className="btn" onClick={() => copy(briefText(b, a), flash, "Copied the brief")}>Copy</button>
          </div>
          <p className="tk-help">Logs it as a proposed decision with these options, so you can record the outcome after the review. <a href="/toolkit/decisions">Open the decision log&nbsp;→</a></p>
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Options<Tip term="options">Two to four real choices, including what happens if you wait. Each needs an honest downside, or the room won't trust the comparison.</Tip></span></span></h2>
        <ul className="rv-opts">
          {a.options.map((o) => (
            <li key={o.id} className={o.isRec ? "rec" : ""}>
              <div className="rv-top"><Text label="Option" value={o.name} onChange={(v) => upO(o.id, { name: v })} />
                <button type="button" className={"btn" + (o.isRec ? " primary" : "")} aria-pressed={o.isRec} onClick={() => setB((x) => ({ ...x, rec: o.id }))}>{o.isRec ? "Recommended" : "Recommend"}</button></div>
              <Field wide label="What it means"><Text label="What it means" value={o.summary} onChange={(v) => upO(o.id, { summary: v })} /></Field>
              <div className="rv-pc">
                <Field label="For"><Text area rows={2} label="For" value={o.pros} onChange={(v) => upO(o.id, { pros: v })} /></Field>
                <Field label="Against"><Text area rows={2} label="Against" value={o.cons} onChange={(v) => upO(o.id, { cons: v })} /></Field>
              </div>
              <div className="rv-rate">
                <div className="tk-field"><span>Impact</span><Dots label={`Impact of ${o.name}`} value={o.impact === "" ? 0 : +o.impact || 1} onChange={(v) => upO(o.id, { impact: v })} /></div>
                <div className="tk-field"><span>Effort</span><Dots label={`Effort of ${o.name}`} value={o.effort === "" ? 0 : +o.effort || 1} onChange={(v) => upO(o.id, { effort: v })} /></div>
                <Field label="Risk"><Sel label={`Risk of ${o.name}`} value={o.risk} opts={RISK} onChange={(v) => upO(o.id, { risk: v })} /></Field>
                <div className="tk-calc"><span>{o.score === "" ? "Rate it to see its read" : <>Read <b>{o.score}</b> of 100</>}</span></div>
              </div>
              <button type="button" className="tk-remove" onClick={() => setB((x) => ({ ...x, options: x.options.filter((y) => y.id !== o.id), rec: x.rec === o.id ? "" : x.rec }))}>Remove this option</button>
            </li>))}
        </ul>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => setB((x) => ({ ...x, options: [...x.options, { id: uid(), name: "New option", summary: "", pros: "", cons: "", impact: "", effort: "", risk: "" }] }))}>Add an option</button></div>
        <Field wide label="Why this one" hint="One or two sentences the room can push back on"><Text area rows={2} label="Why this one" value={b.why} onChange={set("why")} /></Field>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Risks and what you need</span></h2>
        <span className="label">Risks and plans</span>
        <Rows items={b.risks} onChange={set("risks")} fields={[["text", "Risk", "What could go wrong"], ["plan", "Plan", "What you'll do about it"]]} addLabel="Add a risk" />
        <span className="label">What you need from the room</span>
        <Rows items={b.needs} onChange={set("needs")} fields={[["text", "Need", "A yes, a budget, people or time"]]} addLabel="Add a need" />
        <Field wide label="Not in this review" hint="Topics you'll take elsewhere, so the room stays on the decision. Optional"><Text label="Not in this review" value={b.out} onChange={set("out")} /></Field>
      </div>

      <details className="tk-how">
        <summary>How the brief works</summary>
        <p>A review goes well when the room reads one page that asks one clear question, shows real options with honest downsides, makes a recommendation, and ends with exactly what you need. The checks look for each of those, and for a page short enough to read in a few minutes.</p>
        <p>Each option gets a rough read out of 100 from your own ratings: impact counts half, how easy it is a quarter and how safe it is a quarter. If your recommendation isn't the option your ratings favor, the tool asks you to explain why, because the room will.</p>
        <p>Send to the decision log adds the question as a proposed decision, with these options scored on impact, ease and low risk, so you can record what the room chose and check later whether it was right.</p>
      </details>
    </div>
  );
}

mount(App);
