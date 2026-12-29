// Business bets: what the business rests on, as a ranked list of bets to test, next to whether the money adds up.
// The same entries can be read as the classic Business Model Canvas, with Strategyzer's credit under it.
import React, { useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, download, useToast, Num, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { Chev, useKeepFocus } from "./lib/rows.jsx";
import { reportHTML, legend, stats, table, bars, esc, C } from "./lib/report.js";
import { PKEY as PERKEY, validP as validPer, SAMPLE as PERSAMPLE } from "./lib/persona-model.js";
import { BMKEY, validBM, SAMPLE, BLOCKS, AREAS, TYPES, EV, MONEY, money, typeName, analyze } from "./lib/bmc-model.js";
export { SAMPLE };

const EVC = { 1: C.o, 2: C.b, 3: C.a }, EVN = Object.fromEntries(EV), EVS = { 1: "gap", 2: "guess", 3: "backed" };
const evName = (v) => EVN[v] || "Evidence not set";
const named = (x) => String(x.text || "").trim();
const pct = (v) => (v == null ? "–" : `${Math.round(v * 100)}%`);

// Strategyzer shares the Business Model Canvas under CC BY-SA 3.0 and asks for its name and link under every canvas.
export const CANVAS = { by: "Strategyzer AG", site: "https://www.strategyzer.com", siteName: "Strategyzer.com", license: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" };
const CREDIT = "Business Model Canvas designed by Strategyzer AG, ", CHANGED = "Changed here: evidence dots and monthly amounts added. Not made, checked or endorsed by Strategyzer.";
const CanvasCredit = () => <p className="bb-credit">{CREDIT}<a href={CANVAS.site} target="_blank" rel="noopener">{CANVAS.siteName}</a>, shared under <a href={CANVAS.url} target="_blank" rel="noopener license">{CANVAS.license}</a>. {CHANGED}</p>;

function markdown(m, a) {
  const row = (x) => `${x.text} (${x.typeName.toLowerCase()}, ${evName(x.ev).toLowerCase()}, ${x.imp ? `matters ${x.imp} of 5` : "not rated"})`;
  return [`# ${m.title}`, "", `Money in ${money(a.rev)} a month, money out ${money(a.cost)}. ${a.margin == null ? "No margin yet." : `Margin ${pct(a.margin)}, or ${pct(a.provenMargin)} on proven money alone.`}`, "",
    "## Bets to test, riskiest first", "", ...a.risky.map((x, i) => `${i + 1}. ${row(x)}. Risk ${x.r} of 10. ${named({ text: x.test }) ? `Test: ${x.test}` : "No test yet"}`), "",
    ...a.areas.flatMap((g) => [`## ${g.name}`, "", ...g.list.map((x) => `- ${row(x)}${MONEY.has(x.block) && x.amt ? `, ${money(x.amt)} a month` : ""}`), ""]),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["bet", "part", "question", "evidence", "how_much_it_matters", "risk", "test", "monthly_amount"], ...a.all.filter(named).map((x) => [q(x.text), q(x.typeName), q(AREAS.find((g) => g[0] === x.area)[1]), evName(x.ev), x.imp ?? "", x.r, q(x.test), MONEY.has(x.block) ? x.amt || 0 : ""])].map((r) => r.join(",")).join("\n");
}
export function report(m, a = analyze(m)) {
  const body = stats([["Bets to test", String(a.risky.length), a.risky.length ? "warn" : "good"], ["Margin", pct(a.margin), a.margin >= 0 ? "good" : "warn"], ["On proven money", pct(a.provenMargin), a.provenMargin >= 0 && a.provenMargin != null ? "good" : "warn"], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`]]) +
    `<h2>Bets to test first</h2><p><small>Risk is how much a bet matters times how little evidence backs it, out of 10.</small></p>` +
    bars(a.risky.slice(0, 6).map((x, i) => ({ label: `${i + 1}. ${x.text}`, sub: `${x.typeName} · ${evName(x.ev).toLowerCase()}`, value: x.r, parts: [{ v: x.r, c: EVC[x.ev] || C.line }] })), { max: 10, label: "Risk of each bet out of 10" }) + legend([[C.o, "A guess"], [C.b, "Some evidence"]]) +
    table(["#", "Bet", "Matters", "How you'll find out"], a.risky.slice(0, 6).map((x, i) => [String(i + 1), esc(x.text), `${x.imp} of 5`, named({ text: x.test }) ? esc(x.test) : `<span style="color:${C.warn}">No test yet</span>`])) +
    `<h2>Does the money add up?</h2>` + bars([{ label: "Money in", sub: "a month", value: a.rev, shown: money(a.rev), parts: [3, 2, 1].map((k) => ({ v: a.revBy[k], c: EVC[k] })) }, { label: "Money out", sub: "a month", value: a.cost, shown: money(a.cost), parts: [{ v: a.cost, c: C.mute }] }], { max: Math.max(a.rev, a.cost, 1) * 1.15, label: "Money in against money out" }) +
    legend([[C.a, "Proven"], [C.b, "Some evidence"], [C.o, "A guess"], [C.mute, "Money out"]]) +
    a.areas.map((g) => `<h2>${esc(g.name)}</h2>` + (g.list.length ? table(["What it rests on", "Part", "Evidence", "Matters", ...(g.id === "money" ? ["A month"] : [])], g.list.map((x) => [esc(x.text), esc(x.typeName), `<span style="color:${EVC[x.ev] || C.mute}">${evName(x.ev)}</span>`, x.imp ? `${x.imp} of 5` : "Not rated", ...(g.id === "money" ? [money(x.amt || 0)] : [])])) : `<p><small>Nothing here yet.</small></p>`)).join("") +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: m.title, kicker: "Business bets", body,
    summary: `${a.risky[0] ? `The bet to test first is “${a.risky[0].text}”.` : a.all.length ? "Nothing rests on a guess." : "No bets yet."} ${a.margin == null ? "No money in is set yet." : `${money(a.rev)} a month comes in against ${money(a.cost)} out, a ${pct(a.margin)} margin.`}` });
}
// The canvas goes out as its own file, because its terms (CC BY-SA 3.0) differ from the rest of the toolkit's (CC BY 4.0).
export function canvasReport(m) {
  const area = { partners: "1/1/3/3", activities: "1/3/2/5", resources: "2/3/3/5", vp: "1/5/3/7", relationships: "1/7/2/9", channels: "2/7/3/9", segments: "1/9/3/11", costs: "3/1/4/6", revenue: "3/6/4/11" };
  const grid = `<style>@media (max-width:620px){.bmg{grid-template-columns:1fr!important}.bmg>div{grid-area:auto!important}}</style><div class="bmg" style="display:grid;grid-template-columns:repeat(10,1fr);gap:0;border:1px solid ${C.line};border-radius:8px;overflow:hidden;font-size:11.5px;margin:22px 0 8px">` +
    BLOCKS.map(([k, name]) => `<div style="grid-area:${area[k]};padding:8px 9px;border:1px solid ${C.line};min-height:70px"><b style="font:600 11px 'Space Grotesk';color:${C.mute}">${esc(name)}</b>${(m.blocks[k] || []).filter(named).map((x) => `<div style="margin-top:4px"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${EVC[x.ev] || C.line};margin-right:5px"></span>${esc(x.text)}${MONEY.has(k) && x.amt ? ` <b>${money(x.amt)}</b>` : ""}</div>`).join("")}</div>`).join("") + `</div>`;
  return reportHTML({ title: m.title, kicker: "Business Model Canvas", summary: "", license: { name: CANVAS.license, url: CANVAS.url, about: CANVAS.site, line: `The canvas is by ${CANVAS.by}, ${CANVAS.siteName}. This page is an adaptation of it, shared under` },
    body: grid + `<p style="font-size:13px">${CREDIT}<a href="${CANVAS.site}">${CANVAS.siteName}</a>, shared under <a href="${CANVAS.url}">${CANVAS.license}</a>. ${CHANGED}</p>` + legend([[C.a, "Proven"], [C.b, "Some evidence"], [C.o, "A guess"]]) });
}

function Money({ a }) {
  const [only, setOnly] = useState(false);
  const inn = only ? a.revBy[3] : a.rev, left = inn - a.cost, mar = only ? a.provenMargin : a.margin, max = Math.max(a.rev, a.cost, 1);
  return (<>
    <div className="sc-seg" role="group" aria-label="Which money to count"><button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>All money in</button><button type="button" aria-pressed={only} onClick={() => setOnly(true)}>Proven only</button></div>
    <div className="bb-bars">
      <div><span>Money in</span><b>{money(inn)}</b><div className="bb-track">{[3, 2, 1].map((k) => <motion.i key={k} className={"st-" + EVS[k]} initial={false} animate={{ width: `${(only && k < 3 ? 0 : a.revBy[k] / max) * 100}%` }} transition={spring} />)}</div></div>
      <div><span>Money out</span><b>{money(a.cost)}</b><div className="bb-track"><motion.i className="out" initial={false} animate={{ width: `${(a.cost / max) * 100}%` }} transition={spring} /></div></div>
    </div>
    <div className="us-big">
      <span><small>Left each month</small><b className="bm-net">{money(left)}</b></span>
      <span><small>Margin</small><b>{mar == null ? "–" : <><Count value={mar * 100} /><i>%</i></>}</b></span>
    </div>
    <p className="of-say">{a.rev <= 0 ? "Add what comes in each month to see whether this works." : left < 0 ? <>This loses money{only ? " until more of it is proven" : ""}. You'd need <b>{money(-left)}</b> more a month.</> : <>Money in can fall by <b>{pct(mar)}</b> before you lose money.</>}</p>
  </>);
}

function App() {
  const [m, setM] = useSlice(BMKEY, SAMPLE, validBM);
  const personas = useOther(PERKEY, PERSAMPLE, validPer);
  const a = useMemo(() => analyze(m), [m]);
  const [open, setOpen] = useState(null);
  const [view, setView] = useState("test");
  const [area, setArea] = useState(null);
  const [more, setMore] = useState(false);
  const [flash, toast] = useToast(), keep = useKeepFocus();
  const listRef = useRef(null);
  const setList = (k, fn) => setM((s) => ({ ...s, blocks: { ...s.blocks, [k]: fn(s.blocks[k] || []) } }));
  const up = (x, patch) => setList(x.block, (l) => l.map((y) => (y.id === x.id ? { ...y, ...patch } : y)));
  const move = (x, to) => setM((s) => { const it = s.blocks[x.block].find((y) => y.id === x.id); return { ...s, blocks: { ...s.blocks, [x.block]: s.blocks[x.block].filter((y) => y.id !== x.id), [to]: [...(s.blocks[to] || []), { ...it, ...(MONEY.has(to) && it.amt == null ? { amt: "" } : {}), ...(to === "vp" && !it.seg ? { seg: [] } : {}) }] } }; });
  const drop = (x) => setM((s) => ({ ...s, blocks: { ...s.blocks, [x.block]: s.blocks[x.block].filter((y) => y.id !== x.id), ...(x.block === "segments" ? { vp: (s.blocks.vp || []).map((v) => ({ ...v, seg: (v.seg || []).filter((g) => g !== x.id) })) } : {}) } }));
  const toList = () => setTimeout(() => listRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 50);
  const add = (k) => { const id = uid(); setList(k, (l) => [...l, { id, text: "", ev: "", imp: "", ...(MONEY.has(k) ? { amt: "" } : {}), ...(k === "vp" ? { seg: [] } : {}) }]); setOpen(id); toList(); };
  const show = (g) => { setArea(area === g ? null : g); setView("all"); setMore(true); if (area !== g) toList(); };
  const find = (id) => { setArea(null); setView("all"); setMore(true); setOpen(id); toList(); };
  const pull = () => {
    const have = new Set((m.blocks.segments || []).map((x) => x.personaId).filter(Boolean));
    const l2 = personas.items.filter((p) => !have.has(p.id)).map((p) => ({ id: uid(), text: p.role || p.name, ev: p.ev === "" ? "" : +p.ev >= 4 ? 3 : +p.ev >= 3 ? 2 : 1, imp: p.value === "" ? "" : Math.max(1, Math.min(5, +p.value || 3)), personaId: p.id }));
    setList("segments", (l) => [...l, ...l2]);
    flash(l2.length ? `Added ${l2.length} customer${l2.length > 1 ? "s" : ""} from your personas` : "Every persona is already a customer here");
  };
  const pass = a.checks.filter((c) => c[1]).length;
  // Bets still being written or rated stay at the top, so a new one never lands out of sight.
  const waiting = a.all.filter((x) => x.missing.length || !named(x));
  const ranked = [...a.risky, ...(view === "test" ? [] : a.settled.filter((x) => !x.missing.length))];
  const list = [...waiting, ...ranked].filter((x) => !area || x.area === area || (x.id === open && !named(x)));
  const CAP = 5, shown = more ? list : list.slice(0, Math.max(CAP, waiting.length));
  const rank = Object.fromEntries(a.risky.map((x, i) => [x.id, i + 1]));
  const areaName = area && AREAS.find((g) => g[0] === area)[1];

  const row = (x) => (
    <motion.li key={x.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring} className={"rr-item st-" + (x.missing.length ? "wait" : EVS[x.ev]) + (open === x.id ? " open" : "")}>
      <button type="button" className="rr-head" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)}>
        <span className="rr-n">{rank[x.id] || (x.missing.length ? "–" : "✓")}</span>
        <span className="rr-main">
          <b>{x.text || "New bet"}</b>
          <small>{x.typeName} · {evName(x.ev).toLowerCase()} · {x.imp ? `matters ${x.imp} of 5` : "not rated yet"}{MONEY.has(x.block) && x.amt ? ` · ${money(x.amt)}` : ""}</small>
          {x.r > 0 && <span className="of-ans">{String(x.test || "").trim() ? <span><i aria-hidden="true">→</i>{x.test}</span> : rank[x.id] <= 3 ? <span className="none"><i aria-hidden="true">→</i>No test yet</span> : null}</span>}
        </span>
        <span className="rr-val"><b>{x.r === "" ? "–" : x.r}</b><small>{x.r === 0 ? "settled" : "of 10"}</small></span>
        <Chev />
      </button>
      <AnimatePresence initial={false}>{open === x.id && (
        <motion.div className="rr-edit" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring}><div className="bm-row">
          <Field wide label="The bet"><Text label="The bet" value={x.text} onChange={(v) => up(x, { text: v })} /></Field>
          <Field wide label="How you'll find out if it's true"><Text label="How you'll find out" placeholder="The cheapest test that could prove it wrong" value={x.test || ""} onChange={(v) => up(x, { test: v })} /></Field>
          <Field label="Evidence"><Sel label="Evidence" numeric value={x.ev ?? ""} onChange={(v) => { up(x, { ev: v }); if (v === 3 && view === "test") flash("Settled, so it moved to All"); }} opts={EV} /></Field>
          <div className="tk-field"><span>How much it matters</span><Dots label="How much it matters" value={+x.imp || 0} onChange={(v) => up(x, { imp: v })} /></div>
          <Field label="Part of the business"><Sel label="Part of the business" value={x.block} onChange={(v) => move(x, v)} opts={TYPES.map(([k, n]) => [k, n])} /></Field>
          {MONEY.has(x.block) && <Field label="Per month, $"><Num label="Per month" min={0} value={x.amt ?? ""} onChange={(v) => up(x, { amt: v })} /></Field>}
          {x.block === "vp" && <div className="dp-pick"><span className="label">For which customers</span><div>{(m.blocks.segments || []).map((g) => { const on = (x.seg || []).includes(g.id); return (
            <label key={g.id} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => up(x, { seg: on ? x.seg.filter((y) => y !== g.id) : [...(x.seg || []), g.id] })} />{g.text || "Untitled customer"}</label>); })}</div></div>}
          <button type="button" className="tk-remove" onClick={() => drop(x)}>Remove</button>
        </div></motion.div>)}</AnimatePresence>
    </motion.li>);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull in personas</button>
          <ExportMenu flash={flash} name="business-bets" report={() => report(m, a)} markdown={() => markdown(m, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your bets with the sample?")) setM(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart bb-list" ref={listRef}>
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Bets to test <span className="tip-wrap">first<Tip term="risk">How much a bet matters, from 1 to 5, times how little evidence backs it. A guess counts double, some evidence counts once and proven counts zero, so risk runs from 0 to 10.</Tip></span></span></h2>
          <p className="tk-help">Everything your business rests on, riskiest first. Tap one to change it or say how you'll test it.</p>
          <div className="bb-filter">
            <div className="sc-seg" role="group" aria-label="Which bets to show"><button type="button" aria-pressed={view === "test"} onClick={() => { setView("test"); setArea(null); setMore(false); }}>To test ({a.risky.length})</button><button type="button" aria-pressed={view === "all"} onClick={() => setView("all")}>All ({a.all.length})</button></div>
            {area && <button type="button" className="btn ghost" onClick={() => setArea(null)}>{areaName} ×</button>}
          </div>
          <ol className="rr-list bb-rows" {...keep}><AnimatePresence initial={false} mode="popLayout">{shown.map(row)}</AnimatePresence></ol>
          {!list.length && <p className="tk-help">Nothing here yet. Add what this part of the business rests on.</p>}
          <div className="rr-add">{list.length > CAP && <button type="button" className="btn" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Show fewer" : `Show all ${list.length}`}</button>}</div>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Does the money <span className="tip-wrap">add up?<Tip term="proven only">Counts only the money in that holds up in real sales, against everything you spend. If that still covers your costs, the business doesn't depend on a guess.</Tip></span></span></h2>
          <Money a={a} />
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>

      <div className="panel sc-chart bb-panel">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">What the business <span className="tip-wrap">rests on<Tip term="settled">A bet is settled once its evidence is proven. The bar fills as more of the bets behind each question are settled.</Tip></span></span></h2>
        <p className="tk-help">Four questions. Pick one to see its bets, or add to it.</p>
        <div className="bb-areas">{a.areas.map((g) => (
          <section key={g.id} className={"bb-area" + (area === g.id ? " on" : "")}>
            <h3><button type="button" aria-pressed={area === g.id} onClick={() => show(g.id)}>{g.name}</button></h3>
            <div className="bb-track"><motion.i className="st-backed" initial={{ width: 0 }} animate={{ width: `${g.list.length ? (g.settled / g.list.length) * 100 : 0}%` }} transition={spring} /></div>
            <small>{g.settled} of {g.list.length} settled</small>
            <ul>{g.types.map(([k, n]) => { const c = g.list.filter((x) => x.block === k).length; return <li key={k}><span>{n}</span><b>{c}</b><button type="button" className="bb-plus" aria-label={`Add to ${n}`} onClick={() => add(k)}>Add</button></li>; })}</ul>
          </section>))}</div>
      </div>

      <details className="panel sc-chart tk-fold bb-classic">
        <summary><h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">See it as the classic canvas</span></h2><small>The same bets in the nine boxes of the Business Model Canvas</small></summary>
        <div className="bm-grid">{BLOCKS.map(([k, name, line]) => (
          <section key={k} className={"bm-cell bb-cell bm-" + k}>
            <h3 className="bm-h">{name}</h3>
            <ul>{(m.blocks[k] || []).filter(named).map((x) => <li key={x.id}><i className={"st-" + (EVS[x.ev] || "wait")} title={evName(x.ev)} /><button type="button" onClick={() => find(x.id)}>{x.text}</button>{MONEY.has(k) && x.amt ? <b>{money(x.amt)}</b> : null}</li>)}</ul>
            {!(m.blocks[k] || []).some(named) && <small>{line}</small>}
          </section>))}</div>
        <CanvasCredit />
        <div className="bb-cfoot"><ul className="ps-key of-key"><li><i className="st-backed" />Proven</li><li><i className="st-guess" />Some evidence</li><li><i className="st-gap" />A guess</li></ul>
          <button type="button" className="btn" onClick={() => { download(canvasReport(m), "business-model-canvas.html", "text/html"); flash("Canvas downloaded"); }}>Save this canvas</button></div>
      </details>
    </div>
  );
}

mount(App);
