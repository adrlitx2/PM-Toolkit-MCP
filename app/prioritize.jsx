// Prioritization studio: one list of initiatives scored three ways (RICE, ICE, weighted matrix),
// blended into one rank. Inputs are shared, so each method reuses what the others already know.
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice } from "./lib/store.js";
import { spring, fmt, useToast, Slider, Num, Sel, Dots, ExportMenu, mount, Tip, useRankDeltas, Moved } from "./lib/ui.jsx";
import { useListTools } from "./lib/paste.jsx";
import { read } from "./lib/paste-model.js";
import { reportHTML, bars, legend, quadrant, stats, table, esc, C, spread } from "./lib/report.js";
import { IMPACT, CONF, CRITERIA, PROFILES, SAMPLE, PKEY, validP, score, ENABLE, enableOf, BASIS, basisOf, withDefaults, evidenceNeeded, verdict, rankLabel } from "./lib/initiatives.js";

function Plot({ ranked }) {
  const W = 520, H = 320, P = 36;
  const maxE = Math.max(4, ...ranked.map((r) => r.effort));
  const x = (e) => P + (Math.min(e, maxE) / maxE) * (W - 2 * P);
  const y = (v) => H - P - (v / 3) * (H - 2 * P);
  const midX = x(maxE / 2), midY = y(1.5);
  const shown = ranked.filter((r) => [r.effort, r.impact, r.conf].every((v) => v !== "" && v != null) && Number.isFinite(+r.effort) && Number.isFinite(r.impact * r.conf));
  const at = spread(shown.map((r) => ({ x: x(r.effort), y: y(r.impact * r.conf), r: 9 + (r.total / 100) * 9 })), { box: { x0: P, x1: W - P, y0: P, y1: H - P } });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot" role="img" aria-label="Impact against effort for each initiative">
      <rect x={P} y={P} width={midX - P} height={midY - P} className="q q-win" />
      <text x={P + 8} y={P + 16} className="ql">Quick wins</text>
      <text x={W - P - 8} y={P + 16} className="ql" textAnchor="end">Big bets</text>
      <text x={P + 8} y={H - P - 8} className="ql">Fill-ins</text>
      <text x={W - P - 8} y={H - P - 8} className="ql" textAnchor="end">Money pits</text>
      <line x1={midX} x2={midX} y1={P} y2={H - P} className="ax" /><line x1={P} x2={W - P} y1={midY} y2={midY} className="ax" />
      <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} className="frame" />
      <text x={W / 2} y={H - 8} className="al" textAnchor="middle">Effort, person-weeks →</text>
      <text x={12} y={H / 2} className="al" textAnchor="middle" transform={`rotate(-90 12 ${H / 2})`}>Impact × confidence →</text>
      {shown.map((r, i) => (
        <motion.g key={r.id} initial={false} animate={{ x: at[i].x, y: at[i].y }} transition={spring}>
          <circle r={9 + (r.total / 100) * 9} className="pt" />
          <text className="pn" textAnchor="middle" dy="4">{r.rank}</text>
        </motion.g>
      ))}
    </svg>
  );
}

// Guess or fact, under a number someone can check. Pressing the one that's on takes the mark off.
function Basis({ it, k, set }) {
  if (it[k] === "" || it[k] == null) return null;
  const on = basisOf(it, k);
  return (
    <div className="tk-basis" role="group" aria-label={`Is this ${k} a guess or a fact?`}>
      {[["guess", "Guess"], ["fact", "Fact"]].map(([m, l]) => <button key={m} type="button" aria-pressed={on === m} className={on === m ? "on" : ""} onClick={() => set(on === m ? "" : m)}>{l}</button>)}
    </div>
  );
}

// Where WSJF and the blend disagree by two places or more, in plain words.
function wsjfGaps(ranked) {
  return ranked.filter((r) => Number.isFinite(r.wsjf) && Math.abs(r.wsjfRank - r.rank) >= 2).map((r) => r.wsjfRank < r.rank
    ? `${r.name} is #${r.wsjfRank} by WSJF but #${r.rank} in the blend: waiting on it costs a lot for its size.`
    : `${r.name} is #${r.wsjfRank} by WSJF but #${r.rank} in the blend: it's big for what delay costs.`);
}
const fin = (r) => Number.isFinite(r.wsjf);
// How firm the ranking is, for the Markdown export.
const firmLines = (v) => v.status === "Firm" ? [`**${v.headline}**`, ``]
  : [`## ${v.status === "Not ranked" ? "Not ranked yet" : "Provisional ranking"}`, ``, v.headline, ``, ...v.reasons.map((x) => `- ${x}`), ``, `To firm it up:`, ...v.firm_up.map((x) => `- ${x}`), ``];
const firmHTML = (v) => v.status === "Firm" ? `<p><b>${esc(v.headline)}</b></p>`
  : `<div class="callout"><p><b>${v.status === "Not ranked" ? "Not ranked yet" : "Provisional ranking"}</b>: ${esc(v.headline.replace(/^(Provisional|Not ranked): /, ""))}</p><ul>${v.reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p><b>To firm it up</b></p><ul>${v.firm_up.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
const markOf = (r, k) => (r.marks?.[k] ? `<br><small>${r.marks[k] === "not marked" ? "not marked" : r.marks[k]}</small>` : "");
const needLine = (n) => `${n.name}: needs ${n.missing.join(", ")}`;
function markdown(state, ranked) {
  const need = evidenceNeeded(ranked);
  const lines = [`# Prioritization decision`, ``, `Scenario: ${state.scenario}`, ``,
    `Blend: RICE ${state.methods.rice}%, ICE ${state.methods.ice}%, weighted matrix ${state.methods.matrix}%.`,
    `Matrix weights: ${CRITERIA.map((c) => `${c.label} ${state.weights[c.k]}%`).join(", ")}.`, ``,
    ...firmLines(verdict(ranked, withDefaults(state).defaulted)),
    `| Rank | Initiative | Score | RICE | ICE | Matrix | WSJF | MoSCoW |`, `|---|---|---|---|---|---|---|---|`,
    ...ranked.map((r) => `| ${r.evidence === "None" ? "–" : r.rank} | ${r.name} | ${fmt(r.total)} | ${fmt(r.rice)} | ${fmt(r.ice)} | ${fmt(r.matrix)} | ${fin(r) ? `${fmt(r.wsjf, 2)} (#${r.wsjfRank})` : "–"} | ${r.moscow || r.autoMoscow} |`),
    ``, `## Why this order`, ...ranked.map((r) => `- ${rankLabel(r)} ${r.name}: ${r.why}`),
    ...(need.length ? [``, `## Evidence still needed`, ...need.map((n) => `- ${needLine(n)}`)] : []),
    ``, `WSJF cross-check: cost of delay (customer value + urgency + risk reduction or opportunity, each 1 to 5) divided by effort in person-weeks. It doesn't change the rank above.`, ...wsjfGaps(ranked).map((g) => `- ${g}`)];
  return lines.join("\n");
}
export function report(input, ranked) {
  const { state, defaulted } = withDefaults(input), need = evidenceNeeded(ranked), v = verdict(ranked, defaulted);
  const top = ranked[0];
  const counts = ["Must", "Should", "Could", "Won't"].map((m) => [m, ranked.filter((r) => (r.moscow || r.autoMoscow) === m).length]);
  const body = stats([["Initiatives", String(ranked.length)], [v.status === "Firm" ? "Top pick" : "Leads for now", top && top.evidence !== "None" ? top.name : "None"], ["Ranking", v.status], ["Top score", top ? fmt(top.total) : "–"], ["Blend", `${state.methods.rice} / ${state.methods.ice} / ${state.methods.matrix}`]]) +
    `<h2>How firm this ranking is</h2>` + firmHTML(v) +
    `<h2>Ranking</h2><p>Each bar shows how much of the score came from each method.</p>` +
    bars(ranked.map((r) => ({ label: `${r.evidence === "None" ? "–" : `#${r.rank}`} ${r.name}`, sub: `${r.moscow || r.autoMoscow} · ${fmt(r.effort, 1)} wk`, value: r.total, parts: [{ v: r.parts.rice, c: C.a }, { v: r.parts.ice, c: C.a2 }, { v: r.parts.matrix, c: C.a3 }] })), { max: 100, label: "Blended score by initiative" }) +
    legend([[C.a, `RICE ${state.methods.rice}%`], [C.a2, `ICE ${state.methods.ice}%`], [C.a3, `Weighted matrix ${state.methods.matrix}%`]]) +
    `<h2>Why this order</h2>` + table(["#", "Initiative", "Evidence", "Why"], ranked.map((r) => [r.evidence === "None" ? "–" : `#${r.rank}`, esc(r.name), r.evidence === "Full" ? "Complete" : r.evidence === "Partial" ? `Partial, ${r.coverage}%` : "Not scored", esc(r.why)])) +
    (need.length ? `<h2>Evidence still needed</h2><p>These items can't be ranked fairly until the missing numbers are in. Missing numbers never lift an item: anything not fully scored sits below the fully scored items.</p><ul>${need.map((n) => `<li><b>${esc(n.name)}</b>: ${esc(n.missing.join(", "))}</li>`).join("")}</ul>` : "") +
    `<h2>Impact against effort</h2>` + quadrant(ranked.filter((r) => [r.effort, r.impact, r.conf].every((v) => v !== "" && v != null) && Number.isFinite(+r.effort) && Number.isFinite(r.impact * r.conf)).map((r) => ({ x: r.effort, y: r.impact * r.conf, t: r.rank, r: r.total / 100 })), { ymax: 3 }) +
    `<h2>What the matrix cares about</h2>` + bars(CRITERIA.map((c) => ({ label: c.label, value: state.weights[c.k] || 0 })), { max: 100, unit: "%", label: "Matrix weights" }) +
    `<h2>MoSCoW</h2>` + stats(counts.map(([m, k]) => [m, String(k)])) +
    `<h2>Cross-check: WSJF</h2><p>Weighted Shortest Job First, from SAFe: cost of delay (customer value + urgency + risk reduction or opportunity, each 1 to 5) divided by effort in person-weeks. It doesn't change the blended rank.</p>` +
    table(["WSJF order", "Initiative", "Cost of delay", "Effort", "WSJF", "Blend rank"], ranked.filter(fin).sort((a, b) => a.wsjfRank - b.wsjfRank).map((r) => [`#${r.wsjfRank}`, esc(r.name), String(r.cod), `${fmt(r.effort, 1)} wk`, `<b>${fmt(r.wsjf, 2)}</b>`, `#${r.rank}`])) +
    (wsjfGaps(ranked).length ? `<ul>${wsjfGaps(ranked).map((g) => `<li>${esc(g)}</li>`).join("")}</ul>` : `<p>WSJF agrees with the blend to within one place for every initiative.</p>`) +
    `<h2>The numbers</h2>` + table(["#", "Initiative", "Reach", "Impact", "Conf.", "Effort", "RICE", "ICE", "Matrix", "WSJF", "Score"],
      ranked.map((r) => [r.rank, esc(r.name), `<span class="n">${fmt(r.reach)}</span>${markOf(r, "reach")}`, `${r.impact ?? "–"}${markOf(r, "impact")}`, Number.isFinite(+r.conf) && r.conf !== "" ? `${Math.round(r.conf * 100)}%` : "–", `${fmt(r.effort, 1)} wk${markOf(r, "effort")}`, fmt(r.rice), fmt(r.ice), fmt(r.matrix), fmt(r.wsjf, 2), `<b>${fmt(r.total)}</b>`]));
  return reportHTML({ title: state.scenario || "Prioritization decision", kicker: "Prioritization decision", summary: !top ? "" : top.evidence === "None" ? `No initiative can be ranked yet: each one is missing numbers. See Evidence still needed.`
    : v.status === "Provisional" ? `Provisional: ${top.name} leads for now with ${fmt(top.total)} out of 100, but the evidence is too thin for a firm pick. See How firm this ranking is for why and what would firm it up.`
    : `${top.name} ranks first with a blended score of ${fmt(top.total)} out of 100.${ranked[1] && ranked[1].evidence === "Full" && top.total - ranked[1].total < 5 ? ` It's a close call with ${ranked[1].name}, so check the inputs before you commit.` : ""}${need.length ? ` ${need.length} item${need.length === 1 ? " is" : "s are"} missing numbers and sit${need.length === 1 ? "s" : ""} below the fully scored ones until they're filled in.` : ""}`, body });
}
function csv(ranked) {
  const head = ["rank", "initiative", "score", "rice", "ice", "matrix", "wsjf", "wsjf_rank", "cost_of_delay", "reach", "impact", "confidence", "effort", "ease", "risk_reduction_or_opportunity", "moscow", ...BASIS.map(([k]) => `${k}_basis`)];
  const rows = ranked.map((r) => [r.rank, `"${r.name.replace(/"/g, '""')}"`, fmt(r.total, 1), fmt(r.rice, 1), fmt(r.ice, 1), fmt(r.matrix, 1), fin(r) ? r.wsjf.toFixed(2) : "", r.wsjfRank ?? "", r.cod, r.reach, r.impact, r.conf, r.effort, r.ease, enableOf(r), r.moscow || r.autoMoscow, ...BASIS.map(([k]) => basisOf(r, k))]);
  return [head, ...rows].map((r) => r.join(",")).join("\n");
}

// The headings a pasted list can use. Every score has to fit its field exactly, or it stays blank.
const DOTS = "Use a whole number from 1 to 5.";
const PASTE_FIELDS = [
  { k: "name", label: "Initiative", name: true, names: ["name", "initiatives", "feature", "features", "item", "title", "idea", "project", "epic", "summary", "what"], read: read.text() },
  { k: "reach", label: "Reach", names: ["reach per quarter", "users", "customers", "accounts"], read: read.num(0), rule: "Use a number of people or accounts." },
  { k: "impact", label: "Impact", read: read.opts(IMPACT), rule: "Use Massive, High, Medium, Low or Minimal, or 3, 2, 1, 0.5 or 0.25.", show: (v) => IMPACT.find((x) => x[0] === v)?.[1] },
  { k: "conf", label: "Confidence", names: ["conf", "confidence %"], read: read.opts(CONF, { 100: 1, 80: 0.8, 50: 0.5 }), rule: "Use High, Medium or Low, or 100%, 80% or 50%.", show: (v) => CONF.find((x) => x[0] === v)?.[1] },
  { k: "effort", label: "Effort", names: ["effort weeks", "effort person weeks", "person weeks", "weeks", "size"], read: read.num(0.25), rule: "Use person-weeks, 0.25 or more." },
  { k: "ease", label: "Ease", read: read.num(1, 10), rule: "Use a number from 1 to 10." },
  ...CRITERIA.map((c) => ({ k: c.k, label: c.label, names: [c.k], read: read.dots(), rule: DOTS })),
  { k: "enable", label: ENABLE.label, names: ["risk reduction", "opportunity", "enable"], read: read.dots(), rule: DOTS },
  { k: "moscow", label: "MoSCoW", names: ["priority", "moscow priority"], read: read.opts(["Must", "Should", "Could", "Won't"], { wont: "Won't" }), rule: "Use Must, Should, Could or Won't." },
];
const BLANK_ITEM = () => ({ id: uid(), name: "", reach: "", impact: "", conf: "", effort: "", ease: "", value: "", fit: "", urgency: "", risk: "", enable: "", moscow: "" });

function App() {
  const [s, setS] = useSlice(PKEY, SAMPLE, validP);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const ranked = useMemo(() => score(s), [s]);
  const v = useMemo(() => verdict(ranked, withDefaults(s).defaulted), [ranked, s]);
  const moved = useRankDeltas(ranked);
  const set = (patch) => setS((p) => ({ ...p, ...patch }));
  const setItem = (id, patch) => setS((p) => ({ ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));

  // A new number needs a new mark, so changing one takes its mark off.
  const setNum = (it, k, v) => setItem(it.id, { [k]: v, basis: { ...Object.fromEntries(BASIS.map(([b]) => [b, basisOf(it, b)])), [k]: "" } });
  const setBasis = (it, k, m) => setItem(it.id, { basis: { ...Object.fromEntries(BASIS.map(([b]) => [b, basisOf(it, b)])), [k]: m } });

  const lt = useListTools({ items: s.items, sample: SAMPLE().items, fields: PASTE_FIELDS, noun: { one: "initiative", many: "initiatives" },
    make: (row) => ({ ...BLANK_ITEM(), ...row }),
    apply: (items, { cleared }) => setS((p) => ({ ...p, items, scenario: cleared && p.scenario === SAMPLE().scenario ? "My list" : p.scenario })),
    snapshot: () => s, restore: (old) => setS(old),
    note: s.deriveEase ? "Ease is worked out from effort, so an Ease column is only used if you turn that off" : "" });

  const add = () => { const id = uid(); setS((p) => ({ ...p, items: [...p.items, { id, name: "New initiative", reach: "", impact: "", conf: "", effort: "", ease: "", value: "", fit: "", urgency: "", risk: "", enable: "", moscow: "" }] })); setOpen(id); };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Scenario name" value={s.scenario} onChange={(e) => set({ scenario: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add initiative</button>
          {lt.buttons}
          <ExportMenu flash={flash} name="prioritization" report={() => report(s, ranked)} markdown={() => markdown(s, ranked)} csv={() => csv(ranked)}
            onReset={() => { if (confirm("Replace your list with the sample scenario?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}
      {lt.panel}

      <div className="tk-grid">
        <section className="tk-col">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">List what you could build</span></h2>
          <p className="tk-help">Open an initiative to score it. Every input feeds more than one method, so you only enter each number once. Mark reach, impact and effort as a <span className="tip-wrap">guess or a fact<Tip term="guess or fact">It's a fact when you can point to where it came from, like usage data, a test or the team's own estimate for effort. Marks don't change the score. The ranking is only called firm when the numbers behind the top two are facts.</Tip></span>.</p>
          <ol className="tk-items">
            {s.items.map((it, idx) => {
              const r = ranked.find((x) => x.id === it.id);
              const isOpen = open === it.id;
              return (
                <li key={it.id} className={"tk-item" + (isOpen ? " open" : "")}>
                  <button type="button" className="tk-item-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : it.id)}>
                    <span className="tk-idx" aria-hidden="true">{idx + 1}</span>
                    <span className="tk-name">{it.name}<small>{r.evidence === "None" ? "Not scored yet" : `${fmt(it.reach)} reach · ${fmt(it.effort, 1)} wk · ${rankLabel(r) === "Not ranked" ? "not ranked" : `ranked #${r.rank}`}`}</small></span>
                    <span className={"tk-tag m-" + (it.moscow || r.autoMoscow).replace("'", "").toLowerCase()}>{it.moscow || r.autoMoscow}</span>
                    <span className="tk-badge" aria-label={r.evidence === "None" ? "Not scored yet" : `Score ${fmt(r.total)} of 100`}><b>{r.evidence === "None" ? "–" : fmt(r.total)}</b><i><motion.em animate={{ width: Math.min(100, r.total) + "%" }} transition={spring} /></i></span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                        <label className="tk-field wide"><span>Name</span><input value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value })} /></label>
                        <div className="tk-fb"><label className="tk-field"><span>Reach per quarter</span><Num label="Reach" value={it.reach} onChange={(v) => setNum(it, "reach", v)} /><small>People or accounts affected</small></label><Basis it={it} k="reach" set={(m) => setBasis(it, "reach", m)} /></div>
                        <div className="tk-fb"><label className="tk-field"><span>Impact</span><Sel numeric label="Impact" value={it.impact} opts={IMPACT} onChange={(v) => setNum(it, "impact", v)} /><small>Per person reached</small></label><Basis it={it} k="impact" set={(m) => setBasis(it, "impact", m)} /></div>
                        <label className="tk-field"><span>Confidence</span><Sel numeric label="Confidence" value={it.conf} opts={CONF} onChange={(v) => setItem(it.id, { conf: v })} /><small>How sure the evidence is</small></label>
                        <div className="tk-fb"><label className="tk-field"><span>Effort, person-weeks</span><Num label="Effort" value={it.effort} min={0.25} step={0.5} onChange={(v) => setNum(it, "effort", v)} /><small>Everyone's time, design to launch</small></label><Basis it={it} k="effort" set={(m) => setBasis(it, "effort", m)} /></div>
                        {!s.deriveEase && <label className="tk-field"><span>Ease, 1 to 10</span><Num label="Ease" value={it.ease} min={1} onChange={(v) => setItem(it.id, { ease: Math.max(1, Math.min(10, v)) })} /></label>}
                        {CRITERIA.map((c) => (
                          <div className="tk-field" key={c.k}><span>{c.label}</span><Dots label={c.label} value={it[c.k]} onChange={(v) => setItem(it.id, { [c.k]: v })} /><small>{c.hint}</small></div>
                        ))}
                        <div className="tk-field"><span>{ENABLE.label}</span><Dots label={ENABLE.label} value={it.enable === "" ? 0 : enableOf(it)} onChange={(v) => setItem(it.id, { enable: v })} /><small>{ENABLE.hint}. Only the WSJF check uses it</small></div>
                        <label className="tk-field"><span>MoSCoW</span>
                          <select className="tk-sel" value={it.moscow} onChange={(e) => setItem(it.id, { moscow: e.target.value })}>
                            <option value="">Auto ({r.autoMoscow})</option>{["Must", "Should", "Could", "Won't"].map((m) => <option key={m}>{m}</option>)}
                          </select></label>
                        <div className="tk-calc">
                          <span>RICE <b>{fmt(r.rice)}</b></span><span>ICE <b>{fmt(r.ice)}</b></span><span>Matrix <b>{fmt(r.matrix)}</b></span><span>WSJF <b>{fmt(r.wsjf, 2)}</b></span><span>Ease <b>{fmt(r.ease, 1)}</b>{s.deriveEase ? " (from effort)" : ""}</span>
                        </div>
                        <button type="button" className="tk-remove" onClick={() => { setS((p) => ({ ...p, items: p.items.filter((i) => i.id !== it.id) })); setOpen(null); }}>Remove this initiative</button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>
          {!s.items.length && <p className="pl-empty">Your list is empty. Add an initiative, or paste your list from a spreadsheet.</p>}
        </section>

        <section className="tk-col">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Say what matters</span></h2>
          <div className="tk-profiles" role="group" aria-label="Weight presets">
            {Object.keys(PROFILES).map((k) => (
              <button key={k} type="button" aria-pressed={s.profile === k} className={"chip" + (s.profile === k ? " on" : "")}
                onClick={() => set({ profile: k, ...structuredClone(PROFILES[k]) })}>{k}</button>
            ))}
          </div>
          <h3 className="tk-sub">How much each method <span className="tip-wrap">counts<Tip term="RICE and ICE">RICE is reach × impact × confidence ÷ effort. ICE is impact × confidence × ease. The weighted matrix scores your own criteria. These sliders set how much each counts in the final rank.</Tip></span></h3>
          <Slider label="RICE: reach × impact × confidence ÷ effort" value={s.methods.rice} onChange={(v) => set({ profile: "Custom", methods: { ...s.methods, rice: v } })} />
          <Slider label="ICE: impact × confidence × ease" value={s.methods.ice} onChange={(v) => set({ profile: "Custom", methods: { ...s.methods, ice: v } })} />
          <Slider label="Weighted matrix: your criteria below" value={s.methods.matrix} onChange={(v) => set({ profile: "Custom", methods: { ...s.methods, matrix: v } })} />
          <div className="tk-split" aria-hidden="true">
            <span className="m-rice" style={{ flexGrow: s.methods.rice }} /><span className="m-ice" style={{ flexGrow: s.methods.ice }} /><span className="m-matrix" style={{ flexGrow: s.methods.matrix }} />
          </div>
          <h3 className="tk-sub">Matrix <span className="tip-wrap">criteria<Tip term="weights">How much each criterion counts. Raise a weight and that criterion moves the ranking more.</Tip></span></h3>
          {CRITERIA.map((c) => <Slider key={c.k} label={c.label} hint={c.hint} value={s.weights[c.k]} onChange={(v) => set({ profile: "Custom", weights: { ...s.weights, [c.k]: v } })} />)}
          <label className="tk-check"><input type="checkbox" checked={s.deriveEase} onChange={(e) => set({ deriveEase: e.target.checked })} /> Work out ICE's ease from effort</label>

        </section>

      </div>
        <section className="tk-col wide">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">See the trade-offs</span></h2>
          {v.status === "Firm" ? <p className="tk-help pr-firm">{v.headline}</p> : (
            <div className="pr-verdict" role="note">
              <p><b>{v.status === "Not ranked" ? "Not ranked yet" : "Provisional ranking"}</b>: {v.headline.replace(/^(Provisional|Not ranked): /, "")}</p>
              <ul>{v.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
              <p><b>To firm it up</b></p>
              <ul>{v.firm_up.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>)}
          <LayoutGroup>
            <ol className="tk-rank-list">
              {ranked.map((r) => (
                <motion.li key={r.id} layout transition={spring} className={"tk-rrow" + (moved[r.id] ? " moved" : "")}>
                  <span className="tk-rank">{r.evidence === "None" ? "–" : `#${r.rank}`}<Moved d={moved[r.id]} t={moved._t} /></span>
                  <span className="tk-rname">{r.name}<small>{r.moscow || r.autoMoscow}{r.evidence !== "Full" ? ` · needs ${r.missing.length} input${r.missing.length === 1 ? "" : "s"}` : ""}</small></span>
                  <span className="tk-bar-stack" title={`RICE ${fmt(r.parts.rice)} + ICE ${fmt(r.parts.ice)} + matrix ${fmt(r.parts.matrix)}`}>
                    <motion.span className="m-rice" initial={{ width: 0 }} animate={{ width: `${r.parts.rice}%` }} transition={spring} />
                    <motion.span className="m-ice" initial={{ width: 0 }} animate={{ width: `${r.parts.ice}%` }} transition={spring} />
                    <motion.span className="m-matrix" initial={{ width: 0 }} animate={{ width: `${r.parts.matrix}%` }} transition={spring} />
                  </span>
                  <b className="tk-total">{r.evidence === "None" ? "–" : fmt(r.total)}</b>
                </motion.li>
              ))}
            </ol>
          </LayoutGroup>
          <p className="tk-keys"><span className="k m-rice" />RICE <span className="k m-ice" />ICE <span className="k m-matrix" />Matrix</p>
          <Plot ranked={ranked} />
          <h3 className="tk-sub"><span className="tip-wrap">Cross-check with WSJF<Tip term="WSJF">Weighted Shortest Job First, from SAFe: cost of delay divided by job size. It shows which work is costly to wait on for its size. It doesn&#39;t change the rank above.</Tip></span></h3>
          <ol className="pr-wsjf">
            {ranked.filter(fin).sort((a, b) => a.wsjfRank - b.wsjfRank).map((r) => (
              <li key={r.id} className={Math.abs(r.wsjfRank - r.rank) >= 2 ? "gap" : ""}><span>{r.name}</span><small>cost of delay {r.cod} ÷ {fmt(r.effort, 1)} wk</small><b>{fmt(r.wsjf, 2)}</b><em>#{r.rank} in the blend</em></li>
            ))}
          </ol>
          {wsjfGaps(ranked).length ? <ul className="pr-wsjf-notes">{wsjfGaps(ranked).map((g) => <li key={g}>{g}</li>)}</ul> : <p className="tk-help">WSJF agrees with the blend to within one place for every initiative.</p>}
          <p className="tk-next">Next: <a href="/toolkit/roadmap">turn this rank into a Now, Next, Later roadmap</a> or <a href="/toolkit/prd">write a PRD for the top pick</a>. Both read this list, so there's nothing to copy over.</p>
        </section>
    </div>
  );
}

mount(App);
