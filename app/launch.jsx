// Launch checklist: what has to be done before a release, who owns it and by when, a go or no-go
// read from the blockers, and a rollout that grows in steps with a reason to stop at each one.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, ExportMenu, mount, Tip, Count, Gauge, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, meter, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP } from "./lib/initiatives.js";
import { KKEY, KSAMPLE, validK } from "./lib/kpi-model.js";
import { RKEY, SAMPLE as RSAMPLE, validRisk, analyze as riskOf } from "./lib/risk-model.js";
import { DKEY, SAMPLE as DSAMPLE, validD } from "./lib/decision-model.js";
import { EKEY, SAMPLE as ESAMPLE, validE, gate as evalGate } from "./lib/eval-model.js";
import { RKEY as RAKEY, SAMPLE as RASAMPLE, validRA, gate as raiGate } from "./lib/rai-model.js";
import { LKEY, validL, SAMPLE, AREAS, STATUS, STANDARD, VERDICT, analyze, daysUntil, inDays } from "./lib/launch-model.js";
import { phrase } from "./lib/words.js";
export { SAMPLE };

const when = (d) => (d ? new Date(d + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "No date");
const statusName = (i) => STATUS.find((t) => t[0] === i.status)?.[1] || i.status;
const TONE = { todo: "var(--muted)", doing: "var(--blue)", done: "var(--accent)", na: "var(--muted)" };
const NEXT = { todo: "doing", doing: "done", done: "todo", na: "todo" };
const leftText = (n) => (n == null ? "No launch date" : n > 1 ? `${n} days to launch` : n === 1 ? "Launch is tomorrow" : n === 0 ? "Launch is today" : `Launch was ${-n} day${n === -1 ? "" : "s"} ago`);
// The risk behind a blocker: its level, who owns it and when they look at it next.
const riskText = (r) => `${r.band === "Not rated" ? "Risk not rated" : `${r.band} risk`} · ${r.owner ? `owner ${r.owner}` : "no owner yet"} · ${r.review ? `next review ${when(r.review)}${r.overdue ? ", overdue" : ""}` : "no review date yet"}`;
const dueText = (i) => {
  if (!i.due) return "No due date";
  const n = daysUntil(i.due);
  if (i.late) return `Late by ${-n} day${n === -1 ? "" : "s"}`;
  return `Due ${when(i.due)}`;
};

function markdown(s, a, kpi) {
  const m = (id) => kpi.metrics.find((x) => x.id === id)?.name;
  return [`# ${s.title}`, "", `Launch: ${s.launch ? when(s.launch) : "not set"} · ${VERDICT[a.verdict][0]} · ${fmt(a.ready)}% ready`, m(s.metricId) ? `Success metric: ${m(s.metricId)}` : "", m(s.guardId) ? `Guardrail: ${m(s.guardId)}` : "", "",
    ...a.areas.flatMap((g) => [`## ${g.area}`, ...a.items.filter((i) => i.area === g.area).map((i) => `- [${i.status === "done" ? "x" : " "}] ${i.name}${i.blocker ? " (blocker)" : ""} · ${i.owner || "No owner"} · ${statusName(i)}${i.due ? ` · ${i.late ? "late, " : ""}due ${when(i.due)}` : ""}`), ""]),
    "## Rollout", ...a.stages.map((g) => `- ${g.name}: ${fmt(g.share)}% from ${when(g.start)}${g.stop ? `. Stop if: ${g.stop}` : ""}`), "",
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].filter((l) => l !== "").join("\n").replace(/\n(#)/g, "\n\n$1");
}
function csv(s, a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["area", "item", "blocker", "owner", "due", "status", "late", "note"], ...a.items.map((i) => [q(i.area), q(i.name), i.blocker ? "yes" : "no", q(i.owner), i.due || "", i.status, i.late ? "yes" : "", q(i.note)])].map((r) => r.join(",")).join("\n");
}
export function report(s, kpi = KSAMPLE(), a = analyze(s, RSAMPLE().items)) {
  const v = VERDICT[a.verdict];
  const body = stats([["Readiness", `${fmt(a.ready)}%`], ["Open blockers", String(a.blockers.length), a.blockers.length ? "warn" : "good"], ["Late items", String(a.late.length), a.late.length ? "warn" : ""], ["Launch", s.launch ? when(s.launch) : "Not set"]]) +
    `<p><b style="color:${v[2] === "good" ? C.good : C.warn}">${esc(v[0])}.</b> ${esc(v[1])}</p>` +
    `<h2>By area</h2>` + table(["Area", "Done", "", "Open blockers"], a.areas.map((g) => [esc(g.area), `${g.done} of ${g.n}`, meter((g.done / g.n) * 100, { color: g.blockers ? C.o : C.a }), g.blockers ? `<span style="color:${C.o}">${g.blockers}</span>` : "0"])) +
    legend([[C.a, "No open blockers"], [C.o, "Blockers still open"]]) +
    (a.blockers.length ? `<h2>Open blockers</h2>` + table(["Item", "Owner", "Due", "Status"], a.blockers.map((i) => [esc(i.name) + (i.risk ? `<br><small style="color:${i.risk.overdue ? C.o : C.mute}">${esc(riskText(i.risk))}</small>` : ""), esc(i.owner || "No owner"), i.late ? `<span style="color:${C.o}">${esc(dueText(i))}</span>` : esc(dueText(i)), esc(statusName(i))])) : "") +
    `<h2>The checklist</h2>` + table(["Area", "Item", "Owner", "Due", "Status"], a.items.map((i) => [esc(i.area), esc(i.name) + (i.blocker ? " <b>· blocker</b>" : ""), esc(i.owner), esc(i.due ? when(i.due) : ""), esc(statusName(i))])) +
    `<h2>Rollout</h2>` + table(["Step", "Share", "", "From", "Stop if"], a.stages.map((g) => [esc(g.name), `${fmt(g.share)}%`, meter(+g.share || 0, { color: C.b }), esc(when(g.start)), esc(g.stop || "")])) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "Launch checklist", body,
    summary: `${v[0]}: ${fmt(a.ready)}% ready, ${a.blockers.length} blocker${a.blockers.length === 1 ? "" : "s"} open${a.late.length ? `, ${a.late.length} item${a.late.length === 1 ? "" : "s"} late` : ""}. ${leftText(a.left)}.` });
}

function App() {
  const [s, setS] = useSlice(LKEY, SAMPLE, validL);
  const kpi = useOther(KKEY, KSAMPLE, validK);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const risks = useOther(RKEY, RSAMPLE, validRisk);
  const decs = useOther(DKEY, DSAMPLE, validD);
  const evals = useOther(EKEY, ESAMPLE, validE);
  const rai = useOther(RAKEY, RASAMPLE, validRA);
  const g = useMemo(() => evalGate(evals), [evals]);
  const rg = useMemo(() => raiGate(rai), [rai]);
  // Gate items take their status from their tool: the AI eval gate is done once the scorecard says ship, the
  // responsible AI gate once every feature in the audit passes.
  const synced = useMemo(() => ({ ...s, items: s.items.map((i) => (i.gate === "evals" ? { ...i, status: g.done ? "done" : "doing" } : i.gate === "rai" ? { ...i, status: rg.done ? "done" : "doing" } : i)) }), [s, g.done, rg.done]);
  const a = useMemo(() => analyze(synced, risks.items), [synced, risks]);
  const hasGate = s.items.some((i) => i.gate === "evals");
  const hasRai = s.items.some((i) => i.gate === "rai");
  const addRai = () => {
    if (hasRai) return flash("The responsible AI gate is already on the list");
    setS((x) => ({ ...x, items: [...x.items, { id: uid(), gate: "rai", area: "Quality", name: "Responsible AI audit passes", owner: "Product", due: x.launch || "", status: "doing", blocker: true, note: "" }] }));
    flash("Added the responsible AI gate");
  };
  const addGate = () => {
    if (hasGate) return flash("The AI eval gate is already on the list");
    setS((x) => ({ ...x, items: [...x.items, { id: uid(), gate: "evals", area: "Quality", name: "AI evals meet the launch bar", owner: "Product", due: x.launch || "", status: "doing", blocker: true, note: "" }] }));
    flash("Added the AI eval gate");
  };
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((v) => ({ ...v, items: v.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const upG = (id, patch) => setS((v) => ({ ...v, stages: v.stages.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));
  const v = VERDICT[a.verdict];
  const pass = a.checks.filter((c) => c[1]).length;
  const add = (area = "Product") => { const id = uid(); setS((x) => ({ ...x, items: [...x.items, { id, area, name: "New item", owner: "", due: x.launch || "", status: "todo", blocker: false, note: "" }] })); setOpen(id); };
  const addStandard = () => {
    const have = new Set(s.items.map((i) => i.name.toLowerCase()));
    const fresh = STANDARD.filter(([, n]) => !have.has(n.toLowerCase()));
    if (!fresh.length) return flash("The standard items are already on the list");
    setS((x) => ({ ...x, items: [...x.items, ...fresh.map(([area, name, blocker]) => ({ id: uid(), area, name, owner: "", due: x.launch || "", status: "todo", blocker, note: "" }))] }));
    flash(`Added ${fresh.length} standard item${fresh.length === 1 ? "" : "s"}`);
  };
  // Open risks on this initiative that rate medium or high after their plan become checklist items.
  const have = new Set(s.items.map((i) => i.riskId).filter(Boolean));
  const riskItems = s.initId ? risks.items.map(riskOf).filter((r) => r.init === s.initId && (r.band2 !== "Low" || r.band === "High") && !have.has(r.id)) : [];
  const addRisks = () => {
    const fresh = riskItems;
    if (!fresh.length) return flash(s.initId ? "No open risks left to add for this initiative" : "Pick an initiative first");
    setS((x) => ({ ...x, items: [...x.items, ...fresh.map((r) => ({ id: uid(), riskId: r.id, area: "Product", name: r.plan || r.name, owner: r.owner || "", due: x.launch || "", status: "todo", blocker: r.band === "High", note: `From the risk matrix: ${r.name}` }))] }));
    flash(`Added ${fresh.length} risk plan${fresh.length === 1 ? "" : "s"}`);
  };
  const openCalls = decs.items.filter((d) => d.initId && d.initId === s.initId && d.status === "proposed");

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => add()}>Add an item</button>
          <ExportMenu flash={flash} name="launch-checklist" report={() => report(s, kpi, a)} markdown={() => markdown(s, a, kpi)} csv={() => csv(s, a)}
            onReset={() => { if (confirm("Replace your checklist with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht"><span className="tip-wrap">Readiness<Tip term="readiness">The share of the checklist that's done, with blockers counting three times as much as other items. Items marked not needed don't count.</Tip></span></span></h2>
          <div className="lc-head">
            <div className="kpi-gauge lc-gauge"><Gauge value={a.ready} tone={v[2] === "good" ? "good" : "warn"} label="Launch readiness" /><Count className={"kpi-big " + (v[2] === "good" ? "good" : "warn")} value={a.ready} /></div>
            <div className="lc-setup">
              <Field label="Launch day"><input type="date" className="tk-num" aria-label="Launch day" value={s.launch || ""} onChange={(e) => setS({ ...s, launch: e.target.value })} /></Field>
              <Field label="Initiative"><Sel label="Initiative" value={s.initId || ""} onChange={(x) => setS({ ...s, initId: x })} opts={[["", "None"], ...studio.items.map((m) => [m.id, m.name])]} /></Field>
              <Field label="Success metric" hint="Says the launch worked"><Sel label="Success metric" value={s.metricId || ""} onChange={(x) => setS({ ...s, metricId: x })} opts={[["", "None"], ...kpi.metrics.map((m) => [m.id, m.name])]} /></Field>
              <Field label="Guardrail metric" hint="Must not get worse"><Sel label="Guardrail metric" value={s.guardId || ""} onChange={(x) => setS({ ...s, guardId: x })} opts={[["", "None"], ...kpi.metrics.map((m) => [m.id, m.name])]} /></Field>
            </div>
          </div>
          <LayoutGroup>
            <ul className="lc-areas">
              {a.areas.map((g) => (
                <motion.li key={g.area} layout transition={spring}>
                  <span><b>{g.area}</b><small>{g.done} of {g.n} done{g.blockers ? ` · ${g.blockers} blocker${g.blockers > 1 ? "s" : ""} open` : ""}</small></span>
                  <i><motion.b initial={false} animate={{ width: `${(g.done / g.n) * 100}%` }} transition={spring} className={g.blockers ? "open" : ""} /></i>
                  {g.late > 0 && <small className="dl-due">{g.late} late</small>}
                </motion.li>
              ))}
            </ul>
          </LayoutGroup>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Go or <span className="tip-wrap">no-go<Tip term="blocker">An item the release can't go out without. Everything else can follow it. The call is go once every blocker is done.</Tip></span></span></h2>
          <div className={"lc-verdict " + v[2]}><b>{v[0]}</b><span>{leftText(a.left)}. {v[1]}</span></div>
          {a.blockers.length > 0 && <>
            <p className="label lc-sub">Open blockers</p>
            <ul className="lc-blockers">{a.blockers.map((i) => (
              <li key={i.id} className={i.late || i.afterLaunch ? "late" : ""}><button type="button" onClick={() => setOpen(i.id)}><b>{i.name}</b><small>{i.owner || "No owner"} · {i.afterLaunch ? "Due after launch" : dueText(i)}</small>{i.risk && <small className={i.risk.overdue ? "lc-risk late" : "lc-risk"}>{riskText(i.risk)}</small>}</button></li>))}</ul>
          </>}
          {openCalls.length > 0 && <p className="tk-help dl-note warn">{openCalls.map((d) => `“${d.name}”`).join(", ")} {openCalls.length > 1 ? "are" : "is"} still open in the decision log for this initiative.</p>}
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Checklist<Tip term="launch checklist">Everything that has to be true before customers see the release, grouped by who usually owns it. Tap the status to move an item along.</Tip></span></span></h2>
        <div className="dl-adds lc-adds">
          <button type="button" className="btn ghost dl-btn" onClick={addStandard}>Add the standard list</button>
          <button type="button" className="btn ghost dl-btn" onClick={addGate} disabled={hasGate}>{hasGate ? "AI eval gate is on the list" : "Add the AI eval gate"}</button>
          <button type="button" className="btn ghost dl-btn" onClick={addRai} disabled={hasRai}>{hasRai ? "Responsible AI gate is on the list" : "Add the responsible AI gate"}</button>
          <button type="button" className="btn ghost dl-btn" onClick={addRisks} disabled={!riskItems.length}>{riskItems.length ? `Add open risks (${riskItems.length})` : s.initId ? "Open risks are on the list" : "Pick an initiative to add its risks"}</button>
        </div>
        {AREAS.map((area) => {
          const list = a.items.filter((i) => i.area === area);
          if (!list.length) return null;
          return (
            <section key={area} className="lc-group">
              <h3>{area}</h3>
              <ol className="kano-list">
                <AnimatePresence initial={false}>
                  {list.map((i) => (
                    <motion.li key={i.id} className={"kano-row lc-row" + (i.status === "done" ? " done" : "") + (i.status === "na" ? " na" : "")} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                      <div className="lc-line">
                        <button type="button" className="lc-tick" aria-label={i.gate ? `${i.name}: ${statusName(i)}, set by the ${i.gate === "rai" ? "responsible AI audit" : "AI eval scorecard"}` : `${i.name}: ${statusName(i)}. Move to ${statusName({ status: NEXT[i.status] })}`} disabled={!!i.gate} onClick={() => up(i.id, { status: NEXT[i.status] })} data-s={i.status}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">{i.status === "done" ? <path d="m6 12.5 4 4 8-9" /> : i.status === "doing" ? <path d="M12 4a8 8 0 0 1 0 16z" className="half" /> : null}</svg>
                        </button>
                        <button type="button" className="lc-head-btn" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
                          <span className="kano-name">{i.name}<small>{i.gate === "rai" ? <>Synced from the responsible AI audit: {rg.label.toLowerCase()}</> : i.gate ? <>Synced from the AI eval scorecard: {g.label.toLowerCase()} · {fmt(g.score)}%</> : <>{i.owner || "No owner"} · <span className={i.late ? "lc-late" : ""}>{i.status === "na" ? "Not needed" : i.status === "done" ? "Done" : dueText(i)}</span></>}</small></span>
                          {i.blocker && i.status !== "na" && <span className="kano-cat" style={{ "--c": i.open ? "var(--orange)" : "var(--accent)" }}>Blocker</span>}
                        </button>
                      </div>
                      <AnimatePresence initial={false}>
                        {open === i.id && (
                          <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                            <div className="ex-form">
                              <Field wide label="Item" hint="Say what has to be true, not the task"><Text label="Item" value={i.name} onChange={(x) => up(i.id, { name: x })} /></Field>
                              <Field label="Area"><Sel label="Area" value={i.area} onChange={(x) => up(i.id, { area: x })} opts={AREAS} /></Field>
                              <Field label="Owner"><Text label="Owner" value={i.owner} onChange={(x) => up(i.id, { owner: x })} /></Field>
                              <Field label="Due"><input type="date" className="tk-num" aria-label="Due" value={i.due || ""} onChange={(e) => up(i.id, { due: e.target.value })} /></Field>
                              {i.gate === "rai" ? <p className="tk-help lc-gate-note">This item follows the responsible AI audit. <a href="/toolkit/rai">Open the audit</a> to finish the controls and clear it.</p>
                                : i.gate && <p className="tk-help lc-gate-note">This item follows the AI eval scorecard. <a href="/toolkit/evals">Open the scorecard</a> to run tests and clear it.</p>}
                              {!i.gate && <Field label="Status"><Sel label="Status" value={i.status} onChange={(x) => up(i.id, { status: x })} opts={STATUS} /></Field>}
                              <Field label="Blocks the launch?"><Sel label="Blocks the launch" value={i.blocker ? "1" : ""} onChange={(x) => up(i.id, { blocker: !!x })} opts={[["1", "Yes, a blocker"], ["", "No, it can follow"]]} /></Field>
                              <Field wide label="Note"><Text area rows={2} label="Note" value={i.note} onChange={(x) => up(i.id, { note: x })} /></Field>
                              <button type="button" className="tk-remove" onClick={() => setS((x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) }))}>Remove this item</button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            </section>
          );
        })}
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht"><span className="tip-wrap">Rollout<Tip term="staged rollout">Releasing to a small group first and widening in steps. Each step says what would make you stop, so a problem reaches a few people instead of everyone.</Tip></span></span></h2>
        <p className="tk-help">Each step widens who gets the release. Write down what would make you stop before you start the step, not after.</p>
        <ol className="lc-stages">
          {a.stages.map((g, n) => (
            <li key={g.id}>
              <span className="tk-idx">{n + 1}</span>
              <div className="lc-stage">
                <div className="lc-stage-top">
                  <Text label="Step" value={g.name} onChange={(x) => upG(g.id, { name: x })} />
                  <label className="lc-share"><Num label={g.name + " share"} min={0} max={100} value={g.share} onChange={(x) => upG(g.id, { share: x })} /><span>%</span></label>
                  <input type="date" className="tk-num" aria-label={g.name + " start"} value={g.start || ""} onChange={(e) => upG(g.id, { start: e.target.value })} />
                  {a.stages.length > 1 && <button type="button" className="sw-x dl-x" aria-label={"Remove " + g.name} onClick={() => setS((x) => ({ ...x, stages: x.stages.filter((y) => y.id !== g.id) }))}>×</button>}
                </div>
                <i className="lc-share-bar"><motion.b initial={false} animate={{ width: `${Math.min(100, +g.share || 0)}%` }} transition={spring} /></i>
                {n < a.stages.length - 1
                  ? <Text area rows={2} label={g.name + " stop if"} placeholder="Stop if…" value={g.stop} onChange={(x) => upG(g.id, { stop: x })} />
                  : <small className="tk-help">The last step reaches everyone, so watch the {phrase(kpi.metrics.find((m) => m.id === s.guardId)?.name) || "guardrail metric"}.</small>}
              </div>
            </li>
          ))}
        </ol>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => setS((x) => ({ ...x, stages: [...x.stages, { id: uid(), name: "Next step", share: Math.min(100, (Math.max(0, ...x.stages.map((g) => +g.share || 0)) || 0) * 2 || 10), start: x.launch || inDays(7), stop: "" }] }))}>Add a step</button></div>
      </div>

    </div>
  );
}

mount(App);
