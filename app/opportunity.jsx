// Opportunity scoring (Ulwick): customers rate how important each outcome is and how satisfied
// they are today. Score = importance + the part of importance that isn't met yet. Pulls needs from
// the solution tree and sends the averaged ratings back, so the tree ranks on real survey numbers.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Field, ExportMenu, mount, Tip, useRankDeltas, Moved } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C, spread } from "./lib/report.js";
import { SAMPLE as OSAMPLE } from "./lib/ost-model.js";

import { OKEY, validOp as valid, SAMPLE, analyze, ZONES } from "./lib/opportunity-model.js";
export { OKEY, SAMPLE, analyze, ZONES };
const COLOR = Object.fromEntries(ZONES.map(([k, c]) => [k, c]));
// The grey and blue zones are too light to read as small text on the tag, so the report table writes them darker.
const TAGTEXT = { Served: "#5f666d", "Needs data": "#5f666d", Overserved: C.b };
const fmtDay = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
const srcText = (r) => [r.src.n ? `${r.src.n} people` : "", r.src.asked ? `asked ${fmtDay(r.src.asked)}` : ""].filter(Boolean).join(", ") || "Source not given";
const pm = (v) => (v == null ? "" : ` ±${v}`);
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function Plot({ rows }) {
  const W = 520, H = 360, P = 44;
  const x = (v) => P + (v / 10) * (W - 2 * P), y = (v) => H - P - (v / 10) * (H - 2 * P);
  // Score lines: imp + (imp - sat) = k  →  sat = 2·imp − k
  const zone = (k) => `M${x(0)},${y(k / 2)} L${x(2 * 10 - k)},${y(10)}`;
  const at = spread(rows.map((r) => ({ x: r.missing ? -99 : x(r.satS), y: r.missing ? -99 : y(r.impS), r: r.missing ? 0 : 11 })), { box: { x0: P, x1: W - P, y0: P, y1: H - P } });
  const area = (k) => `M${x(0)},${y(k / 2)} L${x(Math.max(0, 20 - k))},${y(10)} L${x(0)},${y(10)} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot" role="img" aria-label="Importance against satisfaction for each need">
      <path d={area(10)} className="z-under" /><path d={area(15)} className="z-urgent" />
      <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} className="frame" />
      <line x1={x(0)} y1={y(0)} x2={x(10)} y2={y(10)} className="ax" />
      <path d={zone(10)} className="ax" /><path d={zone(15)} className="ax" />
      <text x={P + 8} y={P + 16} className="ql">Urgent</text>
      <text x={x(1.2)} y={y(6.6)} className="ql">Underserved</text>
      <text x={W - P - 8} y={H - P - 8} className="ql" textAnchor="end">Overserved</text>
      <text x={W / 2} y={H - 10} className="al" textAnchor="middle">Satisfied today →</text>
      <text x={13} y={H / 2} className="al" textAnchor="middle" transform={`rotate(-90 13 ${H / 2})`}>Important →</text>
      {rows.map((r, i) => r.missing ? null : (
        <motion.g key={r.id} initial={false} animate={{ x: at[i].x, y: at[i].y }} transition={spring}>
          <circle r={11} fill={COLOR[r.zone]} fillOpacity=".9" />
          <text className="pn" textAnchor="middle" dy="4">{i + 1}</text>
        </motion.g>
      ))}
    </svg>
  );
}

function markdown(o, rows) {
  return [`# ${o.title}`, "", "| # | Need | Important | Satisfied | Score | Zone | Source |", "|---|---|---|---|---|---|---|",
    ...rows.map((r, i) => `| ${i + 1} | ${r.name} | ${r.missing ? "–" : r.imp + "%" + pm(r.src.margin.imp)} | ${r.missing ? "–" : r.sat + "%" + pm(r.src.margin.sat)} | ${fmt(r.score, 1)} | ${r.zone} | ${srcText(r)}${r.src.notes.length ? ". Check: " + r.src.notes.join("; ") : ""} |`),
    "", "Score = importance + max(importance − satisfaction, 0), each on 0 to 10. 15+ is urgent, 10 to 15 is underserved.", "± is the 95% margin in percentage points for that many answers. Fewer than 30 answers, or a survey more than 6 months old, is flagged."].join("\n");
}
function csv(rows) {
  return [["need", "important_pct", "satisfied_pct", "score", "zone", "people_answered", "asked_on", "margin_important", "margin_satisfied"], ...rows.map((r) => [`"${r.name.replace(/"/g, '""')}"`, r.imp, r.sat, fmt(r.score, 2), r.zone, r.src.n ?? "", r.src.asked, r.src.margin.imp ?? "", r.src.margin.sat ?? ""])].map((x) => x.join(",")).join("\n");
}
export function report(o, rows) {
  const W = 560, H = 360, P = 44, x = (v) => P + (v / 10) * (W - 2 * P), y = (v) => H - P - (v / 10) * (H - 2 * P);
  const at = spread(rows.map((r) => ({ x: r.missing ? -99 : x(r.satS), y: r.missing ? -99 : y(r.impS), r: r.missing ? 0 : 11 })), { box: { x0: P, x1: W - P, y0: P, y1: H - P } });
  const area = (k) => `M${x(0)},${y(k / 2)} L${x(Math.max(0, 20 - k))},${y(10)} L${x(0)},${y(10)} Z`;
  const plot = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Importance against satisfaction">
<path d="${area(10)}" fill="${C.soft}"/><path d="${area(15)}" fill="#f6d4d1"/>
<rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" fill="none" stroke="${C.line}"/>
<line x1="${x(0)}" y1="${y(0)}" x2="${x(10)}" y2="${y(10)}" stroke="${C.line}" stroke-dasharray="4 4"/>
<text x="${P + 8}" y="${P + 16}" class="q">Urgent</text><text x="${x(1.2)}" y="${y(6.6)}" class="q">Underserved</text><text x="${W - P - 8}" y="${H - P - 8}" class="q" text-anchor="end">Overserved</text>
<text x="${W / 2}" y="${H - 10}" class="s" text-anchor="middle">Satisfied today →</text><text x="14" y="${H / 2}" class="s" text-anchor="middle" transform="rotate(-90 14 ${H / 2})">Important →</text>
${rows.map((r, i) => r.missing ? "" : `<circle cx="${at[i].x}" cy="${at[i].y}" r="11" fill="${COLOR[r.zone]}"/><text x="${at[i].x}" y="${at[i].y + 4}" text-anchor="middle" class="dot">${i + 1}</text>`).join("")}</svg>`;
  const top = rows.filter((r) => r.score >= 10);
  const body = stats(ZONES.map(([z, c]) => [z, String(rows.filter((r) => r.zone === z).length), z === "Urgent" ? "bad" : z === "Underserved" ? "good" : ""])) +
    `<h2>Where each need lands</h2>${plot}<p><small>Numbers match the table. The shaded corner is where people care a lot and are poorly served.</small></p>` +
    `<h2>Opportunity score</h2>` + bars(rows.map((r, i) => ({ label: `${i + 1}. ${r.name}`, sub: r.zone, value: r.score, parts: [{ v: r.impS, c: C.a3 }, { v: r.gap, c: COLOR[r.zone] }] })), { max: 20, label: "Opportunity score out of 20" }) +
    legend([[C.a3, "Importance"], [C.a, "Unmet part of importance"]]) +
    (rows.some((r) => r.missing) ? `<h2>Evidence still needed</h2><ul>${rows.filter((r) => r.missing).map((r) => `<li><b>${esc(r.name)}</b>: ${esc(r.missing.join(" and "))}</li>`).join("")}</ul>` : "") +
    `<h2>The numbers</h2>` + table(["#", "Need", "Important", "Satisfied", "Score", "Zone"], rows.map((r, i) => [String(i + 1), esc(r.name), (r.missing ? "–" : `${r.imp}%${pm(r.src.margin.imp)}`), (r.missing ? "–" : `${r.sat}%${pm(r.src.margin.sat)}`), `<b>${fmt(r.score, 1)}</b>`, `<span class="tag" style="color:${TAGTEXT[r.zone] || COLOR[r.zone]}">${r.zone}</span>`])) +
    `<h2>Where the numbers came from</h2>` + table(["#", "Need", "Source", "Check"], rows.map((r, i) => [String(i + 1), esc(r.name), esc(srcText(r)), r.src.notes.length ? `<b style="color:${C.bad}">${esc(cap(r.src.notes.join("; ")))}</b>` : "None"])) +
    `<p><small>± is the 95% margin in percentage points for that many answers. Fewer than 30 answers, or a survey more than 6 months old, is flagged. It never changes a score.</small></p>`;
  return reportHTML({ title: o.title, kicker: "Opportunity scoring", body,
    summary: !rows.length ? "No needs are scored yet." : (top.length ? `${top.length} need${top.length > 1 ? "s score" : " scores"} 10 or more. The biggest is "${top[0].name}" at ${fmt(top[0].score, 1)} out of 20.` : "No need scores 10 or more yet. Customers feel reasonably well served.") + (rows.some((r) => r.zone === "Overserved") ? ` ${rows.filter((r) => r.zone === "Overserved").length} already beat${rows.filter((r) => r.zone === "Overserved").length > 1 ? "" : "s"} what people need, a place to save effort.` : "") + (rows.some((r) => r.src.notes.length) ? ` Check where the numbers came from for ${rows.filter((r) => r.src.notes.length).length} need${rows.filter((r) => r.src.notes.length).length > 1 ? "s" : ""}.` : "") });
}

function App() {
  const [o, setO] = useSlice(OKEY, SAMPLE, valid);
  const tree = useOther("ost", OSAMPLE, (v) => Array.isArray(v?.opps));
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => o.items.map(analyze).sort((a, b) => (a.zone === "Needs data") - (b.zone === "Needs data") || b.score - a.score), [o]);
  const deltas = useRankDeltas(rows);
  const up = (id, patch) => setO((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const pull = () => {
    const have = new Set(o.items.map((i) => i.srcId).filter(Boolean));
    const add = tree.opps.filter((p) => !have.has(p.id)).map((p) => ({ id: uid(), srcId: p.id, name: p.name, imp: Math.round(p.importance * 10), sat: Math.round(p.satisfaction * 10), n: "", asked: "" }));
    setO((s) => ({ ...s, items: [...s.items, ...add] }));
    flash(add.length ? `Added ${add.length} from the solution tree` : "Every need in the tree is already here");
  };
  const linked = rows.filter((r) => r.srcId && tree.opps.some((p) => p.id === r.srcId));
  const send = () => {
    updateOther("ost", OSAMPLE, (t) => {
      t.opps = t.opps.map((p) => { const r = linked.find((x) => x.srcId === p.id); return r ? { ...p, importance: Math.round(r.impS), satisfaction: Math.round(r.satS) } : p; });
      return t;
    }, (v) => Array.isArray(v?.opps));
    flash(`Updated ${linked.length} need${linked.length > 1 ? "s" : ""} in the solution tree`);
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Survey title" value={o.title} onChange={(e) => setO({ ...o, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull needs from the tree</button>
          <button type="button" className="btn" onClick={() => { const id = uid(); setO((s) => ({ ...s, items: [...s.items, { id, name: "New need", imp: "", sat: "", n: "", asked: "" }] })); setOpen(id); }}>Add need</button>
          <ExportMenu flash={flash} name="opportunity" report={() => report(o, rows)} markdown={() => markdown(o, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your needs with the sample?")) setO(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where each need <span className="tip-wrap">lands<Tip term="opportunity score">Importance plus the part of it that isn't met yet, both on 0 to 10. Out of 20. Above 10 is worth a look, above 15 is urgent. From Tony Ulwick's outcome-driven method.</Tip></span></span></h2>
          <Plot rows={rows} />
          <p className="kano-keys">{ZONES.map(([k, c, d]) => <span key={k} title={d}><i style={{ background: c }} />{k}</span>)}</p>
        </div>
        <div className="panel sc-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Feed the solution tree</span></h2>
          <p className="tk-help">Sends each linked need's importance and satisfaction to the solution tree, so its ranking uses what customers said.</p>
          <ul className="kano-sum">
            {ZONES.map(([z, c, d]) => <li key={z}><span className="kano-cat" style={{ "--c": c }}>{z}</span><b>{rows.filter((r) => r.zone === z).length}</b><small>{d}</small></li>)}
          </ul>
          <button type="button" className="btn primary" disabled={!linked.length} onClick={send}>Send to the solution tree</button>
          <p className="tk-help">{linked.length ? `${linked.length} need${linked.length > 1 ? "s are" : " is"} linked to the tree.` : "Pull needs from the tree to link them."} <a href="/toolkit/ost">Open the tree →</a></p>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Ratings per <span className="tip-wrap">need<Tip term="top-two-box">The share of people who picked 4 or 5 on a 1 to 5 scale. It's easier to read than an average and harder to skew.</Tip></span></span></h2>
      <p className="tk-help">Enter the share of people who rated each need very important, and the share who are very satisfied today.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, i) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head opp" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{i + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{r.name}<small>{r.srcId ? "From the solution tree" : "Added here"} · {r.src.notes.length ? <span className="rk-late">{srcText(r)}, check it</span> : srcText(r)}</small></span>
                <span className="sc-meter" aria-hidden="true"><motion.i className="imp" animate={{ width: r.impS * 5 + "%" }} transition={spring} /><motion.i style={{ background: COLOR[r.zone] }} animate={{ width: r.gap * 5 + "%" }} transition={spring} /></span>
                <span className="kano-bw"><small>Score</small><b>{fmt(r.score, 1)}</b></span>
                <span className="kano-cat" style={{ "--c": COLOR[r.zone] }}>{r.zone}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Need, in the customer's words"><Text label="Need" value={r.name} onChange={(v) => up(r.id, { name: v })} /></Field>
                  <Field label="Very important (%)" hint="Rated it 4 or 5 for importance"><Num label="Very important" min={0} max={100} value={o.items.find((x) => x.id === r.id).imp} onChange={(v) => up(r.id, { imp: v })} /></Field>
                  <Field label="Very satisfied today (%)" hint="Rated today's experience 4 or 5"><Num label="Very satisfied" min={0} max={100} value={o.items.find((x) => x.id === r.id).sat} onChange={(v) => up(r.id, { sat: v })} /></Field>
                  <Field label="People who answered" hint={r.src.n && r.src.n < 30 ? "Under 30: a hint, not proof" : r.src.margin.imp != null ? `Margin about ±${r.src.margin.imp} points` : ""}><Num label="People who answered" min={1} value={o.items.find((x) => x.id === r.id).n ?? ""} onChange={(v) => up(r.id, { n: v })} /></Field>
                  <Field label="Asked on" hint={r.src.ageDays > 180 ? "More than 6 months ago" : ""}><input type="date" className="tk-num" aria-label="Asked on" value={r.asked || ""} onChange={(e) => up(r.id, { asked: e.target.value })} /></Field>
                  <button type="button" className="tk-remove" onClick={() => { setO((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this need</button>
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
