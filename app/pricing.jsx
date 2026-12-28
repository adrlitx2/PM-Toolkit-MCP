// Pricing: the price range buyers accept, from a Van Westendorp survey, and a Good, Better, Best plan
// checked against it. The blended price can become a segment's yearly value in market sizing.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, stats, table, legend, esc, C } from "./lib/report.js";
import { PRKEY, validPr, SAMPLE, analyze } from "./lib/pricing-model.js";
import { MKEY, SAMPLE as MSAMPLE, validM } from "./lib/market-model.js";
export { SAMPLE };

const usd = (v) => (v == null || v === "" ? "–" : "$" + fmt(v, v < 100 && v % 1 ? 2 : 0));
const LINES = [["tooCheap", "Too cheap to trust", "var(--orange)", C.o, "4 3"], ["notCheap", "Not a bargain", "var(--orange)", C.o, ""], ["notExp", "Not expensive", "var(--blue)", C.b, ""], ["tooExp", "Too expensive", "var(--blue)", C.b, "4 3"]];
const series = (a) => ({ tooCheap: a.c.tooCheap, notCheap: a.notCheap, notExp: a.notExp, tooExp: a.c.tooExp });

function Curves({ a }) {
  const W = 560, H = 300, L = 44, R = 14, T = 14, B = 52;
  if (!a.rows.length) return <p className="tk-help">Paste survey answers below to see the curves.</p>;
  const lo = a.prices[0], hi = a.prices[a.prices.length - 1];
  const x = (p) => L + ((p - lo) / Math.max(1, hi - lo)) * (W - L - R), y = (v) => T + (1 - v) * (H - T - B);
  const s = series(a), path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${x(a.prices[i]).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const marks = [[a.opp, "Least pushback"], [a.ipp, "Seen as normal"]].filter(([p]) => p != null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot pr-plot" role="img" aria-label={`Buyers accept prices from ${usd(a.pmc)} to ${usd(a.pme)}`}>
      {a.pmc != null && a.pme != null && <motion.rect initial={false} animate={{ x: x(a.pmc), width: Math.max(0, x(a.pme) - x(a.pmc)) }} transition={spring} y={T} height={H - T - B} className="pr-band" />}
      {[0, 0.5, 1].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} className="al" textAnchor="end">{v * 100}%</text></g>)}
      {LINES.map(([k, , c, , d]) => <motion.path key={k} initial={false} animate={{ d: path(s[k]) }} transition={spring} fill="none" stroke={c} strokeWidth="2.25" strokeDasharray={d} strokeLinejoin="round" />)}
      {marks.map(([p, t]) => <line key={t} x1={x(p)} x2={x(p)} y1={T} y2={H - B} className="pr-mark" />)}
      {a.tiers.filter((t) => t.price >= lo && t.price <= hi).map((t) => <g key={t.id} className={"pr-tier" + (a.inRange(t.price) ? "" : " out")}><line x1={x(t.price)} x2={x(t.price)} y1={H - B} y2={H - B + 8} /><text x={x(t.price)} y={H - B + 22} textAnchor="middle">{t.name}</text></g>)}
      <text x={L} y={H - 6} className="al">{usd(lo)}</text><text x={W - R} y={H - 6} className="al" textAnchor="end">{usd(hi)} a month</text>
    </svg>
  );
}

function markdown(s, a) {
  return [`# ${s.title}`, "", `Buyers accept ${usd(a.pmc)} to ${usd(a.pme)}. Least pushback at ${usd(a.opp)}, seen as a normal price at ${usd(a.ipp)}. ${a.rows.length} answers.`, "",
    "| Tier | Price | Expected share | In range | What's included |", "|---|---|---|---|---|",
    ...a.tiers.map((t) => `| ${t.name} | ${usd(t.price)} | ${fmt(t.mix)}% | ${a.inRange(t.price) ? "Yes" : "No"} | ${t.has || ""} |`), "",
    `Blended price: ${usd(a.blended)} a customer a month, ${usd(a.blended * 12)} a year.`, "",
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["tier", "price_month", "expected_share_pct", "in_range", "included"], ...a.tiers.map((t) => [q(t.name), t.price, t.mix, a.inRange(t.price) ? "yes" : "no", q(t.has)]), [],
    ["price", "too_cheap", "not_cheap", "not_expensive", "too_expensive"], ...a.prices.filter((_, i) => i % 4 === 0).map((p, k) => { const i = k * 4; return [p, a.c.tooCheap[i].toFixed(3), a.notCheap[i].toFixed(3), a.notExp[i].toFixed(3), a.c.tooExp[i].toFixed(3)]; })]
    .map((r) => r.join(",")).join("\n");
}
function curvesSVG(a) {
  if (!a.rows.length) return "";
  const W = 620, H = 280, L = 46, R = 14, T = 12, B = 40, lo = a.prices[0], hi = a.prices[a.prices.length - 1];
  const x = (p) => L + ((p - lo) / Math.max(1, hi - lo)) * (W - L - R), y = (v) => T + (1 - v) * (H - T - B), s = series(a);
  const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${x(a.prices[i]).toFixed(1)},${y(v).toFixed(1)}`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Price sensitivity curves">
${a.pmc != null && a.pme != null ? `<rect x="${x(a.pmc)}" y="${T}" width="${x(a.pme) - x(a.pmc)}" height="${H - T - B}" fill="${C.soft}"/>` : ""}
${[0, 0.5, 1].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${C.line}"/><text x="${L - 6}" y="${y(v) + 4}" class="s" text-anchor="end">${v * 100}%</text>`).join("")}
${LINES.map(([k, , , c, d]) => `<path d="${path(s[k])}" fill="none" stroke="${c}" stroke-width="2.25"${d ? ` stroke-dasharray="${d}"` : ""}/>`).join("")}
${a.tiers.filter((t) => t.price >= lo && t.price <= hi).map((t) => `<text x="${x(t.price)}" y="${H - 22}" text-anchor="middle" class="s" fill="${a.inRange(t.price) ? C.ink : C.o}">▲ ${esc(t.name)}</text>`).join("")}
<text x="${L}" y="${H - 4}" class="s">${usd(lo)}</text><text x="${W - R}" y="${H - 4}" class="s" text-anchor="end">${usd(hi)} a month</text></svg>`;
}
export function report(s, a = analyze(s)) {
  const body = stats([["Buyers accept", `${usd(a.pmc && Math.round(a.pmc))} to ${usd(a.pme && Math.round(a.pme))}`], ["Least pushback", usd(a.opp && Math.round(a.opp))], ["Blended price", `${usd(Math.round(a.blended))} a month`, "good"], ["Answers", String(a.rows.length), a.rows.length >= 30 ? "" : "warn"]]) +
    `<h2>What buyers will pay</h2>` + curvesSVG(a) + legend(LINES.map(([, t, , c]) => [c, t])) +
    `<p class="note">The shaded band is the range buyers accept: past its left edge too many think it's too cheap to trust, past its right edge too many think it's too expensive.</p>` +
    `<h2>Your tiers</h2>` + bars(a.tiers.map((t) => ({ label: `${t.name} · ${usd(t.price)}`, sub: t.has || "", value: t.mix, shown: `${fmt(t.mix)}%`, color: a.inRange(t.price) ? C.a : C.o })), { max: 100, unit: "%", label: "Expected share of buyers" }) +
    table(["Tier", "Price a month", "Expected share", "In range", "Included"], a.tiers.map((t) => [esc(t.name), usd(t.price), `${fmt(t.mix)}%`, a.inRange(t.price) ? "Yes" : `<b style="color:${C.warn}">No</b>`, esc(t.has || "")])) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "Pricing", body,
    summary: a.rows.length ? `Buyers accept ${usd(Math.round(a.pmc))} to ${usd(Math.round(a.pme))} a month. With the tiers as set, the average customer pays ${usd(Math.round(a.blended))} a month, ${usd(Math.round(a.blended * 12))} a year.` : "Add survey answers to find the range buyers accept." });
}

function App() {
  const [s, setS] = useSlice(PRKEY, SAMPLE, validPr);
  const market = useOther(MKEY, MSAMPLE, validM);
  const a = useMemo(() => analyze(s), [s]);
  const [open, setOpen] = useState(null), [seg, setSeg] = useState("");
  const [flash, toast] = useToast();
  const up = (id, patch) => setS((x) => ({ ...x, tiers: x.tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const raw = (id) => s.tiers.find((t) => t.id === id) || {};
  const pass = a.checks.filter((c) => c[1]).length;
  const segs = market.items || [], target = segs.find((g) => g.id === seg);
  const yearly = Math.round(a.blended * 12), already = target && Math.round(+target.value) === yearly;
  const send = () => {
    if (!target) return;
    updateOther(MKEY, MSAMPLE, (m) => { const g = m.items.find((x) => x.id === target.id); if (g) g.value = yearly; return m; }, validM);
    flash(`${target.name} is now worth ${usd(yearly)} a year in market sizing`);
  };
  const add = () => { const id = uid(); setS((x) => ({ ...x, tiers: [...x.tiers, { id, name: "New tier", price: "", mix: "", has: "" }] })); setOpen(id); };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Add a tier</button>
          <ExportMenu flash={flash} name="pricing" report={() => report(s, a)} markdown={() => markdown(s, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your survey and tiers with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">What buyers will <span className="tip-wrap">pay<Tip term="price sensitivity">Each buyer names four prices: too cheap to trust, a bargain, getting expensive, and too expensive to consider. Where the curves cross shows the range most people accept.</Tip></span></span></h2>
          <div className="au-head pr-head">
            <div><b className="kpi-big">{usd(a.pmc && Math.round(a.pmc))}–{usd(a.pme && Math.round(a.pme))}</b><small>the range buyers accept, a month</small></div>
            <div><b className="kpi-big">{usd(a.opp && Math.round(a.opp))}</b><small><span>least <span className="tip-wrap">pushback<Tip term="least pushback">Where as many people think it's too cheap as think it's too expensive. The fewest buyers object here, but it's often lower than you need.</Tip></span></span></small></div>
            <div><b className="kpi-big">{usd(a.ipp && Math.round(a.ipp))}</b><small><span>seen as a normal <span className="tip-wrap">price<Tip term="normal price">Where as many people call it a bargain as call it expensive. Usually close to what the market already pays.</Tip></span></span></small></div>
          </div>
          <Curves a={a} />
          <p className="tk-help au-keys pr-keys">{LINES.map(([k, t, c, , d]) => <span key={k}><i className={d ? "dash" : ""} style={{ "--c": c }} />{t}</span>)}<span><i className="band" />Accepted range</span><span><i className="mark" />Least pushback, normal price</span></p>
          <h3 className="tk-sub">Expected share of buyers by tier</h3>
          <ol className="pr-tiers">
            {a.tiers.map((t) => <li key={t.id} className={a.inRange(t.price) ? "" : "out"}><span><b>{t.name}</b><small>{usd(t.price)} a month{t.price === "" ? " · no price yet" : a.inRange(t.price) ? "" : " · outside the range"}</small></span><i><motion.em initial={false} animate={{ width: `${a.mixSum && t.mix !== "" ? (t.mix / a.mixSum) * 100 : 0}%` }} transition={spring} /></i><b className="pr-mix">{t.mix === "" ? "–" : `${fmt(a.mixSum ? (t.mix / a.mixSum) * 100 : 0)}%`}</b></li>)}
          </ol>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Your <span className="tip-wrap">plan<Tip term="blended price">What the average customer pays: each tier's price weighted by the share of buyers you expect on it.</Tip></span></span></h2>
          <div className="au-head">
            <div><b className="kpi-big">{usd(Math.round(a.blended))}</b><small>the average customer pays a month</small></div>
            <div><b className="kpi-big">{usd(yearly)}</b><small>a year</small></div>
          </div>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          {segs.length > 0 && <div className="pr-send">
            <Field label="Use this price in market sizing" hint="Sets what one customer in that segment is worth a year"><Sel label="Segment" value={target?.id || ""} onChange={setSeg} opts={[["", "Pick a segment"], ...segs.map((g) => [g.id, `${g.name} (now ${usd(+g.value)} a year)`])]} /></Field>
            <button type="button" className="btn primary" disabled={!target || !yearly || already} onClick={send}>{already ? `${target.name} uses this price` : `Set it to ${usd(yearly)} a year`}</button>
          </div>}
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">Tiers<Tip term="Good, Better, Best">Two or three plans at clearly different prices. Most buyers pick the middle one when the top tier makes it look like good value.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.tiers.map((t) => (
              <motion.li key={t.id} className="kano-row lc-row" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>
                  <span className="kano-name">{t.name}<small>{t.has || "Say what's included"}</small></span>
                  <span className="kano-cat" style={{ "--c": t.price === "" ? "var(--muted)" : a.inRange(t.price) ? "var(--accent)" : "var(--orange)" }}>{t.price === "" ? "No price yet" : `${usd(t.price)} a month`}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === t.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field label="Tier"><Text label="Tier" value={raw(t.id).name} onChange={(x) => up(t.id, { name: x })} /></Field>
                        <Field label="Price a month ($)"><Num label="Price a month" min={0} value={raw(t.id).price} onChange={(x) => up(t.id, { price: x })} /></Field>
                        <Field label="Expected share of buyers (%)" hint="Shares are scaled to add up to 100"><Num label="Expected share" min={0} max={100} value={raw(t.id).mix} onChange={(x) => up(t.id, { mix: x })} /></Field>
                        <Field wide label="What's included" hint="The few things that make someone move up a tier"><Text label="What's included" value={raw(t.id).has} onChange={(x) => up(t.id, { has: x })} /></Field>
                        <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, tiers: x.tiers.filter((y) => y.id !== t.id) })); setOpen(null); }}>Remove this tier</button>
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
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Survey <span className="tip-wrap">answers<Tip term="survey answers">One buyer a line, four prices each: too cheap to trust, a bargain, getting expensive, too expensive. Paste them from a spreadsheet or a form export.</Tip></span></span></h2>
        <Text area rows={8} label="Survey answers" placeholder="40, 90, 220, 350" value={s.survey} onChange={(v) => setS((x) => ({ ...x, survey: v }))} />
        <p className="tk-help">{a.rows.length} usable answer{a.rows.length === 1 ? "" : "s"}{a.bad.length ? `, ${a.bad.length} skipped` : ""}. Ask the four questions in this order: at what price would it be so cheap you'd doubt it, a bargain, getting expensive, too expensive to consider.</p>
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>For every price, the tool counts the share of buyers who'd call it too cheap, not a bargain, not expensive and too expensive. The accepted range runs from where "too cheap" crosses "not a bargain" to where "too expensive" crosses "not expensive". This is the Van Westendorp method.</p>
        <p>The blended price weights each tier's price by the share of buyers you expect on it. Sending it to market sizing sets that segment's yearly value to the blended price × 12, so TAM, SAM, SOM and Feature ROI's market check all move with it.</p>
      </details>
    </div>
  );
}

mount(App);
