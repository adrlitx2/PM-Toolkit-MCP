// Value Proposition Canvas: what one customer is trying to do, what hurts and what they'd love,
// set against what you offer. Fit is the weighted share of pains and gains the offer answers.
import React, { useMemo, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, useToast, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C, meter } from "./lib/report.js";
import { PKEY as PERKEY, validP as validPer, SAMPLE as PERSAMPLE, lines, rolePhrase } from "./lib/persona-model.js";
import { BMKEY, validBM, SAMPLE as BMSAMPLE } from "./lib/bmc-model.js";
import { VKEY, validV, SAMPLE, PARTS, RATE, LINK, EV, analyze } from "./lib/vpc-model.js";
export { SAMPLE };

const EVN = Object.fromEntries(EV);
const name = (k) => PARTS.find((p) => p[0] === k)[1];
const live = (l) => (l || []).filter((x) => String(x.text || "").trim());

function Half({ m, a, side, hot, setHot }) {
  const parts = PARTS.filter((p) => p[3] === side);
  const linked = (x) => (hot ? (hot.links || []).includes(x.id) || (x.links || []).includes(hot.id) || hot.id === x.id : false);
  return (
    <div className={"vp-half vp-" + side}>
      <span className="vp-tag">{side === "map" ? "Value map" : "Customer profile"}</span>
      {parts.map(([k, nm, line]) => (
        <div key={k} className={"vp-block vp-b-" + k}>
          <span className="bm-h">{nm}</span>
          {!live(m[k]).length && <small>{line}</small>}
          <ul>{live(m[k]).map((x) => {
            const on = k === "pains" ? a.relieved.has(x.id) : k === "gains" ? a.created.has(x.id) : null;
            return (
              <li key={x.id} className={(linked(x) ? "hl " : "") + (on === false ? "open" : "")} onMouseEnter={() => LINK[k] && setHot(x)} onMouseLeave={() => setHot(null)}>
                {RATE[k] && <i className="vp-rate" style={{ "--r": x.v === "" ? 0 : x.v || 1 }} title={x.v === "" ? `${RATE[k]} not rated yet` : `${RATE[k]} ${x.v} of 5`} />}
                <span>{x.text}</span>
                {on != null && <b className={on ? "ok" : "no"}>{on ? "Answered" : "Open"}</b>}
                {LINK[k] && <b className={(x.links || []).length ? "ok" : "no"}>{(x.links || []).length ? `${x.links.length} ${LINK[k] === "pains" ? "pain" : "gain"}${x.links.length > 1 ? "s" : ""}` : "Not tied"}</b>}
              </li>);
          })}</ul>
        </div>
      ))}
    </div>
  );
}

function markdown(m, a) {
  return [`# ${m.title}`, "", m.statement ? `> ${m.statement}` : "", "", `Fit: ${Math.round(a.fit * 100)}% (pains ${Math.round(a.painCov * 100)}%, gains ${Math.round(a.gainCov * 100)}%)`, "",
    ...PARTS.flatMap(([k, nm]) => [`## ${nm}`, ...live(m[k]).map((x) => `- ${x.text}${RATE[k] ? (x.v === "" ? " (not rated yet)" : ` (${RATE[k].toLowerCase()} ${x.v} of 5)`) : ""}${LINK[k] ? ` → ${(x.links || []).map((id) => live(m[LINK[k]]).find((y) => y.id === id)?.text).filter(Boolean).join("; ") || "not tied"}` : ""}`), ""]),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(m) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["part", "entry", "rating", "evidence", "answers"], ...PARTS.flatMap(([k, nm]) => live(m[k]).map((x) => [q(nm), q(x.text), RATE[k] ? x.v : "", LINK[k] ? EVN[x.ev || 1] : "", q((x.links || []).map((id) => live(m[LINK[k]] || []).find((y) => y.id === id)?.text).filter(Boolean).join("; "))]))].map((r) => r.join(",")).join("\n");
}
export function report(m, a = analyze(m)) {
  const col = (side) => PARTS.filter((p) => p[3] === side).map(([k, nm]) => `<div style="padding:10px 12px;border-top:1px solid ${C.line}"><b style="font:600 11px 'Space Grotesk';color:${C.mute}">${esc(nm)}</b>${live(m[k]).map((x) => {
    const on = k === "pains" ? a.relieved.has(x.id) : k === "gains" ? a.created.has(x.id) : LINK[k] ? (x.links || []).length > 0 : null;
    return `<div style="margin-top:4px;font-size:12.5px">${on == null ? "" : `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${on ? C.a : C.o};margin-right:6px"></span>`}${esc(x.text)}${RATE[k] ? ` <span style="color:${C.mute}">${x.v}/5</span>` : ""}</div>`; }).join("")}</div>`).join("");
  const canvas = `<style>@media (max-width:620px){.vpg{grid-template-columns:1fr!important}}</style><div class="vpg" style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:12px 0">` +
    `<div style="border:1px solid ${C.line};border-radius:6px;overflow:hidden"><div style="padding:8px 12px;font:600 12px 'Space Grotesk';background:${C.soft}">Value map</div>${col("map")}</div>` +
    `<div style="border:1px solid ${C.line};border-radius:18px;overflow:hidden"><div style="padding:8px 14px;font:600 12px 'Space Grotesk';background:${C.soft}">Customer profile</div>${col("profile")}</div></div>`;
  const body = stats([["Fit", `${Math.round(a.fit * 100)}%`, a.fit >= 0.7 ? "good" : "warn"], ["Pains answered", `${Math.round(a.painCov * 100)}%`], ["Gains answered", `${Math.round(a.gainCov * 100)}%`], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`]]) +
    `<h2>Fit</h2>${meter(a.fit * 100, { mark: 70 })}<p><small>Weighted by severity and importance. Pains count for 60% of fit, gains for 40%.</small></p>` +
    `<h2>The canvas</h2>${canvas}` + legend([[C.a, "Answered or tied"], [C.o, "Still open"]]) +
    (a.openPains.length || a.openGains.length ? `<h2>Still open</h2>` + table(["Open", "Kind", "Rating"], [...a.openPains.map((x) => [esc(x.text), "Pain", `${x.v} of 5`]), ...a.openGains.map((x) => [esc(x.text), "Gain", `${x.v} of 5`])]) : "") +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: m.title, kicker: "Value Proposition Canvas", body,
    summary: `${m.statement ? `“${m.statement}”. ` : ""}The offer answers ${Math.round(a.painCov * 100)}% of the pains and ${Math.round(a.gainCov * 100)}% of the gains, by weight.${a.openPains[0] ? ` The biggest open pain is “${a.openPains[0].text}”.` : ""}` });
}

function App() {
  const [m, setM] = useSlice(VKEY, SAMPLE, validV);
  const personas = useOther(PERKEY, PERSAMPLE, validPer);
  const a = useMemo(() => analyze(m), [m]);
  const [sel, setSel] = useState("pains");
  const [hot, setHot] = useState(null);
  const [flash, toast] = useToast();
  const edRef = useRef(null);
  const list = m[sel] || [];
  const setList = (k, fn) => setM((s) => ({ ...s, [k]: fn(s[k] || []) }));
  const up = (id, patch) => setList(sel, (l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const persona = personas.items.find((p) => p.id === m.personaId);
  const pull = (pid) => {
    const p = personas.items.find((x) => x.id === pid); if (!p) return setM({ ...m, personaId: "" });
    const has = live(m.jobs).length || live(m.pains).length;
    if (has && !confirm(`Replace the jobs and pains with ${p.name}'s goals and pains? Pain relievers tied to the old pains lose those ties.`)) return setM({ ...m, personaId: pid });
    const jobs = lines(p.goals).map((t) => ({ id: uid(), text: t[0].toUpperCase() + t.slice(1), v: 3 }));
    const pains = lines(p.pains).map((t) => ({ id: uid(), text: t[0].toUpperCase() + t.slice(1), v: 3 }));
    setM((s) => ({ ...s, personaId: pid, title: `${p.name}: ${p.role}`, jobs, pains, relievers: (s.relievers || []).map((x) => ({ ...x, links: [] })) }));
    flash(`Pulled ${jobs.length} jobs and ${pains.length} pains from ${p.name}. Rate them next.`);
  };
  const send = () => {
    const text = String(m.statement || "").trim();
    if (!text) return flash("Write the value proposition first");
    const evs = [...live(m.relievers), ...live(m.creators)].map((x) => +x.ev || 1);
    const ev = evs.length ? Math.round(evs.reduce((s, v) => s + v, 0) / evs.length) : 1;
    let made = false;
    updateOther(BMKEY, BMSAMPLE, (b) => {
      const segs = b.blocks.segments || (b.blocks.segments = []);
      let seg = persona && segs.find((g) => g.personaId === persona.id);
      if (persona && !seg) { seg = { id: uid(), text: persona.role || persona.name, ev: persona.ev === "" ? "" : +persona.ev >= 4 ? 3 : +persona.ev >= 3 ? 2 : 1, imp: "", personaId: persona.id }; segs.push(seg); made = true; }
      const vp = b.blocks.vp || (b.blocks.vp = []);
      const old = vp.find((x) => x.fromVpc) || vp.find((x) => x.text.trim().toLowerCase() === text.toLowerCase());
      const entry = { text, ev, imp: "", seg: seg ? [...new Set([...(old?.seg || []), seg.id])] : old?.seg || [], fromVpc: true };
      if (old) Object.assign(old, entry); else vp.push({ id: uid(), ...entry });
      return b;
    }, validBM);
    flash(`Sent to the Business Model Canvas${made ? ", with a new customer segment" : ""}`);
  };
  const pass = a.checks.filter((c) => c[1]).length;
  const meta = PARTS.find((p) => p[0] === sel);
  const target = LINK[sel];

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} />
        <div className="tk-actions">
          <ExportMenu flash={flash} name="value-proposition" report={() => report(m, a)} markdown={() => markdown(m, a)} csv={() => csv(m)}
            onReset={() => { if (confirm("Replace your canvas with the sample?")) setM(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The <span className="tip-wrap">canvas<Tip term="Value Proposition Canvas">The right side is one customer: the jobs they're trying to get done, what hurts and what they'd love. The left side is your offer. Fit is how much of the right side the left side answers.</Tip></span></span></h2>
          <p className="tk-help">Hover a pain reliever or gain creator to see what it answers. Orange marks what nothing answers yet.</p>
          <div className="vp-canvas">
            <Half m={m} a={a} side="map" hot={hot} setHot={setHot} />
            <Half m={m} a={a} side="profile" hot={hot} setHot={setHot} />
          </div>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">Fit<Tip term="fit">Each pain counts by its severity and each gain by its importance. Pains are 60% of fit and gains 40%, because taking a pain away moves people more than a nice extra.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>Fit</small><b><Count value={a.fit * 100} /><i>%</i></b></span>
            <span><small>Pains answered</small><b><Count value={a.painCov * 100} /><i>%</i></b></span>
          </div>
          <div className="vp-fields">
            <Field label="For which persona"><Sel label="Persona" value={m.personaId || ""} onChange={pull} opts={[["", "No persona"], ...personas.items.map((p) => [p.id, `${p.name || "Unnamed"}, ${p.role ? rolePhrase(p.role) : "no role"}`])]} /></Field>
            <Field label="The value proposition, in one line"><Text area rows={2} label="Value proposition" value={m.statement || ""} onChange={(v) => setM({ ...m, statement: v })} /></Field>
          </div>
          {a.openPains[0] && <p className="vp-open"><span className="label">Biggest open pain</span><b>{a.openPains[0].text}</b><small>Severity {a.openPains[0].v} of 5</small></p>}
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts"><button type="button" className="btn primary" onClick={send}>Send to the Business Model Canvas</button><a className="btn" href="/toolkit/bmc">Open the Business Model Canvas</a></div>
        </div>
      </div>

      <div className="panel sc-chart vp-edit" ref={edRef}>
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht"><span className="tip-wrap">{meta[1]}<Tip term={meta[1]}>{meta[2]}.{target ? ` Tie each one to the ${target} it answers, so the fit score knows.` : RATE[sel] ? ` Rate ${RATE[sel].toLowerCase()} from 1 to 5.` : ""}</Tip></span></span></h2>
        <div className="bm-tabs" role="tablist" aria-label="Parts">{PARTS.map(([k, nm]) => <button key={k} type="button" role="tab" aria-selected={sel === k} className={sel === k ? "on" : ""} onClick={() => setSel(k)}>{nm}</button>)}</div>
        <ol className="bm-list">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((x) => (
              <motion.li key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring}>
                <div className="bm-row">
                  <Field wide label="Entry"><Text label="Entry" value={x.text} onChange={(v) => up(x.id, { text: v })} /></Field>
                  {RATE[sel] && <div className="tk-field"><span>{RATE[sel]}</span><Dots label={RATE[sel]} value={x.v === "" ? 0 : +x.v || 1} onChange={(v) => up(x.id, { v })} /></div>}
                  {target && <Field label="Evidence it works"><Sel label="Evidence" numeric value={x.ev === "" ? "" : x.ev || 1} onChange={(v) => up(x.id, { ev: v })} opts={EV} /></Field>}
                  {target && <div className="dp-pick"><span className="label">Answers which {target}</span><div>{live(m[target]).map((g) => { const on = (x.links || []).includes(g.id); return (
                    <label key={g.id} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => up(x.id, { links: on ? x.links.filter((y) => y !== g.id) : [...(x.links || []), g.id] })} />{g.text}</label>); })}</div></div>}
                  <button type="button" className="tk-remove" onClick={() => setM((s) => ({ ...s, [sel]: s[sel].filter((y) => y.id !== x.id), ...(sel === "pains" ? { relievers: s.relievers.map((r) => ({ ...r, links: (r.links || []).filter((l) => l !== x.id) })) } : {}), ...(sel === "gains" ? { creators: s.creators.map((r) => ({ ...r, links: (r.links || []).filter((l) => l !== x.id) })) } : {}) }))}>Remove</button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
        <button type="button" className="btn" onClick={() => setList(sel, (l) => [...l, { id: uid(), text: "", v: RATE[sel] ? "" : 0, ...(target ? { links: [], ev: "" } : {}) }])}>Add to {meta[1].toLowerCase()}</button>
      </div>

      <details className="tk-how">
        <summary>How fit is scored</summary>
        <p>Each pain counts by its severity and each gain by its importance, from 1 to 5. A pain counts as answered once a pain reliever is tied to it, and a gain once a gain creator is.</p>
        <p>Fit is 60% the share of pain weight answered and 40% the share of gain weight answered. Sending to the Business Model Canvas adds the one-line value proposition there, tied to this persona's segment, with evidence averaged from the relievers and creators.</p>
      </details>
    </div>
  );
}

mount(App);
