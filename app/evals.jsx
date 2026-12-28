// AI eval scorecard: quality bars for an AI feature, the test cases behind each one, a pass rate with the
// range it could really be, and a ship-or-hold call the launch checklist reads as a blocker.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, ExportMenu, mount, Tip, Count, Gauge, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP } from "./lib/initiatives.js";
import { EKEY, validE, SAMPLE, KINDS, RESULTS, STANDARD, VERDICT, analyze, golden, RISK_TIERS, METHODS, SPLIT } from "./lib/eval-model.js";
import { GKEY, validG, SAMPLE as GSAMPLE, analyze as gAnalyze, MISS_MAX, CATCH_MIN } from "./lib/agents-model.js";
export { SAMPLE };

const NEXT = { untested: "pass", pass: "fail", fail: "untested" };
const resName = (r) => RESULTS.find((x) => x[0] === r)?.[1] || r;
const num = (x) => (Math.abs(x) < 1 && x !== 0 ? fmt(x, 2) : fmt(x, Number.isInteger(+x) ? 0 : 1));
const barText = (c) => (c.metric ? `${c.kind === "lower" ? "At most" : "At least"} ${num(c.target)}` : `${fmt(c.bar)}% must pass`);
const nowText = (c) => (c.metric ? (c.has ? `Now ${num(c.actual)}` : "Not measured yet") : c.run ? `${c.pass} of ${c.run} pass · ${fmt(c.rate)}%` : "No tests run yet");
const toneOf = (c) => (c.critFail?.length ? "bad" : (c.metric ? c.has : c.run) && !c.meets ? "warn" : c.meets && c.sure && c.enough ? "good" : "");

function markdown(s, a, init) {
  return [`# ${s.title}`, "", `${VERDICT[a.verdict][0]} · weighted score ${fmt(a.score)}%${init ? ` · ${init}` : ""}`, "",
    "## Quality bars", ...a.crit.map((c) => `- ${c.name} (weight ${c.weight}): ${barText(c)}. ${nowText(c)}${!c.metric && c.run ? `, likely ${fmt(c.lo)} to ${fmt(c.hi)}%` : ""}. ${c.meets ? (c.sure || c.metric ? "Meets the bar" : "Meets the bar on a small sample") : "Under the bar"}`), "",
    ...a.crit.filter((c) => !c.metric).flatMap((c) => [`## ${c.name}`, ...s.cases.filter((k) => k.critId === c.id).map((k) => `- [${k.result === "pass" ? "x" : " "}] ${k.input}${k.critical ? " (critical)" : ""}: ${resName(k.result)}. Expect: ${k.expect}${k.note ? `. ${k.note}` : ""}`), ""]),
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`), ...goldenMd(golden(s))].join("\n").replace(/\n{3,}/g, "\n\n");
}
function csv(s, a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const name = (id) => a.crit.find((c) => c.id === id)?.name || "";
  return [["bar", "case", "expected", "result", "critical", "note"], ...s.cases.map((k) => [q(name(k.critId)), q(k.input), q(k.expect), k.result, k.critical ? "yes" : "", q(k.note)])].map((r) => r.join(",")).join("\n");
}
// The golden test set, for the Markdown and the report.
const goldenMd = (g) => (g ? ["", "## Golden test set", "", `${g.total} test cases for ${g.intents} kinds of request at ${g.risk} risk (${g.mult} each): ${g.split.happy} everyday, ${g.split.edge} edge and ${g.split.adversarial} attacks. ${g.have} written so far${g.gap ? `, ${g.gap} to go` : ""}.`, "",
  ...(g.rubric.length ? ["| Rubric criterion | Weight |", "|---|---|", ...g.rubric.map((r) => `| ${r.name} | ${r.weight} |`), ""] : []), g.pass] : []);
const goldenHtml = (g) => (g ? `<h2>Golden test set</h2>` + stats([["Test cases to write", String(g.total)], ["Written", String(g.have), g.gap ? "warn" : "good"], ["Everyday", String(g.split.happy)], ["Edge", String(g.split.edge)], ["Attacks", String(g.split.adversarial)]]) +
  (g.rubric.length ? table(["Rubric criterion", "Weight"], g.rubric.map((r) => [esc(r.name), String(r.weight)])) : "") + `<p class="note">${esc(g.pass)} The multipliers (15, 30 and 60 per kind of request) and the 60/25/15 split are starting points, not a standard.</p>` : "");
// A bar with the pass rate, the bar as a tick and the likely range as a band, drawn for the report.
function rangeBar(c, w = 240) {
  const x = (v) => (Math.max(0, Math.min(100, v)) / 100) * w;
  const col = c.meets ? C.a : C.o;
  return `<svg width="${w}" height="18" viewBox="0 0 ${w} 18" role="img" aria-label="${fmt(c.rate)}% pass, bar ${fmt(c.bar)}%"><rect x="0" y="6" width="${w}" height="6" rx="3" fill="${C.soft}"/><rect x="${x(c.lo)}" y="4" width="${Math.max(2, x(c.hi) - x(c.lo))}" height="10" rx="3" fill="${col}" opacity=".22"/><rect x="0" y="6" width="${x(c.rate)}" height="6" rx="3" fill="${col}"/><rect x="${x(c.bar) - 1}" y="1" width="2" height="16" fill="${C.ink}"/></svg>`;
}
// Automated judges from the agent controls planner: how often each is wrong on spot checks, and how often
// reviewers catch planted errors. A judge is an eval too, so it's held to a bar like any other.
export const judgeMd = (judges) => (judges?.length ? ["", "## Automated judges", "", ...judges.map((j) => `- ${j.name} (passes ${j.score}+): ${j.miss != null ? `wrong on ${j.miss}% of ${j.spotN} spot checks` : "no spot checks yet"}; ${j.caught != null ? `reviewers caught ${j.caught}% of ${j.plant} planted errors` : "no planted errors yet"}`), ""].join("\n") : "");
export const judgeHtml = (judges) => (judges?.length ? `<h2>Automated judges</h2>` + table(["Crew", "Judge checks", "Threshold", "Judge wrong", "Reviewers caught"], judges.map((j) => [esc(j.name), esc(j.what || "-"), `${j.score}+`,
  j.miss != null ? `<span style="color:${j.miss > MISS_MAX ? C.warn : C.good}">${j.miss}%</span> <small>of ${j.spotN}</small>` : "Not measured",
  j.caught != null ? `<span style="color:${j.caught < CATCH_MIN ? C.warn : C.good}">${j.caught}%</span> <small>of ${j.plant}</small>` : "Not measured"])) +
  `<p class="note">From the agent controls planner. Limits: a judge wrong on ${MISS_MAX}% or less of spot checks, reviewers catching ${CATCH_MIN}% or more of planted errors.</p>` : "");
export function report(s, a = analyze(s), judges = []) {
  const v = VERDICT[a.verdict];
  const body = stats([["Weighted score", `${fmt(a.score)}%`, v[2]], ["Bars met", `${a.crit.filter((c) => c.meets).length} of ${a.crit.length}`], ["Tests run", String(a.tested)], ["Critical failures", String(a.critical.length), a.critical.length ? "bad" : "good"]]) +
    `<p><b style="color:${v[2] === "good" ? C.good : v[2] === "bad" ? C.bad : C.warn}">${esc(v[0])}.</b> ${esc(v[1])}</p>` +
    `<h2>Quality bars</h2>` + table(["Bar", "Weight", "Needs", "Now", "", "Likely range"], a.crit.map((c) => [esc(c.name), String(c.weight), esc(barText(c)), `<span style="color:${c.meets ? C.ink : C.o}">${esc(nowText(c))}</span>`, c.metric ? "" : rangeBar(c), c.metric ? "" : `${fmt(c.lo)} to ${fmt(c.hi)}%`])) +
    legend([[C.a, "Meets the bar"], [C.o, "Under the bar"], [C.ink, "The bar"]]) +
    `<p class="note">The likely range is a 95% Wilson interval. A pass rate on a few tests can be luck, so the low end is the safer number to hold to the bar.</p>` +
    (a.critical.length ? `<h2>Critical failures</h2>` + table(["Case", "Bar", "Note"], a.critical.map((k) => [esc(k.input), esc(a.crit.find((c) => c.id === k.critId)?.name), esc(k.note)])) : "") +
    `<h2>Test cases</h2>` + table(["Bar", "Case", "Expected", "Result"], s.cases.map((k) => [esc(a.crit.find((c) => c.id === k.critId)?.name || ""), esc(k.input) + (k.critical ? " <b>· critical</b>" : ""), esc(k.expect), k.result === "fail" ? `<span style="color:${C.o}">Fail</span>` : esc(resName(k.result))])) +
    judgeHtml(judges) + goldenHtml(golden(s)) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "AI eval scorecard", body,
    summary: `${v[0]}: ${a.crit.filter((c) => c.meets).length} of ${a.crit.length} quality bars met, weighted score ${fmt(a.score)}%, ${a.tested} test${a.tested === 1 ? "" : "s"} run${a.critical.length ? `, ${a.critical.length} critical failure${a.critical.length > 1 ? "s" : ""}` : ""}.` });
}

function App() {
  const [s, setS] = useSlice(EKEY, SAMPLE, validE);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const planner = useOther(GKEY, GSAMPLE, validG);
  const judges = useMemo(() => gAnalyze(planner).judges, [planner]);
  const a = useMemo(() => analyze(s), [s]);
  const g = useMemo(() => golden(s), [s]);
  const setG = (patch) => setS((x) => ({ ...x, golden: { intents: "", risk: "medium", method: "hybrid", criteria: "", ...(x.golden || {}), ...patch } }));
  const [openC, setOpenC] = useState(null);
  const [openK, setOpenK] = useState(null);
  const [flash, toast] = useToast();
  const v = VERDICT[a.verdict];
  const pass = a.checks.filter((c) => c[1]).length;
  const upC = (id, patch) => setS((x) => ({ ...x, criteria: x.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const upK = (id, patch) => setS((x) => ({ ...x, cases: x.cases.map((k) => (k.id === id ? { ...k, ...patch } : k)) }));
  const addCrit = () => { const id = uid(); setS((x) => ({ ...x, criteria: [...x.criteria, { id, name: "New quality bar", kind: "cases", weight: "", bar: "", target: "", actual: "" }] })); setOpenC(id); };
  const addCase = (critId) => { const id = uid(); setS((x) => ({ ...x, cases: [...x.cases, { id, critId, input: "New test case", expect: "", result: "untested", critical: false, note: "" }] })); setOpenK(id); };
  const addStandard = () => {
    const have = new Set(s.criteria.map((c) => c.name.toLowerCase()));
    const fresh = STANDARD.filter(([n]) => !have.has(n.toLowerCase()));
    if (!fresh.length) return flash("The standard bars are already on the list");
    setS((x) => ({ ...x, criteria: [...x.criteria, ...fresh.map(([name, kind, weight, bar, target, actual]) => ({ id: uid(), name, kind, weight, bar, target, actual }))] }));
    flash(`Added ${fresh.length} standard bar${fresh.length === 1 ? "" : "s"}`);
  };
  const init = studio.items.find((m) => m.id === s.initId)?.name;
  const problems = [...a.critical.map((k) => ({ id: k.id, b: k.input, t: `Critical case failed · ${a.crit.find((c) => c.id === k.critId)?.name}`, k: true })),
    ...a.below.map((c) => ({ id: c.id, b: c.name, t: `${nowText(c)}. The bar is ${c.metric ? barText(c).toLowerCase() : `${fmt(c.bar)}%`}` }))];

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={addCrit}>Add a quality bar</button>
          <ExportMenu flash={flash} name="ai-eval-scorecard" report={() => report(s, a, judges)} markdown={() => markdown(s, a, init) + judgeMd(judges)} csv={() => csv(s, a)}
            onReset={() => { if (confirm("Replace your scorecard with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht"><span className="tip-wrap">Scorecard<Tip term="weighted score">How close the feature is to every bar, weighted by how much each bar matters. A bar that's met counts in full, so 100% means every bar clears.</Tip></span></span></h2>
          <div className="lc-head">
            <div className="kpi-gauge lc-gauge"><Gauge value={a.score} tone={v[2] === "good" ? "good" : "warn"} label="Weighted eval score" /><Count className={"kpi-big " + (v[2] === "good" ? "good" : "warn")} value={a.score} /></div>
            <div className="lc-setup">
              <Field label="Initiative"><Sel label="Initiative" value={s.initId || ""} onChange={(x) => setS({ ...s, initId: x })} opts={[["", "None"], ...studio.items.map((m) => [m.id, m.name])]} /></Field>
              <Field label="Tests needed per bar" hint="Fewer than this can't be called"><Num label="Tests needed per bar" min={1} max={500} value={s.minN} onChange={(x) => setS({ ...s, minN: x })} /></Field>
            </div>
          </div>
          <LayoutGroup>
            <ul className="ev-bars">
              {a.crit.map((c) => (
                <motion.li key={c.id} layout transition={spring} className={toneOf(c)}>
                  <button type="button" className="ev-bar-head" onClick={() => setOpenC(openC === c.id ? null : c.id)} aria-expanded={openC === c.id}>
                    <b>{c.name}</b><small>{barText(c)} · {nowText(c)}{!c.metric && c.run > 0 && !c.enough ? ` · needs ${a.minN - c.run} more` : ""}</small>
                  </button>
                  {c.metric
                    ? <i className="ev-track"><motion.b initial={false} animate={{ width: `${c.attain * 100}%` }} transition={spring} /></i>
                    : <i className="ev-track" title={c.run ? `Likely ${fmt(c.lo)} to ${fmt(c.hi)}%` : ""}>
                        {c.run > 0 && <motion.em initial={false} animate={{ left: `${c.lo}%`, width: `${Math.max(1, c.hi - c.lo)}%` }} transition={spring} />}
                        <motion.b initial={false} animate={{ width: `${c.rate}%` }} transition={spring} />
                        <u style={{ left: `${Math.min(100, +c.bar || 0)}%` }} aria-hidden="true" />
                      </i>}
                </motion.li>
              ))}
            </ul>
          </LayoutGroup>
          <p className="tk-help ev-key"><span><i className="ev-k rate" />Pass rate</span><span><i className="ev-k band" />Likely range</span><span><i className="ev-k tick" />The bar</span></p>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Ship or <span className="tip-wrap">hold<Tip term="critical case">A test whose failure would hurt someone or the business, like a made-up item on a quote or an unsafe answer. One failure holds the launch, whatever the pass rate.</Tip></span></span></h2>
          <div className={"lc-verdict " + v[2]}><b>{v[0]}</b><span>{v[1]}{init ? ` Linked to “${init}”, so the launch checklist can read it.` : ""}</span></div>
          {problems.length > 0 && <>
            <p className="label lc-sub">What's holding it</p>
            <ul className="lc-blockers">{problems.map((p) => (
              <li key={p.id} className="late"><button type="button" onClick={() => (p.k ? setOpenK(p.id) : setOpenC(p.id))}><b>{p.b}</b><small>{p.t}</small></button></li>))}</ul>
          </>}
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Quality <span className="tip-wrap">bars<Tip term="quality bar">What the feature has to get right, with the share of tests that must pass. Speed and cost are numbers to stay under instead.</Tip></span></span></h2>
        <div className="dl-adds lc-adds"><button type="button" className="btn ghost dl-btn" onClick={addStandard}>Add the standard bars</button></div>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.crit.map((c) => (
              <motion.li key={c.id} className="kano-row lc-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={openC === c.id} onClick={() => setOpenC(openC === c.id ? null : c.id)}>
                  <span className="kano-name">{c.name}<small>Weight {c.weight} · {barText(c)}</small></span>
                  <span className="kano-cat" style={{ "--c": c.meets ? "var(--accent)" : "var(--orange)" }}>{c.meets ? "Met" : (c.metric ? c.has : c.run) ? "Under" : "Untested"}</span>
                </button>
                <AnimatePresence initial={false}>
                  {openC === c.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Quality bar" hint="Say what good looks like to a customer"><Text label="Quality bar" value={c.name} onChange={(x) => upC(c.id, { name: x })} /></Field>
                        <Field label="Measured as"><Sel label="Measured as" value={c.kind} onChange={(x) => upC(c.id, { kind: x })} opts={KINDS} /></Field>
                        <Field label="Weight" hint="1 to 5, how much it matters"><Num label="Weight" min={1} max={5} value={c.weight} onChange={(x) => upC(c.id, { weight: x })} /></Field>
                        {c.kind === "cases"
                          ? <Field label="Must pass, %"><Num label="Must pass" min={0} max={100} value={c.bar} onChange={(x) => upC(c.id, { bar: x })} /></Field>
                          : <>
                              <Field label={c.kind === "lower" ? "Stay under" : "Stay over"}><Num label="Target" min={0} step={0.01} value={c.target} onChange={(x) => upC(c.id, { target: x })} /></Field>
                              <Field label="Measured now"><Num label="Measured now" min={0} step={0.01} value={c.actual} onChange={(x) => upC(c.id, { actual: x })} /></Field>
                            </>}
                        <button type="button" className="tk-remove" onClick={() => setS((x) => ({ ...x, criteria: x.criteria.filter((y) => y.id !== c.id), cases: x.cases.filter((k) => k.critId !== c.id) }))}>Remove this bar and its tests</button>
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
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Test <span className="tip-wrap">cases<Tip term="test case">One real input and what a good answer looks like. Run it, then tap the circle to record pass or fail. Mark it critical if one failure should hold the launch.</Tip></span></span></h2>
        <p className="tk-help">Tap a circle to move a case from not run, to pass, to fail. Real inputs beat made-up ones: pull them from support tickets, sales calls and the cases that went wrong last time.</p>
        {a.crit.filter((c) => !c.metric).map((c) => {
          const list = s.cases.filter((k) => k.critId === c.id);
          return (
            <details key={c.id} className="lc-group ev-fold" open={!(list.length && list.every((k) => k.result === "pass"))}>
              <summary><h3>{c.name}<span className="ev-count">{c.run ? ` · ${c.pass} of ${c.run} pass` : ""}</span></h3></summary>
              <ol className="kano-list">
                <AnimatePresence initial={false}>
                  {list.map((k) => (
                    <motion.li key={k.id} className={"kano-row lc-row ev-case" + (k.result === "fail" ? " fail" : "")} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                      <div className="lc-line">
                        <button type="button" className="lc-tick ev-tick" data-r={k.result} aria-label={`${k.input}: ${resName(k.result)}. Mark ${resName(NEXT[k.result]).toLowerCase()}`} onClick={() => upK(k.id, { result: NEXT[k.result] })}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">{k.result === "pass" ? <path d="m6 12.5 4 4 8-9" /> : k.result === "fail" ? <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" /> : null}</svg>
                        </button>
                        <button type="button" className="lc-head-btn" aria-expanded={openK === k.id} onClick={() => setOpenK(openK === k.id ? null : k.id)}>
                          <span className="kano-name">{k.input}<small>{k.note || k.expect || "Add what a good answer looks like"}</small></span>
                          {k.critical && <span className="kano-cat" style={{ "--c": k.result === "fail" ? "var(--bad, #b42318)" : "var(--blue)" }}>Critical</span>}
                        </button>
                      </div>
                      <AnimatePresence initial={false}>
                        {openK === k.id && (
                          <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                            <div className="ex-form">
                              <Field wide label="Input" hint="The real request or data the feature gets"><Text label="Input" value={k.input} onChange={(x) => upK(k.id, { input: x })} /></Field>
                              <Field wide label="A good answer"><Text label="A good answer" value={k.expect} onChange={(x) => upK(k.id, { expect: x })} /></Field>
                              <Field label="Quality bar"><Sel label="Quality bar" value={k.critId} onChange={(x) => upK(k.id, { critId: x })} opts={a.crit.filter((y) => !y.metric).map((y) => [y.id, y.name])} /></Field>
                              <Field label="Result"><Sel label="Result" value={k.result} onChange={(x) => upK(k.id, { result: x })} opts={RESULTS} /></Field>
                              <Field label="Critical?"><Sel label="Critical" value={k.critical ? "1" : ""} onChange={(x) => upK(k.id, { critical: !!x })} opts={[["1", "Yes, one failure holds the launch"], ["", "No"]]} /></Field>
                              <Field wide label="Note"><Text area rows={2} label="Note" value={k.note} onChange={(x) => upK(k.id, { note: x })} /></Field>
                              <button type="button" className="tk-remove" onClick={() => setS((x) => ({ ...x, cases: x.cases.filter((y) => y.id !== k.id) }))}>Remove this case</button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
              <button type="button" className="btn ghost dl-btn ev-add" onClick={() => addCase(c.id)}>Add a case</button>
            </details>
          );
        })}
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-ht">Automated <span className="tip-wrap">judges<Tip term="automated judge">A model or script that scores AI output so routine work can skip a person. It can be wrong too, so it gets measured like any other eval.</Tip></span></span></h2>
        {judges.length ? <ul className="ev-judges">{judges.map((j) => <li key={j.id}><span className="kano-name">{j.name}<small>{j.what || "No check written"} · passes {j.score}+</small></span>
          <span className={j.miss != null && j.miss <= MISS_MAX ? "ok" : "warn"}>{j.miss != null ? `Wrong on ${j.miss}% of ${j.spotN} spot checks` : "No spot checks yet"}</span>
          <span className={j.caught != null && j.caught >= CATCH_MIN ? "ok" : "warn"}>{j.caught != null ? `Reviewers caught ${j.caught}% of ${j.plant} planted errors` : "No planted errors yet"}</span></li>)}</ul>
          : <p className="tk-help">No crew in the agent controls planner uses an automated judge yet.</p>}
        <p className="tk-help">These come from the review thresholds in the <a href="/toolkit/agents">agent controls planner</a>, where each threshold has an owner. A judge should be wrong on {MISS_MAX}% or less of spot checks.</p>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-ht">Golden test <span className="tip-wrap">set<Tip term="golden test set">The fixed set of test cases a feature has to pass before launch and after every change. Bigger when mistakes cost more, with a share of edge cases and attacks.</Tip></span></span></h2>
        <p className="tk-help">Optional. Answer three questions to see how many test cases to write and how to split them.</p>
        <div className="ev-golden">
          <Field label="Kinds of request" hint="Different things people ask it to do, like quote a studio or quote a house"><Num label="Kinds of request" value={s.golden?.intents ?? ""} min={0} max={1000} onChange={(v) => setG({ intents: v })} /></Field>
          <Field label="What a mistake costs" hint="Sets the tests per kind: 15, 30 or 60"><Sel label="What a mistake costs" value={s.golden?.risk || "medium"} opts={RISK_TIERS.map(([k, l]) => [k, l])} onChange={(v) => setG({ risk: v })} /></Field>
          <Field label="How answers are checked" hint="A judge needs a rubric"><Sel label="How answers are checked" value={s.golden?.method || "hybrid"} opts={METHODS} onChange={(v) => setG({ method: v })} /></Field>
        </div>
        {g ? <>
          <p className="ev-gold-sum"><b>{g.total}</b> test cases: {g.split.happy} everyday, {g.split.edge} edge and {g.split.adversarial} attacks. {g.have} written so far{g.gap ? `, ${g.gap} to go` : ", enough"}.</p>
          {g.judged && <><p className="tk-help">Rubric for the judge, equal weights adding up to 100. It uses your case-based bars unless you list your own criteria, one a line.</p>
            <ul className="gd-answers">{g.rubric.map((r) => <li key={r.name}><span>{r.name}</span><b>{r.weight}</b></li>)}</ul>
            <Field wide label="Your own rubric criteria" hint="Optional, one a line, like faithfulness, tone or completeness"><Text area rows={3} label="Your own rubric criteria" value={s.golden?.criteria || ""} onChange={(v) => setG({ criteria: v })} /></Field></>}
          <p className="tk-help">{g.pass} The multipliers and the 60, 25 and 15 percent split are starting points, not a standard.</p>
        </> : <p className="tk-help">Add how many kinds of request it handles to size the set.</p>}
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>The golden test set sizes the tests before launch: kinds of request times 15, 30 or 60 by what a mistake costs, split 60% everyday, 25% edge cases and 15% attacks such as prompt injection. A judge scores each answer against a rubric whose weights add up to 100. These numbers are starting points, not a standard.</p>
        <p>Each bar's pass rate is passes over the tests that were run. Tests not run yet don't count either way.</p>
        <p>The likely range is a 95% Wilson interval: with 6 tests and 5 passes, the real rate could be anywhere from about 44% to 97%. A bar is met on the pass rate, and it holds up when even the low end of the range clears it.</p>
        <p>The weighted score gives each bar full credit when it's met and partial credit for how close it is, weighted by importance. The call is hold on any failed critical case or missed bar, then not enough tests, then passes on a small sample, then ready to ship.</p>
      </details>
    </div>
  );
}

mount(App);
