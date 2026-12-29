// Customer journey map: map one persona's stages, plot how they feel at each, find the low points
// and send the worst pain points on as problem statements.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, copy, mdCredit, Text, Sel, Field, Dots, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C, clip } from "./lib/report.js";
import { JMKEY, validJM, SAMPLE, analyze, EV, checks, fillSample } from "./lib/journey-model.js";
import { PKEY, validP, SAMPLE as PASAMPLE, rolePhrase } from "./lib/persona-model.js";
import { article as aOrAn } from "./lib/story-model.js";
import { PSKEY, validPS, SAMPLE as PSAMPLE } from "./lib/problem-model.js";
export { SAMPLE, analyze };

const FEEL = ["", "Frustrated", "Uneasy", "Okay", "Pleased", "Delighted"];
const Feels = (f) => (FEEL[f] ? `Feels ${FEEL[f].toLowerCase()}` : "Not rated yet");
const IMP = ["", "Barely matters", "Minor", "Matters", "Matters a lot", "Make or break"];
const ZONE_COLOR = { "Fix first": "#b8460b", Improve: "#2456c9", Working: "#0c7a6d", "Needs data": "#8a8f96" };
const cap = (s) => String(s || "").trim().replace(/^./, (c) => c.toUpperCase());
const article = (s) => (aOrAn(s) === "an" ? "An" : "A");

function wrap(text, max) {
  const out = [];
  for (const w of String(text || "Stage").split(/\s+/)) {
    const last = out[out.length - 1];
    if (last && (last + " " + w).length <= max) out[out.length - 1] = last + " " + w; else out.push(w);
  }
  const fit = (t) => (t.length > max ? t.slice(0, max - 1).replace(/[\s,.;:·–-]+$/, "") + "…" : t);
  return out.length > 2 ? [fit(out[0]), fit(out.slice(1).join(" "))] : out.map(fit);
}
// Where a stage name goes under the curve: it stays inside its own share of the width (and inside the chart), wraps
// to two lines, and when the stages are too close for that, names alternate between two rows on one line each.
// cw is the rough width of one character. The full name is in the stage list and on hover.
function place(name, xi, i, n, gap, W, cw, edge) {
  const stag = n > 2 && (gap - 6) / cw < 9, room = stag ? gap * 2 : n < 2 ? W : gap;
  const lo = Math.max(edge, xi - room / 2 + 3), hi = Math.min(W - edge, xi + room / 2 - 3), max = Math.max(4, Math.floor((hi - lo) / cw));
  const ls = stag ? [clip(String(name || "Stage"), max)] : wrap(name, max), half = (Math.max(...ls.map((t) => t.length)) * cw) / 2;
  const anchor = xi - half >= lo && xi + half <= hi ? "middle" : xi - half < lo ? "start" : "end";
  return { ls, anchor, tx: anchor === "middle" ? xi : anchor === "start" ? lo : hi, row: stag ? i % 2 : 0 };
}
function Curve({ rows, pick, onPick }) {
  const box = useRef(null), [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.min(760, Math.round(e.contentRect.width)))));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const small = W < 480, H = small ? 250 : 280, L = small ? 80 : 86, R = small ? 18 : 28, T = 20, B = small ? 64 : 74;
  const x = (i) => (rows.length < 2 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (rows.length - 1));
  const y = (f) => T + ((5 - f) / 4) * (H - T - B);
  // Stage names wrap to two lines that fit the space between stages; the full name is in the list below and on hover.
  const gap = rows.length < 2 ? W : (W - L - R) / (rows.length - 1);
  const pts = rows.map((r, i) => [x(i), y(r.feel), r.feel]).filter((p) => p[2] !== "");
  const d = pts.map(([px, py], i) => {
    if (!i) return `M${px},${py}`;
    const [qx, qy] = pts[i - 1], mx = (qx + px) / 2;
    return `C${mx},${qy} ${mx},${py} ${px},${py}`;
  }).join(" ");
  return (
    <div ref={box} className="jm-box">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="tk-plot jm-curve" role="img" aria-label="How the customer feels at each stage">
        {[5, 3, 1].map((f) => (
          <g key={f}>
            <line className="ax" x1={L - 8} x2={W - R} y1={y(f)} y2={y(f)} />
            <text className="al" x={L - 14} y={y(f) + 4} textAnchor="end">{FEEL[f]}</text>
          </g>
        ))}
        <motion.path d={d} className="jm-line" initial={false} animate={{ d }} transition={spring} />
        {rows.map((r, i) => (
          <g key={r.id}>
            {r.feel !== "" && <motion.g initial={false} animate={{ x: x(i), y: y(r.feel) }} transition={spring} style={{ cursor: "pointer" }} onClick={() => onPick(r.id)}>
              <circle r={r.id === pick ? 13 : 11} className={"ps-dot" + (r.id === pick ? " on" : "")} style={{ "--c": ZONE_COLOR[r.zone] }} />
              <text className="pn" textAnchor="middle" dy="4">{i + 1}</text>
            </motion.g>}
            {(() => {
              const { ls, anchor, tx, row } = place(r.name, x(i), i, rows.length, gap, W, small ? 6.4 : 7, 4);
              return <text className={"jm-st" + (small ? " sm" : "")} x={tx} y={y(1) + 34 + row * (small ? 15 : 16)} textAnchor={anchor}><title>{r.name || "Stage"}</title>{ls.map((ln, j) => <tspan key={j} x={tx} dy={j ? (small ? 14 : 15) : 0}>{ln}</tspan>)}</text>;
            })()}
          </g>
        ))}
      </svg>
    </div>
  );
}

function markdown(k, rows, persona) {
  const ck = checks(k, rows);
  return [`# ${k.title}`, "", persona ? `Persona: ${persona.name}, ${persona.role}` : "", k.goal ? `Trying to: ${k.goal}` : "", "", ...rows.flatMap((r) => [
    `## ${r.i + 1}. ${r.name} (${Feels(r.feel).toLowerCase()}, fix priority ${fmt(r.fix)}/100)`, "",
    `- Doing: ${r.doing || "-"}`, `- Thinking: ${r.thinking ? `"${r.thinking}"` : "-"}`, `- Touchpoints: ${r.touch || "-"}`, `- Pain: ${r.pain || "none noted"}`, `- What they need: ${r.need || "-"}`, `- Owner: ${r.owner || "-"}`, `- How we know: ${EV[r.ev]}`, `- Idea: ${r.idea || "-"}`, ""]),
    ...(rows.length > 1 ? ["## Map checks", "", ...ck.map(([c, ok]) => `- [${ok ? "x" : " "}] ${c}`), ""] : [])].join("\n");
}
function csv(rows) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["stage", "doing", "thinking", "feeling", "touchpoints", "pain", "need", "importance", "fix_priority", "zone", "owner", "evidence", "idea"],
    ...rows.map((r) => [q(r.name), q(r.doing), q(r.thinking), r.feel, q(r.touch), q(r.pain), q(r.need), r.imp, fmt(r.fix, 1), r.zone, q(r.owner), q(EV[r.ev] || ""), q(r.idea)])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows = k.stages.map(analyze), persona = PASAMPLE().items.find((p) => p.id === k.persona)) {
  const worst = [...rows].filter((r) => r.fix !== "").sort((a, b) => b.fix - a.fix)[0];
  const W = 640, H = 214, L = 46, R = 46, T = 20, B = 54, x = (i) => (rows.length < 2 ? W / 2 : L + (i * (W - L - R)) / (rows.length - 1)), y = (f) => T + ((5 - f) / 4) * (H - T - B);
  const gap = rows.length < 2 ? W : (W - L - R) / (rows.length - 1);
  const label = (r, i) => { const { ls, anchor, tx, row } = place(r.name, x(i), i, rows.length, gap, W, 6.2, 2);
    return `<text x="${tx}" y="${H - 28 + row * 14}" text-anchor="${anchor}" font-size="11" fill="#5b6168"><title>${esc(r.name || "Stage")}</title>${ls.map((ln, j) => `<tspan x="${tx}" dy="${j ? 13 : 0}">${esc(ln)}</tspan>`).join("")}</text>`; };
  const curve = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Feeling at each stage" style="max-width:640px">` +
    [5, 3, 1].map((f) => `<line x1="${L}" x2="${W - R}" y1="${y(f)}" y2="${y(f)}" stroke="#dde2e2" stroke-dasharray="3 4"/>`).join("") +
    `<polyline fill="none" stroke="${C.b}" stroke-width="2.5" points="${rows.map((r, i) => (r.feel === "" ? "" : `${x(i)},${y(r.feel)}`)).filter(Boolean).join(" ")}"/>` +
    rows.map((r, i) => (r.feel === "" ? "" : `<circle cx="${x(i)}" cy="${y(r.feel)}" r="9" fill="${ZONE_COLOR[r.zone]}"/><text x="${x(i)}" y="${y(r.feel) + 4}" text-anchor="middle" font-size="11" fill="#fff" font-weight="600">${i + 1}</text>`) + label(r, i)).join("") + `</svg>`;
  const body = stats([["Stages", String(rows.length)], ["Fix first", String(rows.filter((r) => r.zone === "Fix first").length), "warn"], ["Lowest point", worst ? esc(worst.name) : "-"]]) +
    (persona ? `<p>Mapped for <b>${esc(persona.name)}</b>${persona.role ? `, ${esc(rolePhrase(persona.role))}` : ""}${k.goal ? `, trying to ${esc(k.goal.replace(/^./, (c) => c.toLowerCase()))}` : ""}.</p>` : k.goal ? `<p>The customer is trying to ${esc(k.goal.replace(/^./, (c) => c.toLowerCase()))}.</p>` : "") +
    `<h2>How it feels, stage by stage</h2>${curve}` + legend(Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => [c, z])) +
    (worst ? `<h2>The stage to fix first</h2><div class="callout"><p><b>${esc(worst.name)}</b>${worst.thinking ? `: <i>"${esc(worst.thinking)}"</i>` : ""}</p><p>${worst.pain ? `Pain: ${esc(worst.pain)}. ` : ""}${worst.need ? `They need to ${esc(worst.need)}.` : ""}</p>${worst.idea || worst.owner ? `<p>${worst.idea ? `Idea: ${esc(worst.idea)}. ` : ""}${worst.owner ? `Owner: ${esc(worst.owner)}. ` : ""}How we know: ${esc(EV[worst.ev].toLowerCase())}.</p>` : ""}</div>` : "") +
    `<h2>Fix priority</h2>` + bars(rows.map((r) => ({ label: `${r.i + 1}. ${r.name}`, sub: `${Feels(r.feel)} · ${r.zone}`, value: r.fix, parts: [{ v: r.fix, c: ZONE_COLOR[r.zone] }] })), { max: 100, label: "Fix priority out of 100" }) +
    `<p><small>Fix priority weighs how bad the stage feels (60%) and how much it matters to the customer (40%).</small></p>` +
    `<h2>The map</h2>` + table(["Stage", "Doing", "Thinking", "Pain", "Owner"], rows.map((r) => [esc(r.name), esc(r.doing), r.thinking ? `<i>"${esc(r.thinking)}"</i>` : "", r.pain ? `<span style="color:${C.warn}">${esc(r.pain)}</span>` : "", esc(r.owner || "")])) +
    (rows.length > 1 ? `<h2>Map checks</h2>` + table(["Check", "Passed"], checks(k, rows).map(([c, ok]) => [esc(c), ok ? `<span style="color:${C.good}">Yes</span>` : `<span style="color:${C.warn}">Not yet</span>`])) : "");
  const best = rows.filter((r) => r.feel !== "").sort((a, b) => b.feel - a.feel)[0];
  return reportHTML({ title: k.title, kicker: "Customer journey", body,
    summary: (worst ? `The lowest point is "${worst.name}", where the customer feels ${FEEL[worst.feel].toLowerCase()}. ${rows.filter((r) => r.zone === "Fix first").length} of ${rows.length} stages need fixing first.` : "Add a stage to get started.") + (best && best !== worst && best.feel >= 4 ? ` The high point is "${best.name}". Keep it as you fix the rest.` : "") });
}

function App() {
  const [k, setK] = useSlice(JMKEY, SAMPLE, validJM);
  const personas = useOther(PKEY, PASAMPLE, validP);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  useEffect(() => { const n = fillSample(k); if (n) setK(n); }, []);
  const rows = useMemo(() => k.stages.map(analyze), [k]);
  const ck = useMemo(() => checks(k, rows), [k, rows]);
  const persona = personas.items.find((p) => p.id === k.persona);
  const worst = useMemo(() => [...rows].filter((r) => r.fix !== "").sort((a, b) => b.fix - a.fix)[0], [rows]);
  const cur = rows.find((r) => r.id === open) || worst;
  const up = (id, patch) => setK((s) => ({ ...s, stages: s.stages.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const move = (id, by) => setK((s) => { const a = [...s.stages], i = a.findIndex((x) => x.id === id), j = i + by; if (j < 0 || j >= a.length) return s; [a[i], a[j]] = [a[j], a[i]]; return { ...s, stages: a }; });
  const addOne = () => { const id = uid(); setK((s) => ({ ...s, stages: [...s.stages, { id, name: "", doing: "", thinking: "", feel: "", touch: "", pain: "", need: "", imp: "", owner: "", ev: "", idea: "" }] })); setOpen(id); };
  const send = () => {
    const go = rows.filter((r) => r.sendable);
    if (!go.length) { flash("No stage has a pain and a need to send yet"); return; }
    const who = persona ? `${article(persona.role)} ${rolePhrase(persona.role)}` : "Customers";
    let add = 0;
    updateOther(PSKEY, PSAMPLE, (s) => {
      const items = [...s.items];
      go.forEach((r) => {
        const node = { who, need: r.need, why: String(r.pain).trim().replace(/^./, (c) => c.toLowerCase()), sev: Math.max(1, Math.min(5, 6 - r.feel)), fit: r.imp, ...(String(r.idea || "").trim() ? { idea: String(r.idea).trim().replace(/^./, (c) => c.toLowerCase()) } : {}), ...(r.ev > 1 ? { ev: r.ev } : {}) };
        const at = items.findIndex((x) => x.jmId === r.id);
        if (at >= 0) items[at] = { ...items[at], ...node }; else { items.push({ id: uid(), jmId: r.id, metric: "", idea: "", size: persona && persona.share !== "" ? +persona.share || "" : "", ev: persona && persona.ev !== "" ? +persona.ev || "" : "", ...node }); add++; }
      });
      return { ...s, items };
    }, validPS);
    flash(add ? `Sent ${add} pain point${add > 1 ? "s" : ""} to problem statements` : "Updated them in problem statements");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={send}>Send pain points to problem statements</button>
          <button type="button" className="btn" onClick={addOne}>Add stage</button>
          <ExportMenu flash={flash} name="journey" report={() => report(k, rows, persona)} markdown={() => markdown(k, rows, persona)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your journey with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}
      <div className="jm-who">
        <span className="label">Whose journey</span>
        <Sel label="Whose journey" value={k.persona || ""} onChange={(v) => setK({ ...k, persona: v })} opts={[["", "No persona"], ...personas.items.map((p) => [p.id, `${p.name || "Unnamed"}, ${p.role ? rolePhrase(p.role) : "no role"}`])]} />
        <a href="/toolkit/personas">Edit personas&nbsp;→</a>
      </div>
      <div className="jm-goal">
        <Field label="What they're trying to get done" hint="The whole journey in one line, like Get moved in on the day they picked" wide><Text label="What they're trying to get done" value={k.goal || ""} onChange={(v) => setK({ ...k, goal: v })} /></Field>
      </div>
      <ul className="ps-checks jm-checks" aria-label="Map checks">{ck.map(([c, ok]) => <li key={c} className={ok ? "ok" : ""}><i aria-hidden="true">{ok ? "✓" : "!"}</i>{c}{!ok && <span className="sr-only"> (not yet)</span>}</li>)}</ul>

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">How it <span className="tip-wrap">feels<Tip term="feeling curve">How the customer feels at each stage, from frustrated to delighted. The low points are where a fix changes the whole experience. Tap a stage to open it.</Tip></span></span></h2>
          <Curve rows={rows} pick={cur?.id} onPick={setOpen} />
          <ul className="ps-key">{Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => <li key={z}><i style={{ background: c }} />{z}</li>)}</ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">The <span className="tip-wrap">stage<Tip term="fix priority">How bad the stage feels (60%) and how much it matters to the customer (40%), on 0 to 100. The worst stage shows first.</Tip></span></span></h2>
          {cur && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                <div className="pa-top"><div><b>{cur.i + 1}. {cur.name || "New stage"}</b><small>{Feels(cur.feel)} · fix priority {fmt(cur.fix)}</small></div><span className="kano-cat" style={{ "--c": ZONE_COLOR[cur.zone] }}>{cur.zone}</span></div>
                {cur.thinking && <blockquote className="pa-q jm-q">"{cur.thinking.replace(/^"|"$/g, "")}"</blockquote>}
                <dl className="jm-dl">
                  <dt>Doing</dt><dd>{cur.doing || "Not noted"}</dd>
                  <dt>Touchpoints</dt><dd>{cur.touch || "Not noted"}</dd>
                  <dt>Pain</dt><dd className={cur.pain ? "pain" : ""}>{cur.pain || "None noted"}</dd>
                  <dt>What they need</dt><dd>{cur.need ? cap(cur.need) : "Not noted"}</dd>
                  <dt>Owner</dt><dd>{cur.owner || "No one yet"}</dd>
                  <dt>How we know</dt><dd className={cur.feel <= 2 && cur.ev < 3 ? "pain" : ""}>{EV[cur.ev] || "Not rated yet"}</dd>
                  <dt>Idea</dt><dd>{cur.idea ? cap(cur.idea) : "Not noted"}</dd>
                </dl>
                <div className="ps-acts">
                  <button type="button" className="btn primary" onClick={send}>Send pain points to problem statements</button>
                  <button type="button" className="btn" onClick={() => copy(mdCredit(markdown(k, [cur], persona)), flash, "Copied the stage")}>Copy</button>
                </div>
                <p className="tk-help">Sends every stage that has a pain and a need and isn't already working. <a href="/toolkit/problems">Open problem statements&nbsp;→</a></p>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">The <span className="tip-wrap">stages<Tip term="stages">In the order the customer goes through them. Open a stage to edit it or move it earlier or later.</Tip></span></span></h2>
      <p className="tk-help">Open a stage to edit it. The panel above follows the one you open.</p>
      <ol className="kano-list">
        {rows.map((r, n) => (
          <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
            <button type="button" className="kano-head sc-head ps" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
              <span className="tk-idx">{n + 1}</span>
              <span className="kano-name">{r.name || "New stage"}<small>{Feels(r.feel)}{r.pain ? ` · ${r.pain}` : ""}</small></span>
              <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: ZONE_COLOR[r.zone] }} animate={{ width: (+r.fix || 0) + "%" }} transition={spring} /></span>
              <span className="kano-bw"><small>Fix priority</small><b>{fmt(r.fix)}</b></span>
              <span className="kano-cat" style={{ "--c": ZONE_COLOR[r.zone] }}>{r.zone}</span>
            </button>
            <AnimatePresence initial={false}>{open === r.id && (
              <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                <Field label="Stage" hint="A step in their words, like Compare quotes"><Text label="Stage" value={r.name} onChange={(v) => up(r.id, { name: v })} /></Field>
                <Field label="What they're doing"><Text label="What they're doing" value={r.doing} onChange={(v) => up(r.id, { doing: v })} /></Field>
                <Field label="What they're thinking" hint="A line in their words"><Text label="What they're thinking" value={r.thinking} onChange={(v) => up(r.id, { thinking: v })} /></Field>
                <Field label="Touchpoints" hint="Where they meet you: site, call, email"><Text label="Touchpoints" value={r.touch} onChange={(v) => up(r.id, { touch: v })} /></Field>
                <Field label="Pain" hint="What goes wrong, as a full sentence"><Text label="Pain" value={r.pain} onChange={(v) => up(r.id, { pain: v })} /></Field>
                <Field label="What they need here" hint="A verb, like know, get, avoid"><Text label="What they need here" value={r.need} onChange={(v) => up(r.id, { need: v })} /></Field>
                <Field label="How they feel" hint={FEEL[r.feel] || "Not rated yet"}><Dots label="How they feel" value={r.feel} onChange={(v) => up(r.id, { feel: v })} /></Field>
                <Field label="How much it matters" hint={IMP[r.imp]}><Dots label="How much it matters" value={r.imp} onChange={(v) => up(r.id, { imp: v })} /></Field>
                <Field label="Owner" hint="The team that runs this stage"><Text label="Owner" value={r.owner || ""} onChange={(v) => up(r.id, { owner: v })} /></Field>
                <Field label="How we know" hint={EV[r.ev] || "Not rated yet"}><Dots label="How we know" value={r.ev} onChange={(v) => up(r.id, { ev: v })} /></Field>
                <Field label="Idea" hint="Something you could build, like an instant online quote"><Text label="Idea" value={r.idea || ""} onChange={(v) => up(r.id, { idea: v })} /></Field>
                <div className="jm-move">
                  <button type="button" className="btn" disabled={n === 0} onClick={() => move(r.id, -1)}>Move earlier</button>
                  <button type="button" className="btn" disabled={n === rows.length - 1} onClick={() => move(r.id, 1)}>Move later</button>
                </div>
                <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, stages: s.stages.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this stage</button>
              </motion.div>)}
            </AnimatePresence>
          </motion.li>
        ))}
      </ol>

    </div>
  );
}

mount(App);
