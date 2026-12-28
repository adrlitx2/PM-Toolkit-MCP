// Sprint planning: work out capacity from who's in, commit work from the top of the backlog,
// set a sprint goal and track a burndown against an even pace.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { STKEY, validST, SAMPLE as STSAMPLE } from "./lib/story-model.js";
import { BKEY, validB, SAMPLE as BSAMPLE, live, forecast } from "./lib/backlog-model.js";
import { SPKEY, validSP, SAMPLE, capacity, commit, burndown, checks, model, nextSprint } from "./lib/sprint-model.js";
export { SAMPLE };

const ST = { "On pace": "#0c7a6d", Done: "#0c7a6d", "A little behind": "#2456c9", Behind: "#b8460b", "Not started": "#6b7280" };

function Burn({ b, total, W = 400, H = 210 }) {
  const P = 30, x = (d) => P + (d / b.len) * (W - P * 2), y = (v) => H - P - (Math.max(0, v) / Math.max(1, total)) * (H - P * 2);
  const pts = b.log.map((v, d) => `${x(d)},${y(v)}`).join(" ");
  return (
    <svg className="sp-burn" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Burndown: ${b.left} of ${total} points left on day ${b.day} of ${b.len}`}>
      {[0, 0.5, 1].map((f) => <g key={f}><line x1={P} x2={W - P} y1={y(total * f)} y2={y(total * f)} className="sp-grid" /><text x={P - 6} y={y(total * f) + 4} textAnchor="end" className="sp-ax">{Math.round(total * f)}</text></g>)}
      {Array.from({ length: b.len + 1 }, (_, d) => d).filter((d) => d % (b.len > 12 ? 2 : 1) === 0).map((d) => <text key={d} x={x(d)} y={H - 8} textAnchor="middle" className="sp-ax">{d}</text>)}
      <line x1={x(0)} y1={y(total)} x2={x(b.len)} y2={y(0)} className="sp-ideal" />
      {b.log.length > 1 && <motion.polyline points={pts} className="sp-line" initial={false} animate={{ points: pts }} transition={spring} />}
      {b.log.map((v, d) => <circle key={d} cx={x(d)} cy={y(v)} r={d === b.day ? 5 : 3.5} className={"sp-dot" + (d === b.day ? " now" : "")} />)}
    </svg>
  );
}

function markdown(sp, cap, c, b, ck) {
  return [`# ${sp.title}`, "", `Sprint goal: ${sp.goal || "(not set)"}`, "",
    `Capacity: ${cap.avail} of ${cap.full} person-days (${Math.round(cap.share * 100)}%), about ${cap.points} points.`, `Committed: ${c.pts} points in ${c.items.length} items.`, "",
    "| # | Item | Type | Priority | Points |", "|---|---|---|---|---|", ...c.items.map((r, i) => `| ${i + 1} | ${r.title} | ${r.type} | ${r.pri} | ${r.pts} |`), "",
    `Burndown: ${b.left} points left on day ${b.day} of ${b.len} (${b.state}).`, "", ...ck.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(c) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["order", "item", "type", "priority", "points"], ...c.items.map((r, i) => [i + 1, q(r.title), r.type, r.pri, r.pts])].map((x) => x.join(",")).join("\n");
}
export function report(sp, bl = BSAMPLE(), st = STSAMPLE()) {
  const { cap, c, b, ck, done, carried } = model(sp, bl, st);
  const dn = new Set(done.map((r) => r.id)), cr = new Set(carried.map((r) => r.id));
  const W = 640, H = 230, P = 34, x = (d) => P + (d / b.len) * (W - P * 2), y = (v) => H - P - (Math.max(0, v) / Math.max(1, c.pts)) * (H - P * 2);
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Burndown">` +
    [0, 0.5, 1].map((f) => `<line x1="${P}" x2="${W - P}" y1="${y(c.pts * f)}" y2="${y(c.pts * f)}" stroke="${C.line}"/><text x="${P - 6}" y="${y(c.pts * f) + 4}" text-anchor="end" class="s">${Math.round(c.pts * f)}</text>`).join("") +
    Array.from({ length: b.len + 1 }, (_, d) => `<text x="${x(d)}" y="${H - 10}" text-anchor="middle" class="s">${d}</text>`).join("") +
    `<line x1="${x(0)}" y1="${y(c.pts)}" x2="${x(b.len)}" y2="${y(0)}" stroke="${C.line}" stroke-width="2" stroke-dasharray="6 5"/>` +
    (b.log.length > 1 ? `<polyline points="${b.log.map((v, d) => `${x(d)},${y(v)}`).join(" ")}" fill="none" stroke="${C.a}" stroke-width="3"/>` : "") +
    b.log.map((v, d) => `<circle cx="${x(d)}" cy="${y(v)}" r="4" fill="${C.a}"/>`).join("") + `</svg>`;
  const body = stats([["Capacity", `${cap.points} pts`], ["Committed", `${c.pts} pts`, c.pts <= cap.points ? "good" : "warn"], ["Team in", `${Math.round(cap.share * 100)}%`], ["Burndown", b.state, b.state === "Behind" ? "warn" : b.state === "On pace" || b.state === "Done" ? "good" : ""]]) +
    `<div class="callout"><p><small>Sprint goal</small></p><p><b>${esc(sp.goal || "Not set yet")}</b></p></div>` +
    `<h2>Burndown, day ${b.day} of ${b.len}</h2>${svg}` + legend([[C.a, "Points left"], [C.line, "Even pace"]]) +
    `<h2>Committed work</h2>` + table(["#", "Item", "Type", "Priority", "Points"], c.items.map((r, i) => [String(i + 1), esc(r.title) + (dn.has(r.id) ? " (done)" : cr.has(r.id) ? " (carried over)" : ""), esc(r.type), esc(r.pri), String(r.pts)])) +
    `<h2>Capacity</h2>` + table(["Role", "Days in", "Days off"], sp.team.map((t) => [esc(t.role), String(cap.len - Math.min(cap.len, +t.off || 0)), String(+t.off || 0)])) +
    `<p><small>${cap.avail} of ${cap.full} person-days. At a velocity of ${bl.velocity}, that's about ${cap.points} points.</small></p>` +
    `<h2>Checks</h2><ul>${ck.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: sp.title, kicker: "Sprint plan", body,
    summary: `${c.pts} points committed against about ${cap.points} points of capacity. ${b.day ? `On day ${b.day} of ${b.len}, ${b.left} points are left (${b.state.toLowerCase()}).` : "The sprint hasn't started."}` });
}

function App() {
  const [sp, setSp] = useSlice(SPKEY, SAMPLE, validSP);
  const bl = useOther(BKEY, BSAMPLE, validB);
  const st = useOther(STKEY, STSAMPLE, validST);
  const [flash, toast] = useToast();
  const { rows, cap, c, b, ck, done, carried } = useMemo(() => model(sp, bl, st), [sp, bl, st]);
  const doneIds = new Set(done.map((r) => r.id)), carryIds = new Set(carried.map((r) => r.id));
  const tickDone = (id) => setSp((s) => { const cur = new Set(s.done || []); cur.has(id) ? cur.delete(id) : cur.add(id); return { ...s, done: [...cur] }; });
  const left = c.items.filter((r) => !doneIds.has(r.id));
  const upT = (id, patch) => setSp((s) => ({ ...s, team: s.team.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const toggle = (id) => setSp((s) => { const cur = new Set(c.ids); cur.has(id) ? cur.delete(id) : cur.add(id); return { ...s, picked: rows.filter((r) => cur.has(r.id)).map((r) => r.id) }; });
  const setBurn = (i, v) => setSp((s) => ({ ...s, burn: s.burn.map((x, j) => (j === i ? v : x)) }));
  const nearTop = rows.slice(0, Math.max(10, c.items.length + 4));
  const fill = Math.min(1, cap.points ? c.pts / cap.points : 0);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={sp.title} onChange={(e) => setSp({ ...sp, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => { setSp({ ...sp, picked: null }); flash("Picked ready work from the top of the backlog"); }}>Auto-fill from the backlog</button>
          <ExportMenu flash={flash} name="sprint-plan" report={() => report(sp, bl, st)} markdown={() => markdown(sp, cap, c, b, ck)} csv={() => csv(c)}
            onReset={() => { if (confirm("Replace your sprint with the sample?")) setSp(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Capacity and <span className="tip-wrap">commitment<Tip term="capacity">Your velocity scaled by how much of the team is in this sprint. With one person out for two of ten days on a team of four, capacity is 95% of a normal sprint.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>Capacity</small><b>{cap.points}<i> pts</i></b></span>
            <span><small>Committed</small><b className={c.pts > cap.points ? "sp-over" : ""}>{c.pts}<i> pts</i></b></span>
            <span><small>Team in</small><b>{Math.round(cap.share * 100)}<i>%</i></b></span>
          </div>
          <div className="sp-fill" aria-hidden="true"><motion.i initial={false} animate={{ width: fill * 100 + "%" }} transition={spring} className={c.pts > cap.points ? "over" : ""} /></div>
          <p className="sp-note">{c.pts > cap.points ? `${c.pts - cap.points} points over capacity. Take something out or agree it's a stretch.` : cap.points === c.pts ? `The sprint is full at a velocity of ${bl.velocity}.` : `${cap.points - c.pts} point${cap.points - c.pts === 1 ? "" : "s"} of room left at a velocity of ${bl.velocity}.`} <a href="/toolkit/backlog">Change the velocity in the backlog</a></p>
          <Field wide label="Sprint goal" hint="One sentence on what the sprint is for"><Text label="Sprint goal" value={sp.goal} onChange={(v) => setSp({ ...sp, goal: v })} /></Field>
          <span className="label sp-ckh">Plan checks</span>
          <Checks list={ck} />
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">Burndown<Tip term="burndown">Points left at the end of each day, against an even pace from the commitment down to zero. Log the points left each day at stand-up.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{b.left} points left</b><small>Day {b.day} of {b.len}</small></div><span className="kano-cat" style={{ "--c": ST[b.state] }}>{b.state}</span></div>
          <Burn b={b} total={c.pts} />
          <ul className="ps-key"><li><i style={{ background: "var(--blue)" }} />Points left</li><li><i className="sp-dash" />Even pace</li></ul>
          <div className="sp-log">
            <span className="label">Points left at the end of each day</span>
            <div className="sp-days">{sp.burn.map((v, i) => <label key={i}><small>Day {i}</small><Num label={`Points left on day ${i}`} min={0} value={v} onChange={(x) => setBurn(i, x)} /></label>)}</div>
            <div className="ps-acts">
              <button type="button" className="btn" disabled={sp.burn.length > b.len} onClick={() => setSp({ ...sp, burn: [...sp.burn, sp.burn.length ? sp.burn[sp.burn.length - 1] : c.pts] })}>Log the next day</button>
              <button type="button" className="btn" disabled={!sp.burn.length} onClick={() => setSp({ ...sp, burn: sp.burn.slice(0, -1) })}>Remove the last day</button>
            </div>
          </div>
          <details className="sp-close">
            <summary>Finish the sprint</summary>
            <p className="tk-help">Tick what got finished. Anything left goes into the next sprint first, ahead of new work.</p>
            <ul className="sp-donelist">{c.items.map((r) => <li key={r.id}><label><input type="checkbox" checked={doneIds.has(r.id)} onChange={() => tickDone(r.id)} /><span>{r.title}</span><small>{r.pts} pts</small></label></li>)}</ul>
            <button type="button" className="btn primary" disabled={!c.items.length} onClick={() => { if (confirm(`Start the next sprint? ${left.length} unfinished item${left.length === 1 ? "" : "s"} will carry over.`)) { setSp(nextSprint(sp, c)); flash(left.length ? `Carried ${left.length} unfinished item${left.length === 1 ? "" : "s"} into the next sprint` : "Started the next sprint"); } }}>Start the next sprint</button>
          </details>
        </div>
      </div>

      <div className="sp-mid">
        <div>
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Pick the <span className="tip-wrap">work<Tip term="picking">Auto-fill takes ready items from the top of the backlog until capacity is full, skipping anything too big to fit. Tick or untick to change it.</Tip></span></span></h2>
          <p className="tk-help">The top of your backlog, in order. Items that aren't refined can't be picked.</p>
          <LayoutGroup>
            <ol className="kano-list sp-pick">
              {nearTop.map((r, i) => { const on = c.ids.includes(r.id); return (
                <motion.li key={r.id} layout transition={spring} className={"kano-row" + (on ? " picked" : "")}>
                  <label className={"sp-row" + (r.ready && r.pts ? "" : " off")}>
                    <input type="checkbox" checked={on} disabled={!on && (!r.ready || !r.pts)} onChange={() => toggle(r.id)} />
                    <span className="tk-idx">{i + 1}</span>
                    <span className="kano-name">{r.title}<small>{r.type} · {r.pri}{carryIds.has(r.id) ? " · carried over" : ""}{r.ready ? "" : " · needs refining"}</small></span>
                    <span className="kano-bw"><small>Points</small><b>{r.pts || "?"}</b></span>
                  </label>
                </motion.li>); })}
            </ol>
          </LayoutGroup>
        </div>
        <div>
          <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Who's <span className="tip-wrap">in<Tip term="days off">Days each person is out this sprint, for leave, holidays or other work.</Tip></span></span></h2>
          <div className="sp-len"><span className="label">Sprint length in working days</span><Num label="Sprint length" min={1} max={30} value={sp.len} onChange={(v) => setSp({ ...sp, len: v })} /></div>
          <ul className="sp-team">
            {sp.team.map((t) => (
              <li key={t.id}>
                <Text label="Role" value={t.role} onChange={(v) => upT(t.id, { role: v })} />
                <label><small>Days off</small><Num label={`Days off for ${t.role || "this person"}`} min={0} max={sp.len} value={t.off} onChange={(v) => upT(t.id, { off: v })} /></label>
                <button type="button" className="us-acx" aria-label={`Remove ${t.role || "this person"}`} onClick={() => setSp({ ...sp, team: sp.team.filter((x) => x.id !== t.id) })}>×</button>
              </li>))}
          </ul>
          <button type="button" className="btn" onClick={() => setSp({ ...sp, team: [...sp.team, { id: uid(), role: "", off: 0 }] })}>Add a person</button>
        </div>
      </div>

      <details className="tk-how">
        <summary>How the plan works</summary>
        <p>Capacity is your velocity times the share of person-days the team is in. Auto-fill then takes refined items from the top of the backlog until that's full. Anything too big to fit is skipped, so check whether a skipped Must item should go in instead.</p>
        <p>The burndown compares the points left each day with an even pace from the commitment down to zero. A line above the pace means the team is behind.</p>
        <p>When the sprint ends, tick what got finished and start the next one. Finished items drop out of later plans, and unfinished ones go in first, so carried-over work is planned before new work.</p>
      </details>
    </div>
  );
}

mount(App);
