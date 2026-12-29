// Roadmap builder: takes the studio's ranked list and fills Now, Next and Later by team capacity.
// Pin anything by hand; everything else flows in rank order. Won't-haves go to Not planned.
import React, { useMemo, useState } from "react";
import { motion, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Sel, Field, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, esc, C } from "./lib/report.js";
import { SAMPLE as PSAMPLE, PKEY, validP, score } from "./lib/initiatives.js";

import { LANES, RSAMPLE as SAMPLE, validR as valid, plan } from "./lib/roadmap-model.js";
import { phrase } from "./lib/words.js";

function markdown(rm, { byLane, used }) {
  const out = [`# ${rm.title}`, ""];
  for (const l of LANES) {
    const L = rm.lanes[l];
    out.push(`## ${L.label}: ${L.window} (${phrase(L.note)})`, `Capacity ${fmt(used[l], 1)} of ${fmt(L.capacity, 1)} person-weeks.`, "");
    byLane[l].forEach((i) => out.push(`- ${i.name} (${i.effort === "" ? "no effort estimate yet" : `${fmt(i.effort, 1)} wk`}${i.rank ? `, rank ${i.rank}` : ""}${i.pinned ? ", placed by hand" : ""})${rm.themes[i.id] ? ` · ${rm.themes[i.id]}` : ""}`));
    if (!byLane[l].length) out.push("- Nothing yet");
    out.push("");
  }
  out.push("## Not planned", ...byLane.out.map((i) => `- ${i.name}${i.reason ? ` (${phrase(i.reason)})` : ""}`));
  return out.join("\n");
}

export function report(rm, { byLane, used }) {
  const cap = LANES.reduce((a, l) => a + (+rm.lanes[l].capacity || 0), 0);
  const ask = [...LANES, "out"].reduce((a, l) => a + byLane[l].reduce((b, i) => b + (+i.effort || 0), 0), 0);
  const col = (l) => {
    const L = rm.lanes[l];
    const items = byLane[l].map((i) => `<div class="card"><b>${esc(i.name)}</b><small>${i.effort === "" ? "No effort estimate yet" : `${fmt(i.effort, 1)} wk`}${i.rank ? ` · rank ${i.rank}` : ""}${i.pinned ? " · placed by hand" : ""}${rm.themes[i.id] ? ` · ${esc(rm.themes[i.id])}` : ""}</small></div>`).join("") || `<p><small>Nothing yet</small></p>`;
    return `<div class="col"><h3>${esc(L.label)}</h3><small>${esc(L.window)} · ${esc(L.note)}</small>${items}</div>`;
  };
  const body = stats([["Capacity", `${fmt(cap, 1)} wk`], ["Asked for", `${fmt(ask, 1)} wk`, ask > cap ? "bad" : "good"], ["In Now", String(byLane.now.length)], ["Not planned", String(byLane.out.length)]]) +
    `<h2>How full each lane is</h2>` +
    bars(LANES.map((l) => { const L = rm.lanes[l], u = used[l] || 0, c = +L.capacity || 0; return { label: L.label, sub: L.window, value: u, parts: [{ v: Math.min(u, c), c: C.a }, { v: Math.max(0, u - c), c: C.bad }, { v: Math.max(0, c - u), c: "#c9d3d2" }] }; }), { max: Math.max(...LANES.map((l) => Math.max(+rm.lanes[l].capacity || 0, used[l] || 0))), unit: " wk", label: "Person-weeks used per lane" }) +
    legend([[C.a, "Used"], ["#c9d3d2", "Room left"], [C.bad, "Over capacity"]]) +
    `<h2>The roadmap</h2><div class="cols">${LANES.map(col).join("")}</div>` +
    (byLane.out.length ? `<h2>Not planned</h2><ul>${byLane.out.map((i) => `<li>${esc(i.name)}${i.reason ? ` <small>(${esc(phrase(i.reason))})</small>` : ""}</li>`).join("")}</ul>` : "");
  return reportHTML({ title: rm.title, kicker: "Now, Next, Later roadmap", summary: `${byLane.now.length} item${byLane.now.length === 1 ? "" : "s"} committed for ${rm.lanes.now.label} (${phrase(rm.lanes.now.window)}), filled in rank order against ${fmt(cap, 1)} person-weeks of capacity.${byLane.out.length ? ` ${byLane.out.length} item${byLane.out.length === 1 ? " doesn't" : "s don't"} fit yet.` : ""}`, body });
}

function Card({ it, rm, setRm }) {
  const move = (v) => setRm((p) => { const pins = { ...p.pins }; if (v === "auto") delete pins[it.id]; else pins[it.id] = v; return { ...p, pins }; });
  return (
    <motion.li layout layoutId={it.id} transition={spring} className={"rm-card" + (it.pinned ? " pinned" : "")}>
      <div className="rm-card-top">
        <b>{it.name}</b>
        <span className="rm-meta">{it.effort === "" ? "No effort estimate yet" : `${fmt(it.effort, 1)} wk`}{it.rank ? ` · #${it.rank}` : ""}</span>
      </div>
      <input className="rm-theme" aria-label={`Theme or note for ${it.name}`} placeholder="Theme or note" value={rm.themes[it.id] || ""}
        onChange={(e) => setRm((p) => ({ ...p, themes: { ...p.themes, [it.id]: e.target.value } }))} />
      <div className="rm-card-foot">
        <Sel label={`Lane for ${it.name}`} value={it.pinned ? it.lane : "auto"} onChange={move}
          opts={[["auto", "Place by rank"], ["now", "Pin to Now"], ["next", "Pin to Next"], ["later", "Pin to Later"], ["out", "Leave out"]]} />
        {it.src === "studio" && <a href={`/toolkit/prd?item=${it.id}`}>PRD</a>}
        {it.src === "extra" && <button type="button" className="tk-remove" onClick={() => setRm((p) => ({ ...p, extras: p.extras.filter((x) => x.id !== it.id) }))}>Remove</button>}
      </div>
      {it.reason && <small className="rm-why">{it.reason}</small>}
    </motion.li>
  );
}

function App() {
  const [rm, setRm] = useSlice("roadmap", SAMPLE, valid);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const ranked = useMemo(() => score(studio), [studio]);
  const p = useMemo(() => plan(rm, ranked), [rm, ranked]);
  const [flash, toast] = useToast();
  const [draft, setDraft] = useState({ name: "", effort: "" });
  const setLane = (l, patch) => setRm((s) => ({ ...s, lanes: { ...s.lanes, [l]: { ...s.lanes[l], ...patch } } }));
  const total = LANES.reduce((a, l) => a + (+rm.lanes[l].capacity || 0), 0);
  const demand = [...p.byLane.now, ...p.byLane.next, ...p.byLane.later, ...p.byLane.out].reduce((a, i) => a + (+i.effort || 0), 0);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Roadmap title" value={rm.title} onChange={(e) => setRm({ ...rm, title: e.target.value })} />
        <div className="tk-actions">
          <ExportMenu flash={flash} name="roadmap" report={() => report(rm, p)} markdown={() => markdown(rm, p)}
            onReset={() => { if (confirm("Clear your pins, notes and capacity back to the sample?")) setRm(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="tk-grid">
        <section className="tk-col">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Set your <span className="tip-wrap">capacity<Tip term="capacity">How much work your team can take on in a period, in person-weeks. Two people for two weeks is four.</Tip></span></span></h2>
          <p className="tk-help">Person-weeks your team can spend in each window. Items fill in rank order from the <a href="/toolkit/prioritize">prioritization studio</a> until a lane is full.</p>
          <div className="rm-cap">
            {LANES.map((l) => (
              <div key={l} className="rm-cap-row">
                <Field label={rm.lanes[l].label}><input className="tk-text" aria-label={`${rm.lanes[l].label} window`} value={rm.lanes[l].window} onChange={(e) => setLane(l, { window: e.target.value })} /></Field>
                <Field label="Person-weeks"><Num label={`${rm.lanes[l].label} capacity`} min={0} step={1} value={rm.lanes[l].capacity} onChange={(v) => setLane(l, { capacity: v })} /></Field>
              </div>
            ))}
          </div>
          <label className="tk-check"><input type="checkbox" checked={rm.keepWonts} onChange={(e) => setRm({ ...rm, keepWonts: e.target.checked })} /> Let Won't-have items in if there's room</label>
        </section>

        <section className="tk-col">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Check the fit</span></h2>
          <div className="tk-stats">
            <div><small>Capacity</small><b>{fmt(total, 1)} wk</b></div>
            <div><small>Asked for</small><b>{fmt(demand, 1)} wk</b></div>
            <div><small>Not planned</small><b>{p.byLane.out.length}</b></div>
          </div>
          <p className="tk-help">{demand > total
            ? `You're asking for ${fmt(demand - total, 1)} more person-weeks than you have. The lowest-ranked work drops to Not planned.`
            : `Everything fits, with ${fmt(total - demand, 1)} person-weeks spare.`}</p>
          <h3 className="tk-sub">Add work that isn't in the studio</h3>
          <form className="rm-add" onSubmit={(e) => { e.preventDefault(); if (!draft.name.trim()) return; setRm((s) => ({ ...s, extras: [...s.extras, { id: "x" + uid(), name: draft.name.trim(), effort: draft.effort === "" ? "" : +draft.effort || 1 }] })); setDraft({ name: "", effort: "" }); }}>
            <input className="tk-text" aria-label="Work item name" placeholder="For example, tech debt or a compliance fix" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Num label="Effort in person-weeks" min={0.5} step={0.5} value={draft.effort} onChange={(v) => setDraft({ ...draft, effort: v })} />
            <button className="btn" type="submit">Add</button>
          </form>
          <small className="tk-help">Extra items join the end of the queue unless you pin them.</small>
        </section>
      </div>

        <section className="tk-col wide">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Your <span className="tip-wrap">roadmap<Tip term="Now, Next, Later">A roadmap by priority instead of dates. Now is committed, Next is likely, Later is a direction.</Tip></span></span></h2>
          <LayoutGroup>
            <div className="rm-board">
              {[...LANES, "out"].map((l) => {
                const L = rm.lanes[l];
                const used = p.used[l] || 0;
                const pct = L ? Math.min(100, (used / Math.max(0.01, +L.capacity || 0)) * 100) : 0;
                return (
                  <section key={l} className={"rm-lane rm-" + l} aria-label={L ? L.label : "Not planned"}>
                    <header>
                      <h3>{L ? L.label : "Not planned"}</h3>
                      <small>{L ? `${L.window} · ${L.note}` : "Out of scope for now"}</small>
                      {L && <div className="rm-meter" title={`${fmt(used, 1)} of ${fmt(L.capacity, 1)} person-weeks`}>
                        <motion.span initial={{ width: 0 }} animate={{ width: pct + "%" }} transition={spring} className={used > (+L.capacity || 0) ? "over" : ""} />
                      </div>}
                      {L && <small className="rm-used"><b>{fmt(used, 1)}</b> of {fmt(L.capacity, 1)} wk</small>}
                    </header>
                    <ul>{p.byLane[l].map((it) => <Card key={it.id} it={it} rm={rm} setRm={setRm} />)}</ul>
                  </section>
                );
              })}
            </div>
          </LayoutGroup>
          <p className="tk-next">Tip: change a weight in the <a href="/toolkit/prioritize">studio</a> and come back. The roadmap re-fills from the new rank, and your pins stay put.</p>
        </section>
    </div>
  );
}

mount(App);
