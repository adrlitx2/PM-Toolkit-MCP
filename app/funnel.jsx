// AARRR funnel: count each stage, see the conversion of every step against its target and last
// period, find the step that leaks the most and see what fixing it would be worth.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C, clip } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, score as rank } from "./lib/initiatives.js";
import { RSAMPLE, validR, plan } from "./lib/roadmap-model.js";
import { OKEY, validO, SAMPLE as OSAMPLE } from "./lib/okr-model.js";
import { FKEY, validF, SAMPLE, STAGES, analyze, whatIf } from "./lib/funnel-model.js";
export { SAMPLE };

// Theme colors, so the numbers keep their contrast in dark mode too.
const GOOD = "var(--accent)", WARN = "var(--orange)";
const p1 = (v) => (v == null ? "–" : fmt(v * 100, v * 100 < 10 ? 1 : 0) + "%");
const width = (n, max) => (n > 0 && max > 0 ? 16 + 84 * (Math.log10(n + 1) / Math.log10(max + 1)) : 4);
const stepOk = (s) => s.target ? s.conv >= s.target / 100 : null;

function Funnel({ a }) {
  const max = Math.max(1, +a.st[0].now || 0);
  return (
    <ol className="fn-chart">
      {a.st.map((s) => {
        const ok = stepOk(s), worst = a.worst?.i === s.i;
        return (
          <li key={s.i}>
            {s.i > 0 && <div className={"fn-step" + (worst ? " worst" : "")}>
              <span className="fn-conv" style={{ color: ok === false ? WARN : ok ? GOOD : undefined }}>{p1(s.conv)}</span>
              <span>{s.target ? `convert, target ${fmt(s.target)}%` : "convert"}{s.convLast != null && s.conv != null ? ` · ${s.conv >= s.convLast ? "up" : "down"} from ${p1(s.convLast)}` : ""}</span>
              {worst && <b>Leakiest step</b>}
            </div>}
            <div className="fn-row">
              <span className="fn-name"><b>{s.name}</b><small>{s.def || s.line}</small></span>
              <span className="fn-track"><motion.span initial={false} animate={{ width: width(+s.now || 0, max) + "%" }} transition={spring} className={worst ? "worst" : ""} /></span>
              <span className="fn-n"><b>{fmt(s.now)}</b>{s.change != null && <small className={s.change >= 0 ? "up" : "down"}>{s.change >= 0 ? "+" : ""}{fmt(s.change * 100)}%</small>}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function markdown(f, a) {
  return [`# ${f.title}`, "", `${f.period}, compared with ${f.prev}. ${p1(a.overall)} of people who find you end up referring someone.`, "",
    "| Stage | Who counts | Now | Last | Step conversion | Target |", "|---|---|---|---|---|---|",
    ...a.st.map((s) => `| ${s.name} | ${s.def} | ${s.now} | ${s.last} | ${s.i ? p1(s.conv) : "–"} | ${s.target ? s.target + "%" : "–"} |`), "",
    a.worst ? `Leakiest step: ${a.worst.name}.` : "", "", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["stage", "who_counts", "now", "last", "step_conversion_pct", "target_pct"], ...a.st.map((s) => [s.name, q(s.def), s.now, s.last, s.conv == null ? "" : fmt(s.conv * 100, 1), s.target || ""])].map((r) => r.join(",")).join("\n");
}
export function report(f, a = analyze(f)) {
  const max = Math.max(1, +a.st[0].now || 0), W = 640, rowH = 58;
  const svg = `<svg viewBox="0 0 ${W} ${a.st.length * rowH}" width="100%" role="img" aria-label="Funnel">` + a.st.map((s, i) => {
    const w = (width(+s.now || 0, max) / 100) * 370, y = i * rowH, worst = a.worst?.i === s.i;
    return `<text x="0" y="${y + 24}" class="l">${esc(s.name)}</text><text x="0" y="${y + 40}" class="s">${esc(clip(s.def, 36))}</text>` +
      `<rect x="${200 + (370 - w) / 2}" y="${y + 10}" width="${w}" height="30" rx="4" fill="${worst ? C.warn : C.a}"/>` +
      `<text x="${W}" y="${y + 30}" text-anchor="end" class="v">${fmt(s.now)}</text>` +
      (i ? `<text x="385" y="${y + 6}" text-anchor="middle" class="s">${p1(s.conv)} convert</text>` : "");
  }).join("") + `</svg>`;
  const body = stats([["End to end", p1(a.overall)], ["Leakiest step", a.worst ? a.worst.name : "–", "warn"], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`]]) +
    `<h2>${esc(f.period)}</h2>${svg}` + legend([[C.a, "Stage"], [C.warn, "The step that leaks the most"]]) +
    `<p><small>Bar widths use a log scale so the small stages stay visible. Read the numbers, not the widths.</small></p>` +
    `<h2>Every step</h2>` + table(["Step", "Now", `Last`, "Target"], a.st.slice(1).map((s) => [esc(s.name), `<b style="color:${stepOk(s) === false ? C.warn : C.good}">${p1(s.conv)}</b>`, p1(s.convLast), s.target ? `${s.target}%` : "–"])) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  const extra = a.worst ? whatIf(a.st, a.worst.i, 5, 3) : 0;
  return reportHTML({ title: f.title, kicker: "AARRR funnel", body,
    summary: a.worst ? `${a.worst.name} leaks the most: ${p1(a.worst.conv)} convert against a ${a.worst.target ? a.worst.target + "%" : "missing"} target.${extra >= 1 ? ` Five points better there would mean about ${fmt(extra)} more paying customers ${f.period.toLowerCase().startsWith("this") ? f.period.toLowerCase() : "each period"}.` : ""}` : "Add counts to see the funnel." });
}

function App() {
  const [f, setF] = useSlice(FKEY, SAMPLE, validF);
  const okr = useOther(OKEY, OSAMPLE, validO);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const roadmap = useOther("roadmap", RSAMPLE, validR);
  const now = useMemo(() => plan(roadmap, rank(studio)).byLane.now, [roadmap, studio]);
  const a = useMemo(() => analyze(f), [f]);
  const [open, setOpen] = useState(null);
  const [wi, setWi] = useState(null);
  const [pts, setPts] = useState(5);
  const [flash, toast] = useToast();
  const step = wi ?? a.worst?.i ?? 1;
  const up = (i, patch) => setF((s) => ({ ...s, stages: s.stages.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const pass = a.checks.filter((c) => c[1]).length;
  const leverOpts = [...okr.objectives.map((o) => ({ key: "o:" + o.id, kind: "OKR", name: o.text || "Untitled objective" })), ...now.map((r) => ({ key: "n:" + r.id, kind: "Now", name: r.name }))];
  const extraPay = whatIf(a.st, step, pts, 3), extraEnd = whatIf(a.st, step, pts, 4);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <div className="tk-actions">
          <ExportMenu flash={flash} name="funnel" report={() => report(f, a)} markdown={() => markdown(f, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your funnel with the sample?")) setF(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">funnel<Tip term="AARRR">Five stages most products move people through: find you, try it, come back, pay, tell others. Each step's conversion is the share of one stage that reaches the next.</Tip></span></span></h2>
          <p className="tk-help">{f.period}, with the change from {f.prev.toLowerCase()}. Bar widths use a log scale so the small stages stay visible.</p>
          <Funnel a={a} />
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">What to <span className="tip-wrap">fix<Tip term="leakiest step">The step furthest below its target. With no targets set, it's the step with the lowest conversion.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>End to end</small><b><Count value={a.overall * 100} d={a.overall < 0.1 ? 2 : 1} /><i>%</i></b></span>
            <span><small>Leakiest step</small><b className="fn-wname">{a.worst ? a.worst.name : "–"}</b></span>
          </div>
          <div className="fn-what">
            <span className="label"><span>What if one step got <span className="tip-wrap">better?<Tip term="what if">Holds every other step's conversion where it is and shows how many more people reach Revenue and Referral.</Tip></span></span></span>
            <div className="fn-wrow">
              <Sel label="Step" numeric value={step} onChange={(v) => setWi(v)} opts={a.st.slice(1).map((s) => [s.i, s.name])} />
              <span>by</span>
              <Num label="Points" min={1} max={50} value={pts} onChange={(v) => setPts(+v || 1)} />
              <span>points</span>
            </div>
            <p className="fn-res"><b>+{fmt(extraPay)}</b> paying, <b>+{fmt(extraEnd)}</b> referring, {f.period.toLowerCase()}</p>
          </div>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts"><a className="btn" href="/toolkit/northstar">Open the North Star tree</a></div>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Stages<Tip term="who counts">Write down exactly who counts at each stage, so the numbers mean the same thing every month.</Tip></span></span></h2>
      <div className="fn-periods">
        <Field label="This period"><Text label="This period" value={f.period} onChange={(v) => setF({ ...f, period: v })} /></Field>
        <Field label="Compared with"><Text label="Compared with" value={f.prev} onChange={(v) => setF({ ...f, prev: v })} /></Field>
      </div>
      <ol className="kano-list">
        {a.st.map((s) => (
          <li key={s.i} className={"kano-row" + (open === s.i ? " open" : "")}>
            <button type="button" className="kano-head sc-head bl" aria-expanded={open === s.i} onClick={() => setOpen(open === s.i ? null : s.i)}>
              <span className="tk-idx">{s.i + 1}</span>
              <span className="kano-name">{s.name}<small>{s.def || s.line}{(s.levers || []).length ? ` · ${s.levers.length} linked item${s.levers.length > 1 ? "s" : ""}` : ""}</small></span>
              <span className="kano-bw"><small>Count</small><b>{fmt(s.now)}</b></span>
              <span className="kano-cat" style={{ "--c": s.i === 0 ? "#5b6168" : stepOk(s) === false ? WARN : GOOD }}>{s.i === 0 ? "Start" : p1(s.conv)}</span>
            </button>
            <AnimatePresence initial={false}>{open === s.i && (
              <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                <Field wide label="Who counts" hint={STAGES[s.i][1]}><Text label="Who counts" value={s.def} onChange={(v) => up(s.i, { def: v })} /></Field>
                <Field label={f.period}><Num label="Count now" min={0} value={s.now} onChange={(v) => up(s.i, { now: v })} /></Field>
                <Field label={f.prev}><Num label="Count last period" min={0} value={s.last} onChange={(v) => up(s.i, { last: v })} /></Field>
                {s.i > 0 && <Field label="Target conversion, %" hint={`Share of ${STAGES[s.i - 1][0]} that should reach ${s.name}`}><Num label="Target" min={0} max={100} value={s.target ?? ""} onChange={(v) => up(s.i, { target: v })} /></Field>}
                <div className="dp-pick">
                  <span className="label">Work aimed at this step</span>
                  <div>{leverOpts.length ? leverOpts.map((l) => { const on = (s.levers || []).includes(l.key); return (
                    <label key={l.key} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => up(s.i, { levers: on ? s.levers.filter((k) => k !== l.key) : [...(s.levers || []), l.key] })} /><em className="ns-tagk">{l.kind}</em>{l.name}</label>); }) : <small>Add OKRs or roadmap Now items first.</small>}</div>
                </div>
              </motion.div>)}
            </AnimatePresence>
          </li>
        ))}
      </ol>

      <details className="tk-how">
        <summary>How the funnel works</summary>
        <p>Each step's conversion is the count at that stage divided by the count at the stage before. End to end is the last stage divided by the first.</p>
        <p>The leakiest step is the one furthest below its target. The what-if raises one step by the points you choose, keeps every other step's conversion the same, and counts how many more people reach Revenue and Referral.</p>
        <p>Bar widths use a log scale, because the first stage is often a hundred times the last. Read the numbers for size, and the widths for shape.</p>
      </details>
    </div>
  );
}

mount(App);
