// AI use-case picker: where AI would help most, scored on value and readiness with your own weights,
// with a suggested level of automation, hours saved, and a one-click hand-off to the prioritization studio.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Dots, Field, Slider, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, meter, esc, C, spread } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP } from "./lib/initiatives.js";
import { AKEY, validA, SAMPLE, CRIT, DEFAULT_W, MODES, MODE_NAME, SENS, ZONES, analyze, toStudio } from "./lib/aiuse-model.js";
export { SAMPLE };

const ZCOL = { "Start here": C.a, "Plan for it": C.b, "Nice to have": "#8a9199", "Park it": C.o, "Needs data": "#b7bec4" };
const ZVAR = { "Start here": "var(--accent)", "Plan for it": "var(--blue)", "Nice to have": "var(--muted)", "Park it": "var(--orange)", "Needs data": "var(--border)" };
const sensName = (k) => SENS.find((x) => x[0] === k)?.[1] || "";
const hrs = (h) => `${fmt(h)} hr${Math.round(h) === 1 ? "" : "s"} a month`;
// Hours saved stay unknown, not 0, until a use case has how often it happens and how long it takes.
const NOT_KNOWN = "not known yet: add how often it happens and how long it takes";
const savedLine = (a) => a.hours === "" ? "hours saved aren't known yet: add how often each use case happens and how long it takes." : `the plan saves about ${hrs(a.hours)}${a.hoursUnknown ? `, not counting ${a.hoursUnknown} use case${a.hoursUnknown > 1 ? "s" : ""} with no volume or time yet` : ""}.`;

function Plot({ items }) {
  const W = 520, H = 340, P = 44;
  const x = (v) => P + ((v - 0.5) / 5) * (W - 2 * P), y = (v) => H - P - ((v - 0.5) / 5) * (H - 2 * P);
  const maxH = Math.max(1, ...items.map((i) => i.hours));
  const rad = (i) => 10 + 8 * Math.sqrt(i.hours / maxH), at = spread(items.map((i) => ({ x: x(i.ready), y: y(i.value), r: rad(i) })), { box: { x0: P, x1: W - P, y0: P, y1: H - P } });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot" role="img" aria-label="Business value against readiness for each use case">
      <rect x={x(3)} y={P} width={W - P - x(3)} height={y(3) - P} className="q-win" />
      <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} className="frame" />
      <line x1={x(3)} x2={x(3)} y1={P} y2={H - P} className="ax" /><line x1={P} x2={W - P} y1={y(3)} y2={y(3)} className="ax" />
      <text x={W - P - 8} y={P + 16} className="ql" textAnchor="end">Start here</text>
      <text x={P + 8} y={P + 16} className="ql">Plan for it</text>
      <text x={W - P - 8} y={y(3) + 16} className="ql" textAnchor="end">Nice to have</text>
      <text x={P + 8} y={y(3) + 16} className="ql">Park it</text>
      <text x={W / 2} y={H - 10} className="al" textAnchor="middle">Ready today →</text>
      <text x={13} y={H / 2} className="al" textAnchor="middle" transform={`rotate(-90 13 ${H / 2})`}>Business value →</text>
      {items.map((i, n) => (
        <motion.g key={i.id} initial={false} animate={{ x: at[n].x, y: at[n].y }} transition={spring}>
          <circle r={rad(i)} fill={ZCOL[i.zone]} fillOpacity=".85" />
          <text className="pn" textAnchor="middle" dy="4">{n + 1}</text>
        </motion.g>
      ))}
    </svg>
  );
}

function markdown(s, a) {
  return [`# ${s.title}`, "", `${a.start.length} to start now · ${a.hours === "" ? "hours saved not known yet" : `about ${hrs(a.hours)} saved`}`, "",
    "| # | Use case | Team | Fit | Zone | How | Hours a month |", "|---|---|---|---|---|---|---|",
    ...a.items.map((i, n) => `| ${n + 1} | ${i.name} | ${i.team || ""} | ${fmt(i.fit)} | ${i.zone} | ${MODE_NAME[i.mode]} | ${i.hours === "" ? "not known" : fmt(i.hours)} |`), "",
    "## Weights", ...CRIT.map((c) => `- ${c.label}: ${s.weights[c.k]}`), "",
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["use_case", "team", "fit", "zone", "mode", "hours_per_month", ...CRIT.map((c) => c.k), "data", "approver"],
    ...a.items.map((i) => [q(i.name), q(i.team), fmt(i.fit, 1), i.zone, MODE_NAME[i.mode], i.hours === "" ? "" : fmt(i.hours, 1), ...CRIT.map((c) => i[c.k]), q(sensName(i.sens)), q(i.owner)])].map((r) => r.join(",")).join("\n");
}
function plotSVG(items) {
  const W = 560, H = 340, P = 40;
  const x = (v) => P + ((v - 0.5) / 5) * (W - 2 * P), y = (v) => H - P - ((v - 0.5) / 5) * (H - 2 * P);
  const maxH = Math.max(1, ...items.map((i) => i.hours));
  const rad = (i) => 10 + 8 * Math.sqrt(i.hours / maxH), at = spread(items.map((i) => ({ x: x(i.ready), y: y(i.value), r: rad(i) })), { box: { x0: P, x1: W - P, y0: P, y1: H - P } });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Business value against readiness">
<rect x="${x(3)}" y="${P}" width="${W - P - x(3)}" height="${y(3) - P}" fill="${C.soft}"/><rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" fill="none" stroke="${C.line}"/>
<line x1="${x(3)}" x2="${x(3)}" y1="${P}" y2="${H - P}" stroke="${C.line}"/><line x1="${P}" x2="${W - P}" y1="${y(3)}" y2="${y(3)}" stroke="${C.line}"/>
<text x="${W - P - 8}" y="${P + 16}" class="q" text-anchor="end">Start here</text><text x="${P + 8}" y="${P + 16}" class="q">Plan for it</text>
<text x="${W - P - 8}" y="${y(3) + 16}" class="q" text-anchor="end">Nice to have</text><text x="${P + 8}" y="${y(3) + 16}" class="q">Park it</text>
<text x="${W / 2}" y="${H - 10}" class="s" text-anchor="middle">Ready today →</text><text x="14" y="${H / 2}" class="s" text-anchor="middle" transform="rotate(-90 14 ${H / 2})">Business value →</text>
${items.map((i, n) => `<circle cx="${at[n].x}" cy="${at[n].y}" r="${rad(i)}" fill="${ZCOL[i.zone]}" fill-opacity=".85"/><text x="${at[n].x}" y="${at[n].y + 4}" text-anchor="middle" class="dot">${n + 1}</text>`).join("")}</svg>`;
}
export function report(s, a = analyze(s)) {
  const body = stats([["Use cases", String(a.items.length)], ["Start here", String(a.start.length), a.start.length ? "good" : "warn"], ["Hours saved a month", fmt(a.hours)], ["Top pick", a.top?.name || "None"]]) +
    `<h2>Ranked by fit</h2>` + table(["#", "Use case", "Fit", "", "Zone", "How", "Hours a month"], a.items.map((i, n) => [String(n + 1), esc(i.name) + (i.team ? ` <small>· ${esc(i.team)}</small>` : ""), fmt(i.fit), meter(i.fit, { color: ZCOL[i.zone] }), `<span style="color:${ZCOL[i.zone]}">${esc(i.zone)}</span>`, esc(MODE_NAME[i.mode]), fmt(i.hours)])) +
    `<h2>Value against readiness</h2>` + plotSVG(a.items) + legend(ZONES.map(([z]) => [ZCOL[z], z])) +
    `<p class="note">Readiness is the average of whether models can do it today, whether the data is ready, and how cheap a mistake is. Dot size is hours saved.</p>` +
    `<h2>Ratings</h2>` + table(["Use case", ...CRIT.map((c) => c.label), "Data it touches"], a.items.map((i) => [esc(i.name), ...CRIT.map((c) => String(i[c.k])), esc(sensName(i.sens))])) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "AI use-case picker", body,
    summary: `${a.start.length} of ${a.items.length} use cases are ready to start. The top pick is ${a.top ? `“${a.top.name}”` : "not set"}, and ${savedLine(a)}` });
}

function App() {
  const [s, setS] = useSlice(AKEY, SAMPLE, validA);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const a = useMemo(() => analyze(s), [s]);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const inStudio = (i) => studio.items.some((p) => p.id === i.pid || p.from === "ai:" + i.id);
  const send = (list) => {
    const fresh = list.filter((i) => !inStudio(i));
    if (!fresh.length) return flash("Those are already in the studio");
    updateOther(PKEY, PSAMPLE, (p) => { fresh.forEach((i) => p.items.push(toStudio(i))); return p; }, validP);
    flash(`Sent ${fresh.length} to the prioritization studio`);
  };
  const add = () => { const id = uid(); setS((x) => ({ ...x, items: [...x.items, { id, name: "New use case", team: "", volume: "", minutes: "", value: "", feas: "", data: "", safe: "", adopt: "", sens: "internal", mode: "", effort: "", owner: "" }] })); setOpen(id); };
  const pass = a.checks.filter((c) => c[1]).length;
  const startNew = a.start.filter((i) => !inStudio(i));

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add a use case</button>
          <ExportMenu flash={flash} name="ai-use-cases" report={() => report(s, a)} markdown={() => markdown(s, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your use cases with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where AI helps <span className="tip-wrap">most<Tip term="fit score">Each use case's ratings, weighted by what matters to you, on a 0 to 100 scale. A use case that rates 5 on everything scores 100.</Tip></span></span></h2>
          <div className="au-head">
            <div>{a.hours === "" ? <b className="kpi-big">–</b> : <Count className="kpi-big" value={a.hours} />}<small>{a.hours === "" ? "hours a month saved: not known until a use case has its volume and time" : `hours a month saved, from the picks as set${a.hoursUnknown ? `, not counting ${a.hoursUnknown} without volume or time` : ""}`}</small></div>
            <div><b className="kpi-big">{a.start.length}</b><small>ready to start now</small></div>
          </div>
          <LayoutGroup>
            <ol className="au-rank">
              {a.items.map((i, n) => (
                <motion.li key={i.id} layout transition={spring}>
                  <span className="tk-idx">{n + 1}</span>
                  <button type="button" className="au-name" onClick={() => setOpen(open === i.id ? null : i.id)}>
                    <b>{i.name}</b><small>{i.team ? `${i.team} · ` : ""}{MODE_NAME[i.mode]}{i.hours ? ` · ${hrs(i.hours)}` : ""}</small>
                  </button>
                  <span className="kano-cat" style={{ "--c": ZVAR[i.zone] }}>{i.zone}</span>
                  <span className="tk-badge" aria-label={`Fit ${fmt(i.fit)} of 100`}><b>{fmt(i.fit)}</b><i><motion.em animate={{ width: `${i.fit}%` }} transition={spring} /></i></span>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
          <div className="dl-adds au-send">
            <button type="button" className="btn primary" disabled={!startNew.length} onClick={() => send(a.start)}>{startNew.length ? `Send ${startNew.length} “start here” pick${startNew.length > 1 ? "s" : ""} to prioritization` : a.start.length ? "Start-here picks are in the studio" : "No start-here picks yet"}</button>
          </div>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Value against <span className="tip-wrap">readiness<Tip term="readiness">The average of three ratings: models can do it today, the data is ready, and mistakes are cheap. Above 3 means you could start building now.</Tip></span></span></h2>
          <Plot items={a.items} />
          <p className="tk-help au-keys">{ZONES.map(([z, t]) => <span key={z} title={t}><i style={{ background: ZVAR[z] }} />{z}</span>)}</p>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Use <span className="tip-wrap">cases<Tip term="use case">One task a team does today that AI could take on or speed up. Say how often it happens and how long it takes, then rate it 1 to 5 on each criterion.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.items.map((i) => (
              <motion.li key={i.id} className="kano-row lc-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
                  <span className="kano-name">{i.name}<small>{i.team || "No team"} · {fmt(i.volume)} a month · {fmt(i.minutes)} min each · {sensName(i.sens)}</small></span>
                  {inStudio(i) ? <span className="kano-cat" style={{ "--c": "var(--blue)" }}>In the studio</span> : <span className="kano-cat" style={{ "--c": ZVAR[i.zone] }}>{fmt(i.fit)}</span>}
                </button>
                <AnimatePresence initial={false}>
                  {open === i.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Use case" hint="The task, said the way the team says it"><Text label="Use case" value={i.name} onChange={(x) => up(i.id, { name: x })} /></Field>
                        <Field label="Team"><Text label="Team" value={i.team} onChange={(x) => up(i.id, { team: x })} /></Field>
                        <Field label="Times a month"><Num label="Times a month" min={0} value={i.volume} onChange={(x) => up(i.id, { volume: x })} /></Field>
                        <Field label="Minutes each today"><Num label="Minutes each" min={0} value={i.minutes} onChange={(x) => up(i.id, { minutes: x })} /></Field>
                        <Field label="Effort, person-weeks" hint="To build and launch"><Num label="Effort" min={0.5} step={0.5} value={i.effort} onChange={(x) => up(i.id, { effort: x })} /></Field>
                        {CRIT.map((c) => <div className="tk-field" key={c.k}><span>{c.label}</span><Dots label={c.label} value={i[c.k]} onChange={(x) => up(i.id, { [c.k]: x })} /><small>{c.hint}</small></div>)}
                        <Field label="Data it touches" hint="Sets who has to approve it"><Sel label="Data it touches" value={i.sens || "internal"} onChange={(x) => up(i.id, { sens: x })} opts={SENS} /></Field>
                        <Field label="Who approves its use"><Text label="Who approves its use" placeholder="A role, like the data owner" value={i.owner} onChange={(x) => up(i.id, { owner: x })} /></Field>
                        <Field label="How much the AI does" hint={`Suggested: ${MODE_NAME[i.sug].toLowerCase()}`}><Sel label="How much the AI does" value={s.items.find((x) => x.id === i.id)?.mode || ""} onChange={(x) => up(i.id, { mode: x })} opts={MODES.map(([k, t]) => [k, k ? t : `Suggested (${MODE_NAME[i.sug].toLowerCase()})`])} /></Field>
                        <div className="tk-calc"><span>Fit <b>{fmt(i.fit)}</b></span><span>Readiness <b>{fmt(i.ready, 1)}</b></span>{i.hours === "" ? <span>Saves: {NOT_KNOWN}</span> : <span>Saves <b>{fmt(i.hours)}</b> hrs a month</span>}</div>
                        <div className="dl-adds">
                          <button type="button" className="btn ghost dl-btn" disabled={inStudio(i)} onClick={() => send([i])}>{inStudio(i) ? "In the prioritization studio" : "Send to prioritization"}</button>
                        </div>
                        <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) })); setOpen(null); }}>Remove this use case</button>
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
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">What matters to <span className="tip-wrap">you<Tip term="weights">How much each rating counts in the fit score. Raise one and the use cases strong on it move up.</Tip></span></span></h2>
        <div className="au-weights">
          {CRIT.map((c) => <Slider key={c.k} label={c.label} value={s.weights[c.k]} onChange={(v) => setS((x) => ({ ...x, weights: { ...x.weights, [c.k]: v } }))} />)}
        </div>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => setS((x) => ({ ...x, weights: { ...DEFAULT_W } }))}>Reset the weights</button></div>
      </div>

    </div>
  );
}

mount(App);
