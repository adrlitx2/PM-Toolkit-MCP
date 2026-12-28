// Feature ROI: reach, effort and confidence come live from the prioritization studio, and the worst
// risk from the risk matrix discounts the return. Shows cumulative cash per feature over time and
// where the ROI order disagrees with the studio's rank.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, Slider, ExportMenu, mount, Tip, useRankDeltas, Moved } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { PKEY, SAMPLE as PSAMPLE, validP, score } from "./lib/initiatives.js";
import { RKEY, SAMPLE as RSAMPLE, validRisk, byInitiative } from "./lib/risk-model.js";
import { MKEY, SAMPLE as MSAMPLE, validM, analyze as sizeMarket } from "./lib/market-model.js";

import { ROIKEY as KEY, validROI as valid, SAMPLE, calc, marketCheck } from "./lib/roi-model.js";
import { TKEY, validT, SAMPLE as TSAMPLE, analyze as teamAnalyze } from "./lib/agentteam-model.js";
import { desc, unset } from "./lib/checks.js";
export { SAMPLE, calc, marketCheck };
const COLORS = ["#0f8f7e", "#3b6fd6", "#9a5b00", "#b42318", "#6b5bd6", "#8a9199", "#0b5c52", "#c2410c"];
const money = (v) => (v === "" || v == null ? "–" : (v < 0 ? "−$" : "$") + fmt(Math.abs(v)));
const pc = (v) => (v === "" ? "–" : `${fmt(v * 100)}%`);
const short = (v) => { const a = Math.abs(v), s = v < 0 ? "−$" : "$"; return a >= 1e6 ? s + fmt(a / 1e6, 1) + "M" : a >= 1e3 ? s + fmt(a / 1e3, a >= 1e4 ? 0 : 1) + "k" : s + fmt(a); };

function Curves({ rows, months, hi, setHi }) {
  const W = 560, H = 300, L = 58, R = 16, T = 16, B = 34;
  const all = rows.flatMap((r) => r.curve), lo = Math.min(0, ...all), top = Math.max(1, ...all);
  const x = (m) => L + (m / months) * (W - L - R), y = (v) => T + (1 - (v - lo) / (top - lo)) * (H - T - B);
  // Drop ticks that would print on top of each other (for example when nothing pays back and the top is $1).
  const ticks = [lo, 0, top / 2, top].filter((v, i, a) => a.indexOf(v) === i).filter((v, i, a) => a.slice(0, i).every((u) => Math.abs(y(u) - y(v)) > 18));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot roi-plot" role="img" aria-label="Cumulative cash for each feature by month">
      {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className={v === 0 ? "zero" : "grid"} /><text x={L - 8} y={y(v) + 4} className="al" textAnchor="end">{short(v)}</text></g>)}
      {[0, Math.round(months / 2), months].map((m) => <text key={m} x={x(m)} y={H - 12} className="al" textAnchor="middle">{m === 0 ? "Start" : `Month ${m}`}</text>)}
      {rows.map((r, k) => {
        const d = r.curve.map((v, m) => `${m ? "L" : "M"}${x(m).toFixed(1)},${y(v).toFixed(1)}`).join("");
        return <motion.path key={r.id} d={d} initial={false} animate={{ d, opacity: hi && hi !== r.id ? 0.18 : 1 }} transition={spring}
          fill="none" stroke={COLORS[k % COLORS.length]} strokeWidth={hi === r.id ? 3.5 : 2.25} strokeLinejoin="round"
          onPointerEnter={() => setHi(r.id)} onPointerLeave={() => setHi(null)} />;
      })}
    </svg>
  );
}

function markdown(s, rows) {
  return [`# ${s.title}`, "", `Cost of one person-week: ${money(s.weekCost)}. Team: ${s.team}. Horizon: ${s.months} months.`, "",
    "| # | Feature | Build cost | Monthly value | ROI | Payback |", "|---|---|---|---|---|---|",
    ...rows.map((r, i) => `| ${i + 1} | ${r.name} | ${money(r.build)} | ${money(r.monthly)} | ${pc(r.roi)} | ${r.payback && r.payback <= +s.months ? `month ${fmt(r.payback, 1)}` : `not within ${s.months} months`} |`),
    "", "Monthly value = reach per quarter ÷ 3 × adoption × value per person × confidence × (1 − worst risk ÷ 50)."].join("\n");
}
function csv(rows) {
  return [["feature", "reach_per_quarter", "effort_weeks", "confidence", "worst_risk", "value_per_person", "adoption_pct", "run_cost_month", "build_cost", "monthly_value", "roi_pct", "payback_month"],
    ...rows.map((r) => [`"${r.name.replace(/"/g, '""')}"`, r.reach, r.effort, r.conf, r.worst, r.value, r.adopt, r.run, r.build === "" ? "" : Math.round(r.build), r.monthly === "" ? "" : Math.round(r.monthly), r.roi === "" ? "" : Math.round(r.roi * 100), r.payback ? r.payback.toFixed(1) : ""])].map((x) => x.join(",")).join("\n");
}
export function report(s, rows, mc) {
  const W = 620, H = 280, L = 60, R = 16, T = 14, B = 30, months = +s.months;
  const all = rows.flatMap((r) => r.curve), lo = Math.min(0, ...all), top = Math.max(1, ...all);
  const x = (m) => L + (m / months) * (W - L - R), y = (v) => T + (1 - (v - lo) / (top - lo)) * (H - T - B);
  const chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Cumulative cash by month">
<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="${C.mute}"/><text x="${L - 8}" y="${y(0) + 4}" class="s" text-anchor="end">$0</text>
${y(0) - y(top) > 16 ? `<text x="${L - 8}" y="${y(top) + 4}" class="s" text-anchor="end">${short(top)}</text>` : ""}<text x="${L - 8}" y="${y(lo) + 4}" class="s" text-anchor="end">${short(lo)}</text>
<text x="${x(months)}" y="${H - 8}" class="s" text-anchor="end">Month ${months}</text>
${rows.map((r, k) => `<path d="${r.curve.map((v, m) => `${m ? "L" : "M"}${x(m).toFixed(1)},${y(v).toFixed(1)}`).join("")}" fill="none" stroke="${COLORS[k % COLORS.length]}" stroke-width="2.25"/>`).join("")}</svg>`;
  const best = rows[0], fast = [...rows].filter((r) => r.payback).sort((a, b) => a.payback - b.payback)[0];
  const body = stats([["Best ROI", best ? `${pc(best.roi)}` : "–", "good"], ["Fastest payback", fast ? `Month ${fmt(fast.payback, 1)}` : "–"], ["Build cost, all", money(rows.reduce((a, r) => a + (+r.build || 0), 0))], [`No payback in ${months} months`, String(rows.filter((r) => !r.payback || r.payback > months).length), "warn"]]) +
    `<h2>Cash over ${months} months</h2>${chart}` + legend(rows.map((r, k) => [COLORS[k % COLORS.length], `${k + 1}. ${r.name}`])) +
    `<h2>Return on what it costs</h2>` + bars(rows.map((r, i) => ({ label: `${i + 1}. ${r.name}`, sub: r.payback && r.payback <= months ? `Pays back in month ${fmt(r.payback, 1)}` : `Doesn't pay back in ${months} months`, value: Math.abs(r.roi * 100), shown: (r.roi < 0 ? "−" : "") + fmt(Math.abs(r.roi * 100)) + "%", color: r.roi >= 0 ? C.a : C.bad })), { unit: "%", label: "ROI percent" }) +
    (mc && mc.som ? `<h2>Against the market</h2><p>At full use the plan adds ${money(mc.yearly)} a year. Market sizing puts what you can win at ${short(mc.som)} a year.${mc.fits ? "" : " If most of that value is new sales, check the value per person: the plan claims more than the market you can win."}</p>` +
      (mc.over.length ? `<ul>${mc.over.map(({ r, s: g }) => `<li><b style="color:${C.warn}">Check</b> ${esc(r.name)} reaches ${fmt(r.reach * 4)} a year, but ${esc(g.name.toLowerCase())} has ${fmt(g.samN)} customers you can serve.</li>`).join("")}</ul>` : "") : "") +
    `<h2>The numbers</h2>` + table(["#", "Feature", "Build", "Value a month", "Confidence", "Worst risk", "ROI"], rows.map((r, i) => [String(i + 1), esc(r.name), money(r.build), money(r.monthly), (r.conf === "" ? "–" : `${Math.round(r.conf * 100)}%`), String(r.worst || "–"), `<b style="color:${r.roi >= 0 ? C.good : C.bad}">${pc(r.roi)}</b>`]));
  return reportHTML({ title: s.title, kicker: "Feature ROI", body,
    summary: (best ? `"${best.name}" returns the most for what it costs, ${pc(best.roi)} over ${months} months after confidence and risk.` : "") + (fast && best && fast !== best ? ` "${fast.name}" pays back soonest, in month ${fmt(fast.payback, 1)}.` : "") });
}

function App() {
  const [s, setS] = useSlice(KEY, SAMPLE, valid);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const risks = useOther(RKEY, RSAMPLE, validRisk);
  const market = useOther(MKEY, MSAMPLE, validM);
  const team = useOther(TKEY, TSAMPLE, validT);
  const [open, setOpen] = useState(null), [hi, setHi] = useState(null);
  const [flash, toast] = useToast();
  const rank = useMemo(() => Object.fromEntries(score(studio).map((r) => [r.id, r.rank])), [studio]);
  const per = useMemo(() => byInitiative(risks.items), [risks]);
  const rows = useMemo(() => s.items.map((it) => calc(s, it, studio.items.find((x) => x.id === it.srcId), per[it.srcId])).sort(desc("roi")), [s, studio, per]);
  const deltas = useRankDeltas(rows);
  const mk = useMemo(() => sizeMarket(market), [market]);
  const mc = useMemo(() => marketCheck(rows, mk), [rows, mk]);
  const segOpts = [["", "Not tied to a segment"], ...mk.items.map((g) => [g.id, g.name])];
  const up = (id, patch) => setS((p) => ({ ...p, items: p.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  // The agent team as a line: monthly value is the hours it saves at the team's hourly rate, running cost
  // is its AI cost, and confidence starts at 50% because the minutes behind it are estimates.
  const addAi = () => {
    const c = teamAnalyze(team).cost, v = { name: `AI agent team: ${String(team.title || "agent team").replace(/^Sample:\s*/i, "").replace(/\s*\(made-up\)\s*$/i, "")}`, reach: 3, adopt: 100, value: Math.round(c.value), run: Math.round(c.total) };
    setS((p) => { const i = p.items.findIndex((x) => x.aiTeam); if (i >= 0) { const items = [...p.items]; items[i] = { ...items[i], ...v }; return { ...p, items }; }
      return { ...p, items: [...p.items, { id: uid(), aiTeam: true, effort: "", conf: 50, ...v }] }; });
    flash("Added the agent team, from its time-saved and cost estimates");
  };
  const pull = () => {
    const have = new Set(s.items.map((i) => i.srcId).filter(Boolean));
    const add = studio.items.filter((i) => !have.has(i.id)).map((i) => ({ id: uid(), srcId: i.id, name: i.name, reach: i.reach, effort: i.effort, conf: unset(i.conf) ? "" : Math.round(+i.conf * 100), value: "", adopt: "", run: "" }));
    setS((p) => ({ ...p, items: [...p.items, ...add] }));
    flash(add.length ? `Added ${add.length} from the studio` : "Everything in the studio is already here");
  };
  const differ = rows.map((r, i) => ({ r, roiRank: i + 1, stRank: rank[r.srcId] })).filter((x) => x.stRank && Math.abs(x.stRank - x.roiRank) >= 2);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull features from the studio</button>
          <button type="button" className="btn" onClick={addAi}>Add the AI agent team</button>
          <button type="button" className="btn" onClick={() => { const id = uid(); setS((p) => ({ ...p, items: [...p.items, { id, name: "New feature", reach: "", effort: "", conf: "", value: "", adopt: "", run: "" }] })); setOpen(id); }}>Add feature</button>
          <ExportMenu flash={flash} name="roi" report={() => report(s, rows, mc)} markdown={() => markdown(s, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your features with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Cash over <span className="tip-wrap">time<Tip term="cumulative cash">Money in minus money out, added up month by month. The line dips while the team builds, then climbs once value beats running costs. Where it crosses $0 is payback.</Tip></span></span></h2>
          <Curves rows={rows} months={+s.months} hi={hi} setHi={setHi} />
          <p className="kano-keys roi-keys">{rows.map((r, k) => <button key={r.id} type="button" className="roi-key" onPointerEnter={() => setHi(r.id)} onPointerLeave={() => setHi(null)} onFocus={() => setHi(r.id)} onBlur={() => setHi(null)}><i style={{ background: COLORS[k % COLORS.length] }} />{k + 1}</button>)}</p>
        </div>
        <div className="panel sc-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Your assumptions</span></h2>
          <Slider label="Cost of one person-week" value={+s.weekCost} min={1000} max={10000} step={250} show={money} onChange={(v) => setS({ ...s, weekCost: v })} hint="Salary and overhead for one person for one week" />
          <Slider label="People building" value={+s.team} min={1} max={8} step={1} suffix="" onChange={(v) => setS({ ...s, team: v })} hint="More people ship sooner, at the same total cost" />
          <Slider label="Months to count" value={+s.months} min={6} max={36} step={6} suffix=" mo" onChange={(v) => setS({ ...s, months: v })} />
          <h3 className="tk-sub">Where ROI disagrees with the <span className="tip-wrap">studio<Tip term="studio rank">The prioritization studio's blended rank. A big gap means the money case and the scoring case point different ways, which is worth a conversation.</Tip></span></h3>
          {differ.length ? <ul className="rk-per">{differ.map(({ r, roiRank, stRank }) => <li key={r.id}><span>{r.name}</span><b>ROI #{roiRank} · studio #{stRank}</b></li>)}</ul> : <p className="tk-help">ROI and the studio agree within a place or two.</p>}
          <h3 className="tk-sub">Against the <span className="tip-wrap">market<Tip term="market check">Read from market sizing. Features that bring in new sales can't add more a year than the market you can win, or reach more customers than a segment has.</Tip></span></h3>
          {mk.items.length ? <ul className="ps-checks roi-mk">
            <li className={mc.fits ? "ok" : ""}><i aria-hidden="true">{mc.fits ? "✓" : "!"}</i><span><b>{money(mc.yearly)} a year</b> from the plan at full use, against {short(mc.som)} you can win. {mc.fits ? "It fits inside the market." : "If most of it is new sales, check the value per person."}</span></li>
            <li className={mc.over.length ? "" : "ok"}><i aria-hidden="true">{mc.over.length ? "!" : "✓"}</i><span>{mc.over.length ? <><b>{mc.over.map(({ r }) => r.name).join(", ")}</b> reach{mc.over.length === 1 ? "es" : ""} more customers a year than {mc.over.length === 1 ? "its segment has" : "their segments have"}.</> : mc.tied ? (mc.tied > 1 ? `The ${mc.tied} features tied to a segment each reach fewer customers than their segment has.` : "The feature tied to a segment reaches fewer customers than the segment has.") : "Tie a feature to a segment to check its reach."}</span></li>
          </ul> : <p className="tk-help">Add segments in <a href="/toolkit/market">market sizing</a> to check the plan against the market.</p>}
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Value per feature</span></h2>
      <p className="tk-help">Reach, effort and confidence come from the studio, and the worst risk comes from the risk matrix. Add what each person reached is worth.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, i) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")} onPointerEnter={() => setHi(r.id)} onPointerLeave={() => setHi(null)}>
              <button type="button" className="kano-head sc-head roi" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{i + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{r.name}<small>{r.missing.length ? `Needs ${r.missing.join(", ")}` : `${money(r.build)} to build · ${money(r.monthly)} a month`}{r.worst ? ` · risk ${r.worst}` : ""}{mc.seg[r.seg] ? ` · ${mc.seg[r.seg].name}` : ""}</small></span>
                <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: r.roi >= 0 ? "var(--accent)" : "#b42318" }} animate={{ width: Math.min(100, Math.abs(r.roi) * 100 / Math.max(1, Math.abs(rows[0].roi))) + "%" }} transition={spring} /></span>
                <span className="kano-bw"><small>ROI</small><b>{pc(r.roi)}</b></span>
                <span className="kano-bw"><small>Payback</small><b>{r.roi === "" ? "–" : r.payback && r.payback <= +s.months ? `${fmt(r.payback, 1)} mo` : `>${s.months} mo`}</b></span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Feature"><Text label="Feature" value={r.name} onChange={(v) => up(r.id, { name: v })} /></Field>
                  <Field label="Value per person reached ($)" hint="What one use is worth to the business"><Num label="Value per person" min={0} value={s.items.find((x) => x.id === r.id).value} onChange={(v) => up(r.id, { value: v })} /></Field>
                  <Field label="Adoption (%)" hint="Share of people reached who use it"><Num label="Adoption" min={0} max={100} value={s.items.find((x) => x.id === r.id).adopt} onChange={(v) => up(r.id, { adopt: v })} /></Field>
                  <Field label="Running cost a month ($)" hint="Hosting, messages, licenses"><Num label="Running cost" min={0} value={s.items.find((x) => x.id === r.id).run} onChange={(v) => up(r.id, { run: v })} /></Field>
                  <Field label="Market segment" hint="Who it's for, from market sizing"><Sel label="Market segment" value={mc.seg[r.seg] ? r.seg : ""} onChange={(v) => up(r.id, { seg: v })} opts={segOpts} /></Field>
                  {mc.over.some((o) => o.r.id === r.id) && <p className="tk-help wide roi-warn">It reaches {fmt(r.reach * 4)} a year, but {mc.seg[r.seg].name.toLowerCase()} has {fmt(mc.seg[r.seg].samN)} customers you can serve. <a href="/toolkit/market">Check the segment →</a></p>}
                  {r.linked ? <p className="tk-help wide">From the studio: {fmt(r.reach)} reached a quarter, {fmt(r.effort, 1)} person-weeks, {Math.round(r.conf * 100)}% confidence. <a href="/toolkit/prioritize">Change them there →</a></p> : <>
                    {r.srcId && <p className="tk-help wide">This feature isn't in the studio anymore, so set its numbers here.</p>}
                    <Field label="Reach per quarter"><Num label="Reach" min={0} value={s.items.find((x) => x.id === r.id).reach} onChange={(v) => up(r.id, { reach: v })} /></Field>
                    <Field label="Effort (person-weeks)"><Num label="Effort" min={0.5} step={0.5} value={s.items.find((x) => x.id === r.id).effort} onChange={(v) => up(r.id, { effort: v })} /></Field>
                    <Field label="Confidence (%)"><Num label="Confidence" min={0} max={100} value={s.items.find((x) => x.id === r.id).conf} onChange={(v) => up(r.id, { conf: v })} /></Field></>}
                  <button type="button" className="tk-remove" onClick={() => { setS((p) => ({ ...p, items: p.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this feature</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the math works</summary>
        <p>Monthly value is reach per quarter divided by 3, times adoption, times value per person. It's then discounted twice: by the studio's confidence, and by the worst risk on that initiative in the risk matrix (a score of 25 takes half off).</p>
        <p>Tie a feature to a segment from market sizing and its reach a year (reach per quarter × 4) is checked against the customers that segment has to serve. The plan's yearly value at full use is checked against the market you can win.</p>
        <p>Build cost is effort times the cost of a person-week. Shipping takes effort divided by the team size, in months, and value starts after that. ROI is value minus all costs, divided by all costs, over the months you choose.</p>
      </details>
    </div>
  );
}

mount(App);
