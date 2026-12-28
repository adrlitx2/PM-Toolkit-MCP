// Decision log: record what was decided, the options it was weighed against and why,
// with a weighted score that shows how close the call was and what would flip it.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, meter, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, CRITERIA } from "./lib/initiatives.js";
import { KKEY, KSAMPLE, validK } from "./lib/kpi-model.js";
import { DKEY, validD, SAMPLE, STATUS, DOOR, analyze, weigh, today } from "./lib/decision-model.js";
export { SAMPLE };

const when = (d) => (d ? new Date(d + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "No date");
const statusName = (d) => STATUS.find((t) => t[0] === d.status)?.[1] || d.status;
const doorName = (d) => (d.door === "one" ? "Hard to undo" : "Easy to undo");
const STATUS_TONE = { proposed: "var(--blue)", decided: "var(--accent)", reversed: "var(--muted)" };

// One line under the option bars that says how safe the lead is.
function leadNote(w) {
  if (!w.top) return "Add options to compare.";
  if (w.ranked.length < 2) return "Only one option, so there's nothing to weigh it against yet.";
  if (w.gap < 0.5) return `“${w.top.name}” and “${w.ranked[1].name}” are tied. Adjust a weight or a rating, or decide on judgment and write down why.`;
  const lead = `“${w.top.name}” leads by ${fmt(w.gap)} point${Math.round(w.gap) === 1 ? "" : "s"}`;
  if (w.flip) return `${lead}. Doubling the weight on ${w.flip.crit.toLowerCase()} would make “${w.flip.winner}” win, so agree that weight first.`;
  return `${lead}, and the lead holds even if any one criterion's weight doubles.`;
}

function markdown(s, a, kpi, names) {
  return [`# ${s.title}`, "", ...a.items.flatMap((d) => [`## ${d.name}`, `${when(d.date)} · ${d.owner || "No owner"} · ${statusName(d)} · ${doorName(d)}`, "", d.context || "", "",
    ...d.w.ranked.map((o) => `- ${o.name}: ${fmt(o.score)} of 100${o.id === d.chosen ? " (picked)" : ""}`),
    d.why ? `\nWhy: ${d.why}` : "", d.outcome ? `What happened: ${d.outcome}` : "",
    `Check it by: ${[d.revisit && `revisit on ${when(d.revisit)}`, kpi.metrics.find((m) => m.id === d.metricId)?.name].filter(Boolean).join(", ") || "not set"}`,
    d.initId && names[d.initId] ? `Initiative: ${names[d.initId]}` : "", ""]),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].filter((l) => l !== null).join("\n");
}
function csv(s, a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["decision", "date", "owner", "status", "door", "option", "weighted_score", "picked", "why"],
    ...a.items.flatMap((d) => d.w.ranked.map((o) => [q(d.name), d.date, q(d.owner), d.status, d.door, q(o.name), o.score === "" ? "" : o.score.toFixed(1), o.id === d.chosen ? "yes" : "", q(o.id === d.chosen ? d.why : "")]))].map((r) => r.join(",")).join("\n");
}
export function report(s, kpi = KSAMPLE(), a = analyze(s)) {
  const body = stats([["Decisions", String(a.items.length)], ["Decided", String(a.decided)], ["Hard to undo", String(a.oneWay)], ["Due for a revisit", String(a.due), a.due ? "warn" : ""]]) +
    `<h2>The log</h2>` + table(["Date", "Decision", "Owner", "Status", "Picked"], a.items.map((d) => [esc(when(d.date)), esc(d.name), esc(d.owner), esc(statusName(d)) + (d.w.due ? ` <span style="color:${C.o}">· revisit due</span>` : ""), esc(d.w.chosen?.name || "Not yet")])) +
    a.items.map((d) => `<h2>${esc(d.name)}</h2><p><small>${esc(when(d.date))} · ${esc(d.owner)} · ${esc(statusName(d))} · ${esc(doorName(d))}</small></p>${d.context ? `<p>${esc(d.context)}</p>` : ""}` +
      table(["Option", "Weighted score", ""], d.w.ranked.map((o) => [esc(o.name) + (o.id === d.chosen ? " <b>· picked</b>" : ""), meter(o.score, { color: o.id === d.chosen ? C.a : C.b }), `${fmt(o.score)}`])) +
      `<p><small>Weighed on ${d.criteria.map((c) => `${esc(c.name)} (${fmt(c.w)})`).join(", ")}. ${esc(leadNote(d.w))}</small></p>` +
      (d.why ? `<p><b>Why:</b> ${esc(d.why)}</p>` : "") + (d.outcome ? `<p><b>What happened:</b> ${esc(d.outcome)}</p>` : "")).join("") +
    legend([[C.a, "Picked"], [C.b, "Other options"]]) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  const due = a.items.filter((d) => d.w.due);
  return reportHTML({ title: s.title, kicker: "Decision log", body,
    summary: `${a.items.length} decisions, ${a.decided} made and ${a.items.filter((d) => d.status === "proposed").length} still open.${due.length ? ` ${due.map((d) => `“${d.name}”`).join(", ")} ${due.length > 1 ? "are" : "is"} due for a revisit.` : ""}` });
}

function App() {
  const [s, setS] = useSlice(DKEY, SAMPLE, validD);
  const kpi = useOther(KKEY, KSAMPLE, validK);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const a = useMemo(() => analyze(s), [s]);
  const [cur, setCur] = useState(a.items[0]?.id);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((v) => ({ ...v, items: v.items.map((d) => (d.id === id ? { ...d, ...(typeof patch === "function" ? patch(d) : patch) } : d)) }));
  const d = a.items.find((i) => i.id === cur) || a.items[0];
  const names = Object.fromEntries(studio.items.map((i) => [i.id, i.name]));
  const add = () => {
    const id = uid(), c = [uid(), uid()], o = [uid(), uid()];
    setS((v) => ({ ...v, items: [...v.items, { id, name: "New decision", date: today(), owner: "", status: "proposed", door: "two", initId: "", metricId: "", revisit: "", context: "",
      criteria: [{ id: c[0], name: "Customer value", w: "" }, { id: c[1], name: "Effort", w: "" }], options: [{ id: o[0], name: "Option A", s: {} }, { id: o[1], name: "Option B", s: {} }], chosen: "", why: "", outcome: "" }] }));
    setOpen(id); setCur(id);
  };
  // Swap a decision's criteria for the prioritization studio's, with the studio's current weights.
  const useStudio = (id) => up(id, (x) => {
    const crit = CRITERIA.map((c) => ({ id: "p-" + c.k, name: c.inverse ? "Low delivery risk" : c.label, w: +studio.weights?.[c.k] || 25 }));
    return { criteria: crit, options: x.options.map((o) => ({ ...o, s: Object.fromEntries(crit.map((c) => [c.id, o.s?.[c.id] || 3])) })) };
  });
  const pass = a.checks.filter((c) => c[1]).length;

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add a decision</button>
          <ExportMenu flash={flash} name="decisions" report={() => report(s, kpi, a)} markdown={() => markdown(s, a, kpi, names)} csv={() => csv(s, a)}
            onReset={() => { if (confirm("Replace your decisions with the sample?")) { setS(SAMPLE()); setCur("d1"); } }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht"><span className="tip-wrap">Decisions<Tip term="decision log">A running record of what was decided, by whom, what else was on the table and why. It saves the team from arguing the same call twice and shows what to revisit.</Tip></span></span></h2>
          <p className="tk-help">Newest first. The bar is the picked option's weighted score, or the leader's if nothing is picked yet.</p>
          <LayoutGroup>
            <ol className="ex-list dl-list">
              {a.items.map((i) => {
                const shown = i.w.chosen ? i.w.ranked.find((o) => o.id === i.w.chosen.id) : i.w.top;
                return (
                  <motion.li key={i.id} layout transition={spring} className={i.id === d?.id ? "sel" : ""}>
                    <button type="button" className="ex-row dl-row" onClick={() => setCur(i.id)} aria-pressed={i.id === d?.id}>
                      <span className="ex-name">{i.name}<small>{when(i.date)} · {i.owner || "No owner"} · {doorName(i)}</small></span>
                      <span className="dl-bar" aria-label={shown ? `${shown.name}, ${fmt(shown.score)} of 100` : "No options"}>
                        <small>{shown ? (i.w.chosen ? shown.name : `Leading: ${shown.name}`) : "No options yet"}</small>
                        <i><motion.b initial={false} animate={{ width: `${shown?.score || 0}%` }} transition={spring} className={i.w.chosen ? "" : "lead"} /></i>
                      </span>
                      <span className="dl-state">
                        <span className="kano-cat" style={{ "--c": STATUS_TONE[i.status] }}>{statusName(i)}</span>
                        {i.w.due && <small className="dl-due">Revisit due</small>}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </ol>
          </LayoutGroup>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Weigh the <span className="tip-wrap">options<Tip term="weighted score">Each option is rated 1 to 5 on each criterion. The ratings are averaged using the weights you set, then scaled so straight 5s is 100.</Tip></span></span></h2>
          {d && <>
            <p className="ex-for">{d.name}</p>
            <ul className="dl-opts">
              {d.w.ranked.map((o, n) => (
                <motion.li key={o.id} layout transition={spring} className={o.id === d.chosen ? "on" : ""}>
                  <span><b>{o.name}</b>{o.id === d.chosen ? <small>Picked</small> : n === 0 ? <small>Top score</small> : null}</span>
                  <i><motion.b initial={false} animate={{ width: `${+o.score || 0}%` }} transition={spring} /></i>
                  <em>{o.score === "" ? "–" : <Count value={o.score} />}</em>
                </motion.li>
              ))}
            </ul>
            <p className={"tk-help dl-note" + (d.w.flip ? " warn" : "")}>{leadNote(d.w)}</p>
            {d.w.override && <p className="tk-help dl-note">You picked “{d.w.chosen.name}” over the top score. {d.why ? "The reason is written down." : "Write down why, so the next person knows."}</p>}
          </>}
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Edit <span className="tip-wrap">decisions<Tip term="one-way door">A decision that's hard or costly to undo, like pricing or a contract. Those deserve more options and more care. Two-way doors can be made fast and changed later.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.items.map((i, n) => (
              <motion.li key={i.id} className="kano-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="kano-head sc-head bl" aria-expanded={open === i.id} onClick={() => { setOpen(open === i.id ? null : i.id); setCur(i.id); }}>
                  <span className="tk-idx">{n + 1}</span>
                  <span className="kano-name">{i.name}<small>{when(i.date)} · {i.owner || "No owner"}</small></span>
                  <span className="kano-cat" style={{ "--c": STATUS_TONE[i.status] }}>{statusName(i)}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === i.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Decision" hint="Phrase it as a choice"><Text label="Decision" value={i.name} onChange={(v) => up(i.id, { name: v })} /></Field>
                        <Field label="Date"><input type="date" className="tk-num" aria-label="Date" value={i.date || ""} onChange={(e) => up(i.id, { date: e.target.value })} /></Field>
                        <Field label="Owner" hint="Who makes the call"><Text label="Owner" value={i.owner} onChange={(v) => up(i.id, { owner: v })} /></Field>
                        <Field label="Status"><Sel label="Status" value={i.status} onChange={(v) => up(i.id, { status: v })} opts={STATUS} /></Field>
                        <Field label="Can it be undone?"><Sel label="Can it be undone" value={i.door} onChange={(v) => up(i.id, { door: v })} opts={DOOR} /></Field>
                        <Field wide label="Context" hint="What prompted it and what's at stake"><Text area rows={2} label="Context" value={i.context} onChange={(v) => up(i.id, { context: v })} /></Field>
                        <div className="wide dl-grid-wrap">
                          <div className="dl-grid-top"><span className="label">Options and criteria</span>
                            <button type="button" className="btn ghost dl-btn" onClick={() => { useStudio(i.id); flash("Criteria and weights copied from the prioritization studio"); }}>Use the studio's criteria</button></div>
                          <div className="dl-scroll">
                            <table className="dl-grid">
                              <thead><tr><th>Criterion</th><th>Weight</th>{i.options.map((o) => (
                                <th key={o.id}><span className="dl-cell"><Text label="Option name" value={o.name} onChange={(v) => up(i.id, (x) => ({ options: x.options.map((y) => (y.id === o.id ? { ...y, name: v } : y)) }))} />
                                  {i.options.length > 1 && <button type="button" className="sw-x dl-x" aria-label={"Remove " + o.name} onClick={() => up(i.id, (x) => ({ options: x.options.filter((y) => y.id !== o.id), chosen: x.chosen === o.id ? "" : x.chosen }))}>×</button>}</span></th>))}</tr></thead>
                              <tbody>
                                {i.criteria.map((c) => (
                                  <tr key={c.id}>
                                    <td><span className="dl-cell"><Text label="Criterion" value={c.name} onChange={(v) => up(i.id, (x) => ({ criteria: x.criteria.map((y) => (y.id === c.id ? { ...y, name: v } : y)) }))} />
                                      {i.criteria.length > 1 && <button type="button" className="sw-x dl-x" aria-label={"Remove " + c.name} onClick={() => up(i.id, (x) => ({ criteria: x.criteria.filter((y) => y.id !== c.id) }))}>×</button>}</span></td>
                                    <td><Num label={c.name + " weight"} min={0} max={100} value={c.w} onChange={(v) => up(i.id, (x) => ({ criteria: x.criteria.map((y) => (y.id === c.id ? { ...y, w: v } : y)) }))} /></td>
                                    {i.options.map((o) => <td key={o.id}><Dots label={`${o.name} on ${c.name}`} value={o.s?.[c.id] || 0} onChange={(v) => up(i.id, (x) => ({ options: x.options.map((y) => (y.id === o.id ? { ...y, s: { ...y.s, [c.id]: v } } : y)) }))} /></td>)}
                                  </tr>))}
                                <tr className="dl-total"><td>Weighted score</td><td></td>{i.options.map((o) => <td key={o.id}>{fmt(i.w.ranked.find((r) => r.id === o.id)?.score)}</td>)}</tr>
                              </tbody>
                            </table>
                          </div>
                          <div className="dl-adds">
                            <button type="button" className="btn ghost dl-btn" onClick={() => { const id = uid(); up(i.id, (x) => ({ options: [...x.options, { id, name: `Option ${String.fromCharCode(65 + x.options.length)}`, s: {} }] })); }}>Add an option</button>
                            <button type="button" className="btn ghost dl-btn" onClick={() => { const id = uid(); up(i.id, (x) => ({ criteria: [...x.criteria, { id, name: "New criterion", w: "" }] })); }}>Add a criterion</button>
                          </div>
                        </div>
                        <Field label="Picked"><Sel label="Picked" value={i.chosen || ""} onChange={(v) => up(i.id, { chosen: v, ...(v && i.status === "proposed" ? { status: "decided" } : {}) })} opts={[["", "Not decided yet"], ...i.options.map((o) => [o.id, o.name])]} /></Field>
                        <Field label="Revisit on" hint="When to check it was right"><input type="date" className="tk-num" aria-label="Revisit on" value={i.revisit || ""} onChange={(e) => up(i.id, { revisit: e.target.value })} /></Field>
                        <Field wide label="Why" hint={i.w.override ? "You went against the top score, so say why" : "The reason in a sentence"}><Text area rows={2} label="Why" value={i.why} onChange={(v) => up(i.id, { why: v })} /></Field>
                        <Field label="Metric to judge it by"><Sel label="Metric" value={i.metricId || ""} onChange={(v) => up(i.id, { metricId: v })} opts={[["", "None"], ...kpi.metrics.map((m) => [m.id, m.name])]} /></Field>
                        <Field label="Initiative"><Sel label="Initiative" value={i.initId || ""} onChange={(v) => up(i.id, { initId: v })} opts={[["", "None"], ...studio.items.map((m) => [m.id, m.name])]} /></Field>
                        {i.status !== "proposed" && <Field wide label="What happened" hint="Fill in when you revisit it"><Text area rows={2} label="What happened" value={i.outcome} onChange={(v) => up(i.id, { outcome: v })} /></Field>}
                        <button type="button" className="tk-remove" onClick={() => setS((v) => ({ ...v, items: v.items.filter((y) => y.id !== i.id) }))}>Remove this decision</button>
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
        <p>Each option's score is the weighted average of its 1 to 5 ratings, scaled to 100. Weights don't need to add up to 100; only their sizes relative to each other matter.</p>
        <p>The lead test doubles each criterion's weight in turn and reruns the scores. If the winner changes, the call depends on that weight, so it's worth agreeing on it before deciding. A decision is due for a revisit once its revisit date has passed.</p>
      </details>
    </div>
  );
}

mount(App);
