// Stakeholder update: a monthly note for investors or leadership with the headline, wins and misses,
// metrics against last period and target, risks, decisions needed and asks, as a one-pager or email text.
import React, { useMemo } from "react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { useToast, copy, Num, Text, Sel, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { KKEY, validK, KSAMPLE } from "./lib/kpi-model.js";
import { TKEY, validT, SAMPLE as TSAMPLE, analyze as teamAnalyze } from "./lib/agentteam-model.js";
import { UKEY, validU, SAMPLE, AUDIENCE, OVERALL, LEVEL, analyze, pullKpi, pullDecisions, emailText } from "./lib/update-model.js";
import { DKEY, validD, SAMPLE as DSAMPLE } from "./lib/decision-model.js";
export { SAMPLE, analyze };

const TONE = { "On track": "var(--accent)", "At risk": "var(--blue)", "Off track": "var(--orange)" };
const HEX = { "On track": C.good, "At risk": C.b, "Off track": C.warn };
const LV = { Low: C.mute, Medium: C.b, High: C.warn };
const n1 = (v) => (v === "" || v == null || !Number.isFinite(+v) ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: 1 }));
const u8 = (m, v) => `${n1(v)}${m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : ""}`;
const sign = (d) => (d > 0 ? "+" : "") + n1(d);

function markdown(u, a) {
  return `# ${u.title}\n\n` + emailText(u, a).replace(/^Subject: .*\n\n/, "").replace(/^(What went well|What didn't|Numbers|Risks|Decisions coming up|How you can help|Next month)$/gm, "## $1") +
    `\n\n${a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`).join("\n")}`;
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["metric", "unit", "better_when", "last_period", "now", "target", "change", "note"], ...a.metrics.map((m) => [q(m.name), q(m.unit), m.dir === "down" ? "lower" : "higher", m.prev, m.current, m.target, m.delta ?? "", q(m.note)])].map((x) => x.join(",")).join("\n");
}
export function report(u, a = analyze(u)) {
  const li = (arr, f) => `<ul>${arr.filter((x) => String(x.text || "").trim()).map((x) => `<li>${f(x)}</li>`).join("")}</ul>`;
  const body = stats([["Overall", u.overall, u.overall === "On track" ? "good" : "warn"], ["Metrics moving the right way", `${a.moved} of ${a.metrics.length}`, a.slipped ? "warn" : "good"], ["Asks", String(u.asks.length)], ["Decisions needed", String(u.decisions.length)]]) +
    `<div class="callout"><p><b>${esc(u.headline)}</b></p></div>` +
    (a.metrics.length ? `<h2>Numbers, toward target</h2>` + bars(a.metrics.map((m) => ({ label: m.name, sub: `${u8(m, m.prev)} → ${u8(m, m.current)}, target ${u8(m, m.target)}`, value: m.hit ? 100 : Math.round((m.share ?? 0) * 100), color: m.hit ? C.good : m.better === false ? C.warn : C.a, shown: m.hit ? "Hit" : m.share == null ? "–" : `${Math.round(m.share * 100)}%` })), { max: 100, label: "Progress from last period toward target" }) +
      legend([[C.a, "Moving toward target"], [C.good, "Target hit"], [C.warn, "Moved the wrong way"]]) +
      `<p><small>Each bar shows how much of the gap between last period and the target this period closed.</small></p>` +
      table(["Metric", "Last period", "Now", "Change", "Target"], a.metrics.map((m) => [esc(m.name) + (m.note ? `<br><small>${esc(m.note)}</small>` : ""), u8(m, m.prev), `<b>${u8(m, m.current)}</b>`, m.delta == null ? "–" : `<span style="color:${m.better === false ? C.warn : m.better ? C.good : C.mute}">${sign(m.delta)}</span>`, u8(m, m.target)])) : "") +
    `<h2>What went well</h2>${li(u.wins, (x) => esc(x.text))}<h2>What didn't</h2>${li(u.misses, (x) => esc(x.text))}` +
    (u.risks.length ? `<h2>Risks</h2>` + table(["Risk", "Level", "Plan"], u.risks.map((r) => [esc(r.text), `<span style="color:${LV[r.level]}">${esc(r.level)}</span>`, esc(r.plan || "")])) : "") +
    (u.decisions.length ? `<h2>Decisions coming up</h2>${li(u.decisions, (x) => `${esc(x.text)}${x.by ? `, <b>${esc(x.by)}</b> decides` : ""}${x.due ? ` by ${esc(x.due)}` : ""}`)}` : "") +
    (u.asks.length ? `<h2>How you can help</h2>${li(u.asks, (x) => `<b>${esc(x.text)}</b>${x.who ? ` (${esc(x.who)})` : ""}`)}` : "") +
    (u.next.length ? `<h2>Next month</h2>${li(u.next, (x) => esc(x.text))}` : "");
  return reportHTML({ title: u.title, kicker: `${u.period ? u.period + " " : ""}update for ${String(u.audience || "stakeholders").toLowerCase()}`, body, summary: `${u.overall}. ${u.headline}` });
}

// A short editable list: text plus optional extra fields.
function Lines({ items, onChange, label, placeholder, extra, addLabel }) {
  const set = (id, patch) => onChange(items.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  return <div className="up-lines">
    {items.map((x) => (
      <div key={x.id} className="up-line">
        <Text label={label} placeholder={placeholder} value={x.text} onChange={(v) => set(x.id, { text: v })} />
        {extra && extra(x, (patch) => set(x.id, patch))}
        <button type="button" className="tk-remove" aria-label={`Remove: ${x.text || label}`} onClick={() => onChange(items.filter((y) => y.id !== x.id))}>Remove</button>
      </div>))}
    <button type="button" className="btn ghost dl-btn" onClick={() => onChange([...items, { id: uid(), text: "" }])}>{addLabel}</button>
  </div>;
}

function App() {
  const [u, setU] = useSlice(UKEY, SAMPLE, validU);
  const kpi = useOther(KKEY, KSAMPLE, validK);
  const [flash, toast] = useToast();
  const a = useMemo(() => analyze(u), [u]);
  const set = (k) => (v) => setU((x) => ({ ...x, [k]: v }));
  const upM = (id, patch) => setU((x) => ({ ...x, metrics: x.metrics.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  const team = useOther(TKEY, TSAMPLE, validT);
  // The agent team builder's time-saved estimate as a metric, labeled as an estimate.
  const pullAi = () => {
    const c = teamAnalyze(team).cost, hrs = Math.round(c.hours);
    setU((x) => { const i = x.metrics.findIndex((m) => m.aiKey); const m = { aiKey: true, name: "Hours saved by AI agents a month (estimate)", unit: "", dir: "up", current: hrs, note: `Estimate from the agent team builder, worth about $${Math.round(c.value).toLocaleString("en-US")} after $${Math.round(c.total)} of AI cost` };
      if (i >= 0) { const ms = [...x.metrics]; ms[i] = { ...ms[i], prev: ms[i].current, ...m }; return { ...x, metrics: ms }; }
      return { ...x, metrics: [...x.metrics, { id: uid(), prev: "", target: "", ...m }] }; });
    flash(`Added about ${hrs} hours saved a month, as an estimate`);
  };
  const pull = () => {
    const { added } = pullKpi(u, kpi);
    setU((x) => pullKpi(x, kpi).u);
    flash(added ? `Added ${added} metric${added > 1 ? "s" : ""} from the KPI dashboard and refreshed the rest` : "Refreshed the numbers from the KPI dashboard");
  };
  const decs = useOther(DKEY, DSAMPLE, validD);
  const pullDec = () => {
    const { added, dropped } = pullDecisions(u, decs);
    setU((x) => pullDecisions(x, decs).u);
    flash([added ? `Added ${added} open decision${added > 1 ? "s" : ""} from the decision log` : "No new open decisions in the decision log", dropped ? `took off ${dropped} the log shows as made` : ""].filter(Boolean).join(", and "));
  };

  return (
    <div className="tk tk-grow">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={u.title} onChange={(e) => setU({ ...u, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull from the KPI dashboard</button>
          <button type="button" className="btn" onClick={() => copy(emailText(u, a), flash, "Copied as email text")}>Copy as email</button>
          <ExportMenu flash={flash} name="stakeholder-update" report={() => report(u, a)} markdown={() => markdown(u, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your update with the sample?")) setU(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">update<Tip term="headline">The one sentence a busy reader could stop after. Lead with it, then back it up.</Tip></span></span></h2>
          <div className="ex-form">
            <Field label="Month or period"><Text label="Month or period" value={u.period} onChange={set("period")} /></Field>
            <Field label="Who it's for"><Sel label="Who it's for" value={u.audience} opts={AUDIENCE} onChange={set("audience")} /></Field>
            <Field label="Overall"><Sel label="Overall" value={u.overall} opts={OVERALL} onChange={set("overall")} /></Field>
            <Field label="Sign-off" hint="Your name, added to the email. Optional"><Text label="Sign-off" value={u.sender} onChange={set("sender")} /></Field>
            <Field wide label="Headline" hint="One sentence: where things stand and the biggest news"><Text area rows={2} label="Headline" value={u.headline} onChange={set("headline")} /></Field>
          </div>
          <span className="label">What went well</span>
          <Lines items={u.wins} onChange={set("wins")} label="Win" placeholder="A result, not an activity" addLabel="Add a win" />
          <span className="label">What didn't</span>
          <Lines items={u.misses} onChange={set("misses")} label="Miss" placeholder="What slipped, and what you're doing about it" addLabel="Add a miss" />
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Ready to <span className="tip-wrap">send?<Tip term="good update">Readers trust an update that leads with the point, shows the numbers moving, admits what went wrong and makes it easy to help.</Tip></span></span></h2>
          <div className="pa-top"><div><b style={{ color: TONE[u.overall] }}>{u.overall}</b><small> · {a.passed} of {a.checks.length} checks pass</small></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts"><button type="button" className="btn primary" onClick={() => copy(emailText(u, a), flash, "Copied as email text")}>Copy as email</button></div>
          <p className="tk-help">Plain text with a subject line, ready to paste into your email. Export it as a one-page report too.</p>
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Numbers<Tip term="last period">The same metric at the end of the last update. With both, readers see the direction, not just a number.</Tip></span></span></h2>
        <ul className="up-mets">
          {a.metrics.map((m) => (
            <li key={m.id}>
              <div className="up-mhead">
                <Text label="Metric" value={m.name} onChange={(v) => upM(m.id, { name: v })} />
                <span className="up-delta" style={{ "--c": m.hit ? "var(--accent)" : m.better === false ? "var(--orange)" : m.better ? "var(--accent)" : "var(--muted)" }}>{m.hit ? "Target hit" : m.delta == null ? "No trend yet" : `${sign(m.delta)} since last`}</span>
              </div>
              <div className="up-nums">
                <label><small>Last period</small><Num label={`${m.name} last period`} value={m.prev} onChange={(v) => upM(m.id, { prev: v })} /></label>
                <label><small>Now</small><Num label={`${m.name} now`} value={m.current} onChange={(v) => upM(m.id, { current: v })} /></label>
                <label><small>Target</small><Num label={`${m.name} target`} value={m.target} onChange={(v) => upM(m.id, { target: v })} /></label>
              </div>
              <span className="sc-meter up-meter" aria-hidden="true"><i style={{ width: `${m.hit ? 100 : Math.round((m.share ?? 0) * 100)}%`, background: m.hit ? "var(--accent)" : m.better === false ? "var(--orange)" : "var(--accent)" }} /></span>
              <details className="tk-more up-more" open={!!m.note}><summary>More <small>{m.unit ? `In ${m.unit}, ` : ""}{m.dir === "down" ? "lower is better" : "higher is better"}{m.note ? ", with a note" : ""}</small></summary>
                <div className="up-nums">
                  <label><small>Unit</small><Text label={`${m.name} unit`} value={m.unit} onChange={(v) => upM(m.id, { unit: v })} /></label>
                  <label><small>Better when</small><Sel label={`${m.name} better when`} value={m.dir} opts={[["up", "Higher"], ["down", "Lower"]]} onChange={(v) => upM(m.id, { dir: v })} /></label>
                </div>
                <Text label={`${m.name} note`} placeholder="A line of context, if the number needs it" value={m.note} onChange={(v) => upM(m.id, { note: v })} />
                <button type="button" className="tk-remove" onClick={() => setU((x) => ({ ...x, metrics: x.metrics.filter((y) => y.id !== m.id) }))}>Remove this metric</button>
              </details>
            </li>
          ))}
        </ul>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={pullAi}>Add AI time saved</button><button type="button" className="btn ghost dl-btn" onClick={() => setU((x) => ({ ...x, metrics: [...x.metrics, { id: uid(), name: "New metric", unit: "", dir: "up", prev: "", current: "", target: "", note: "" }] }))}>Add a metric</button></div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Risks, decisions and <span className="tip-wrap">asks<Tip term="ask">A specific way readers can help, like an introduction or a hire. Investors and leaders usually want to help and need to be told how.</Tip></span></span></h2>
        <span className="label">Risks</span>
        <Lines items={u.risks} onChange={set("risks")} label="Risk" placeholder="What could go wrong" addLabel="Add a risk"
          extra={(x, p) => <><Sel label="Risk level" value={x.level || "Medium"} opts={LEVEL} onChange={(v) => p({ level: v })} /><Text label="Plan" placeholder="What you'll do about it" value={x.plan || ""} onChange={(v) => p({ plan: v })} /></>} />
        <span className="label">Decisions coming up</span>
        <Lines items={u.decisions} onChange={set("decisions")} label="Decision" placeholder="The question being decided" addLabel="Add a decision"
          extra={(x, p) => <><Text label="Who decides" placeholder="Who decides" value={x.by || ""} onChange={(v) => p({ by: v })} /><input type="date" className="tk-text" aria-label="Decide by" value={x.due || ""} onChange={(e) => p({ due: e.target.value })} /></>} />
        <div className="dl-adds up-pull"><button type="button" className="btn ghost dl-btn" onClick={pullDec}>Pull from the decision log</button></div>
        <span className="label">How readers can help</span>
        <Lines items={u.asks} onChange={set("asks")} label="Ask" placeholder="What you need, specifically" addLabel="Add an ask"
          extra={(x, p) => <Text label="Who could help" placeholder="Who could help" value={x.who || ""} onChange={(v) => p({ who: v })} />} />
        <span className="label">Next month</span>
        <Lines items={u.next} onChange={set("next")} label="Next" placeholder="What you'll focus on" addLabel="Add a focus" />
      </div>

      <details className="tk-how">
        <summary>How the update works</summary>
        <p>A good update leads with one headline, shows a few numbers against last period and the target, says what went well and what didn't, and ends with specific asks. Readers skim, so the checks keep it short and push for the parts people skip: the misses and the asks.</p>
        <p>Each metric's bar shows how much of the gap between last period and the target this period closed. Pull from the KPI dashboard adds its metrics, using the second-to-last point in each history as last period, and refreshes the current number and target of metrics already pulled. Pull from the decision log brings in every decision the decision log still lists as proposed, with its owner, and takes off any you pulled before that the log now shows as made.</p>
        <p>Copy as email gives plain text with a subject line. The report export is the same update as a one-page summary with charts.</p>
      </details>
    </div>
  );
}

mount(App);
