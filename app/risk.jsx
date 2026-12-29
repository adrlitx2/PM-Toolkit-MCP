// Risk matrix: likelihood × impact before and after each plan. Pulls risks from PRDs, and sends
// each initiative's worst risk to the prioritization studio as its Delivery risk score.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, useToast, Sel, Text, Field, Dots, ExportMenu, mount, Tip, useRankDeltas, Moved } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, riskGrid, esc, C } from "./lib/report.js";
import { PKEY, SAMPLE as PSAMPLE, validP } from "./lib/initiatives.js";
import { SAMPLE as PRDSAMPLE } from "./lib/prd-model.js";
import { RKEY, validRisk, SAMPLE, RESPONSES, TRENDS, TREND_ARROW, analyze, band, BAND_COLOR, toStudioRisk, byInitiative } from "./lib/risk-model.js";
export { SAMPLE, analyze };

const L_WORDS = ["", "Rare", "Unlikely", "Possible", "Likely", "Almost certain"];
const I_WORDS = ["", "Minor", "Noticeable", "Serious", "Major", "Severe"];

function Grid({ rows, view }) {
  const S = 360, P = 40, cell = (S - P) / 5;
  const cells = [];
  for (let l = 1; l <= 5; l++) for (let i = 1; i <= 5; i++) {
    const b = band(l * i);
    cells.push(<rect key={l + "-" + i} x={P + (i - 1) * cell} y={(5 - l) * cell} width={cell - 3} height={cell - 3} rx="4" className={"rk-cell " + b.toLowerCase()} />);
  }
  // Spread risks that share a cell so every number stays readable.
  const at = (r) => view === "after" ? [+r.l2 || +r.l, +r.i2 || +r.i] : [+r.l, +r.i];
  const count = {}, seen = {};
  rows = rows.filter((r) => r.before !== "");
  rows.forEach((r) => { const key = at(r).join("-"); count[key] = (count[key] || 0) + 1; });
  const placed = rows.map((r, k) => {
    const [l, i] = at(r), key = l + "-" + i, n = (seen[key] = (seen[key] || 0) + 1) - 1, c = count[key];
    const cols = c === 1 ? 1 : c <= 4 ? 2 : 3, gap = cols === 3 ? 20 : 22, rowsN = Math.ceil(c / cols);
    const ox = (n % cols - (cols - 1) / 2) * gap, oy = (Math.floor(n / cols) - (rowsN - 1) / 2) * gap;
    return { r, k, x: P + (i - 0.5) * cell - 1.5 + ox, y: (5 - l + 0.5) * cell - 1.5 + oy };
  });
  return (
    <svg viewBox={`0 0 ${S} ${S + 26}`} className="tk-plot rk-grid" role="img" aria-label={`Risk grid, ${view === "after" ? "after" : "before"} plans`}>
      {cells}
      {placed.map(({ r, k, x, y }) => (
        <motion.g key={r.id} initial={false} animate={{ x, y }} transition={spring}>
          <circle r="10" className="rk-dot" /><text className="pn" textAnchor="middle" dy="4">{k + 1}</text>
        </motion.g>
      ))}
      <text x={P + (S - P) / 2} y={S + 18} className="al" textAnchor="middle">Impact →</text>
      <text x={13} y={(S - P) / 2} className="al" textAnchor="middle" transform={`rotate(-90 13 ${(S - P) / 2})`}>Likelihood →</text>
    </svg>
  );
}

const fmtDay = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");
// The owner's next look at the risk, and which way it was heading at the last one.
const reviewText = (r) => (r.review ? `${r.reviewState === "overdue" ? "Review overdue since" : "Next review"} ${fmtDay(r.review)}` : "No review date");
const trendText = (r) => (r.trend ? `${TREND_ARROW[r.trend]} ${r.trend}` : "Trend not set");

function markdown(k, rows, names) {
  return [`# ${k.title}`, "", "| # | Risk | Initiative | Before | After | Response | Plan | Owner | Next review | Trend |", "|---|---|---|---|---|---|---|---|---|---|",
    ...rows.map((r, n) => `| ${n + 1} | ${r.name} | ${names[r.init] || "None"} | ${r.before} (${r.band}) | ${r.after} (${r.band2}) | ${r.response} | ${r.plan} | ${r.owner} | ${r.review || "Not set"}${r.reviewState === "overdue" ? " (overdue)" : ""} | ${r.trend || "Not set"} |`),
    "", "Score = likelihood × impact, each 1 to 5. 15 and up is high, 8 to 14 is medium."].join("\n");
}
function csv(rows, names) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["risk", "initiative", "likelihood", "impact", "score", "band", "response", "plan", "owner", "likelihood_after", "impact_after", "score_after", "next_review", "trend"],
    ...rows.map((r) => [q(r.name), q(names[r.init] || ""), r.l, r.i, r.before, r.band, r.response, q(r.plan), q(r.owner), r.l2, r.i2, r.after, r.review || "", r.trend || ""])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows, names = {}) {
  const hi = rows.filter((r) => r.band === "High");
  const body = stats([["High", String(hi.length), "bad"], ["Medium", String(rows.filter((r) => r.band === "Medium").length), "warn"], ["Low", String(rows.filter((r) => r.band === "Low").length), "good"],
    ["High after plans", String(rows.filter((r) => r.band2 === "High").length), rows.some((r) => r.band2 === "High") ? "bad" : "good"]]) +
    `<h2>Before and after the plans</h2><div class="split">${riskGrid(rows.map((r) => ({ l: +r.l, i: +r.i })), { size: 250 })}${riskGrid(rows.map((r) => ({ l: +r.l2, i: +r.i2 })), { size: 250 })}</div>` +
    `<p><small>Left: today. Right: once each plan is done. Numbers match the table.</small></p>` +
    `<h2>How much each plan lowers the score</h2>` + bars(rows.map((r, n) => ({ label: `${n + 1}. ${r.name}`, sub: `${r.response} · ${r.owner || "no owner"}`, value: r.before, parts: [{ v: r.after, c: BAND_COLOR[r.band2] }, { v: r.before - r.after, c: C.line }] })), { max: 25, label: "Risk score before and after" }) +
    legend([[C.good, "Left after the plan, low"], [C.warn, "Medium"], [C.bad, "High"], [C.line, "Taken away by the plan"]]) +
    `<h2>The numbers</h2>` + table(["#", "Risk", "Initiative", "Before", "After", "Plan"], rows.map((r, n) => [String(n + 1), esc(r.name), esc(names[r.init] || "–"),
      `<b style="color:${BAND_COLOR[r.band]}">${r.before}</b>`, `<b style="color:${BAND_COLOR[r.band2]}">${r.after}</b>`, esc(`${r.response}: ${r.plan}`)])) +
    `<h2>When each owner looks again</h2>` + table(["#", "Risk", "Owner", "Next review", "Trend"], rows.map((r, n) => [String(n + 1), esc(r.name), esc(r.owner || "No owner"),
      r.review ? (r.reviewState === "overdue" ? `<b style="color:${C.bad}">${esc(fmtDay(r.review))}, overdue</b>` : esc(fmtDay(r.review))) : "Not set", esc(r.trend ? `${TREND_ARROW[r.trend]} ${r.trend}` : "Not set")]));
  const late = rows.filter((r) => r.reviewState === "overdue"), rising = rows.filter((r) => r.trend === "Rising");
  return reportHTML({ title: k.title, kicker: "Risk matrix", body,
    summary: !rows.length ? "No risks are listed yet." : (hi.length ? `${hi.length} risk${hi.length > 1 ? "s are" : " is"} high today. The biggest is "${hi[0].name}". With the plans in place, ${rows.filter((r) => r.band2 === "High").length || "none"} would stay high.` : "No risk is high today.") + (hi.some((r) => !String(r.owner || "").trim()) ? ` ${hi.filter((r) => !String(r.owner || "").trim()).length} high risk${hi.filter((r) => !String(r.owner || "").trim()).length > 1 ? "s have" : " has"} no owner yet.` : "") +
      (late.length ? ` ${late.length} review${late.length > 1 ? "s are" : " is"} overdue.` : "") + (rising.length ? ` ${rising.length} risk${rising.length > 1 ? "s are" : " is"} rising.` : "") });
}

function App() {
  const [k, setK] = useSlice(RKEY, SAMPLE, validRisk);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const prd = useOther("prd", PRDSAMPLE, (v) => v?.docs);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const view = k.view || "before";
  const rows = useMemo(() => k.items.map(analyze).sort((a, b) => (a.before === "") - (b.before === "") || (view === "after" ? b.after - a.after : 0) || b.before - a.before), [k, view]);
  const deltas = useRankDeltas(rows);
  const names = Object.fromEntries(studio.items.map((i) => [i.id, i.name]));
  const per = byInitiative(k.items);
  const up = (id, patch) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const pull = () => {
    const have = new Set(k.items.map((r) => r.prdId).filter(Boolean));
    const add = [];
    Object.entries(prd.docs).forEach(([init, d]) => (d.risks || []).forEach((r) => { if (!have.has(r.id) && r.text) add.push({ id: uid(), init: names[init] ? init : "", prdId: r.id, name: r.text, l: r.likelihood, i: r.impact, response: "Reduce", plan: r.plan || "", owner: d.owner || "", l2: r.likelihood, i2: r.impact }); }));
    setK((s) => ({ ...s, items: [...s.items, ...add] }));
    flash(add.length ? `Added ${add.length} risk${add.length > 1 ? "s" : ""} from your PRDs` : "Every PRD risk is already here");
  };
  const send = () => {
    let n = 0;
    updateOther(PKEY, PSAMPLE, (p) => { p.items = p.items.map((it) => (per[it.id] ? (n++, { ...it, risk: toStudioRisk(per[it.id].worst) }) : it)); return p; }, validP);
    flash(n ? `Updated delivery risk on ${n} studio item${n > 1 ? "s" : ""}` : "Link risks to studio items first");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Risk register title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull risks from PRDs</button>
          <button type="button" className="btn" onClick={() => { const id = uid(); setK((s) => ({ ...s, items: [...s.items, { id, init: "", name: "New risk", l: "", i: "", response: "Reduce", plan: "", owner: "", l2: "", i2: "", review: "", trend: "" }] })); setOpen(id); }}>Add risk</button>
          <ExportMenu flash={flash} name="risk" report={() => report(k, rows, names)} markdown={() => markdown(k, rows, names)} csv={() => csv(rows, names)}
            onReset={() => { if (confirm("Replace your risks with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where each risk <span className="tip-wrap">sits<Tip term="risk score">Likelihood times impact, each from 1 to 5. 15 and up is high, 8 to 14 is medium, the rest is low.</Tip></span></span></h2>
          <div className="sc-seg" role="group" aria-label="Show risks">
            {[["before", "Today"], ["after", "After the plans"]].map(([v, t]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setK({ ...k, view: v })}>{t}</button>)}
          </div>
          <Grid rows={rows} view={view} />
        </div>
        <div className="panel sc-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Feed the <span className="tip-wrap">studio<Tip term="delivery risk">The studio's 1 to 5 risk score. Each initiative gets it from its worst risk today: 20 and up is 5, 15 is 4, 10 is 3, 5 is 2.</Tip></span></span></h2>
          <ul className="rk-per">
            {studio.items.filter((it) => per[it.id]).map((it) => (
              <li key={it.id}><span>{it.name}</span><small>{per[it.id].n} risk{per[it.id].n > 1 ? "s" : ""}</small>
                <b className="rk-chip" style={{ "--c": BAND_COLOR[band(per[it.id].worst)] }}>{it.risk ?? "–"} → {toStudioRisk(per[it.id].worst)}</b></li>
            ))}
          </ul>
          <button type="button" className="btn primary" disabled={!Object.keys(per).length} onClick={send}>Send to the studio</button>
          <p className="tk-help">Shows the studio's current score, then the new one. <a href="/toolkit/prioritize">Open the studio →</a></p>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Risks and plans</span></h2>
      <p className="tk-help">Open a risk to rate it, link it to an initiative and write the plan.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, n) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head rk" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{r.name}<small>{names[r.init] || "No initiative"}{r.owner ? " · " + r.owner : ""}{r.trend ? ` · ${TREND_ARROW[r.trend]} ${r.trend}` : ""}{r.review ? <> · <span className={r.reviewState === "overdue" ? "rk-late" : undefined}>{reviewText(r)}</span></> : ""}</small></span>
                <span className="rk-move"><b className="rk-chip" style={{ "--c": BAND_COLOR[r.band] }}>{r.before}</b><i aria-hidden="true">→</i><b className="rk-chip" style={{ "--c": BAND_COLOR[r.band2] }}>{r.after}</b></span>
                <span className="kano-cat" style={{ "--c": BAND_COLOR[view === "after" ? r.band2 : r.band] }}>{view === "after" ? r.band2 : r.band}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Risk"><Text label="Risk" value={r.name} onChange={(v) => up(r.id, { name: v })} /></Field>
                  <Field label="Initiative"><Sel label="Initiative" value={r.init || ""} onChange={(v) => up(r.id, { init: v })} opts={[["", "None"], ...studio.items.map((i) => [i.id, i.name])]} /></Field>
                  <Field label="Owner"><Text label="Owner" value={r.owner} onChange={(v) => up(r.id, { owner: v })} /></Field>
                  <Field label="Owner's next review" hint={r.reviewState === "overdue" ? "Overdue" : r.reviewState === "due" ? "This week" : ""}><input type="date" className="tk-num" aria-label="Owner's next review" value={r.review || ""} onChange={(e) => up(r.id, { review: e.target.value })} /></Field>
                  <Field label="Trend since the last review"><Sel label="Trend since the last review" value={r.trend || ""} onChange={(v) => up(r.id, { trend: v })} opts={[["", "Not set"], ...TRENDS.map((t) => [t, `${TREND_ARROW[t]} ${t}`])]} /></Field>
                  <Field label="Likelihood today" hint={L_WORDS[r.l]}><Dots label="Likelihood" value={+r.l} onChange={(v) => up(r.id, { l: v })} /></Field>
                  <Field label="Impact today" hint={I_WORDS[r.i]}><Dots label="Impact" value={+r.i} onChange={(v) => up(r.id, { i: v })} /></Field>
                  <Field label="Response"><Sel label="Response" value={r.response} onChange={(v) => up(r.id, { response: v })} opts={RESPONSES} /></Field>
                  <Field label="Plan"><Text label="Plan" value={r.plan} onChange={(v) => up(r.id, { plan: v })} /></Field>
                  <Field label="Likelihood after the plan" hint={L_WORDS[r.l2]}><Dots label="Likelihood after" value={+r.l2} onChange={(v) => up(r.id, { l2: v })} /></Field>
                  <Field label="Impact after the plan" hint={I_WORDS[r.i2]}><Dots label="Impact after" value={+r.i2} onChange={(v) => up(r.id, { i2: v })} /></Field>
                  <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this risk</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

    </div>
  );
}

mount(App);
