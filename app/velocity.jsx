// Velocity and release forecast: log each sprint's committed, finished and added points, read a
// steady velocity from the last few sprints, and see when the rest of the backlog lands.
import React, { useMemo } from "react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { fmt, useToast, Num, Text, Field, ExportMenu, mount, Tip, useChartW, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { STKEY, validST, SAMPLE as STSAMPLE } from "./lib/story-model.js";
import { BKEY, validB, SAMPLE as BSAMPLE, live } from "./lib/backlog-model.js";
import { VKEY, validV, SAMPLE, analyze, gaps, burn } from "./lib/velocity-model.js";
export { SAMPLE, analyze };

const SITE = { bg: "var(--surface)", done: "var(--accent)", commit: "var(--surface-2)", edge: "var(--border)", add: "var(--orange)", text: "var(--muted)", best: "var(--accent)", likely: "var(--blue)", worst: "var(--orange)", grid: "var(--border)" };
const PRINT = { bg: "#fff", done: C.a, commit: C.soft, edge: C.line, add: C.o, text: C.mute, best: C.a, likely: C.b, worst: C.o, grid: C.line };
const sprintsWord = (n) => (n == null ? "never at this pace" : `${n} sprint${n === 1 ? "" : "s"}`);
// With no sprints logged there is no pace yet, so there is no forecast, not a "never".
const whenWord = (a, n) => (!a.sprints.length ? "no forecast yet" : a.remaining > 0 ? sprintsWord(n) : "no points left");
const nice = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
export const backlogPoints = (bl, st) => live(bl, st).reduce((t, r) => t + (+r.pts || 0), 0);

// Past sprints: committed (outline), finished (solid), added after planning (small orange cap), and the average.
export function velocitySvg(a, P, W = 640) {
  const H = 220, L = 34, B = 34, T = 18, G = 84, n = Math.max(1, a.sprints.length);
  const top = Math.max(1, ...a.sprints.map((s) => Math.max(s.committed, s.done + s.added))) * 1.1;
  const y = (v) => T + (1 - v / top) * (H - T - B), slot = (W - L - G) / n, bw = Math.min(46, slot * 0.6);
  const winFrom = a.sprints.length - a.window;
  const bars = a.sprints.map((s, i) => {
    const x = L + i * slot + (slot - bw) / 2, inWin = i >= winFrom;
    return `<rect x="${x}" y="${y(s.committed)}" width="${bw}" height="${y(0) - y(s.committed)}" rx="3" style="fill:${P.commit};stroke:${P.edge}"><title>${esc(s.name)}: committed ${s.committed}</title></rect>` +
      `<rect x="${x + 5}" y="${y(s.done)}" width="${bw - 10}" height="${y(0) - y(s.done)}" rx="2" style="fill:${P.done};opacity:${inWin ? 1 : 0.45}"><title>${esc(s.name)}: finished ${s.done}</title></rect>` +
      (s.added ? `<rect x="${x + 5}" y="${y(s.done + s.added)}" width="${bw - 10}" height="${y(s.done) - y(s.done + s.added)}" rx="2" style="fill:${P.add};opacity:.75"><title>${esc(s.name)}: ${s.added} added after planning</title></rect>` : "") +
      `<text x="${x + bw / 2}" y="${H - 12}" text-anchor="middle" style="font:11px sans-serif;fill:${P.text}">${esc(String(s.name || `S${i + 1}`).replace(/^Sprint\s*/i, "S"))}</text>`;
  }).join("");
  // Each bar's number sits on a thin halo in the page colour, drawn after the average line, so the line never runs through it.
  const ay = y(a.avg), numY = (s, i) => { const t = y(Math.max(s.committed, s.done + s.added)) - 5; return a.sprints.length && i >= winFrom && ay > t - 14 && ay < t + 4 ? Math.min(t, ay - 6) : t; };
  const nums = a.sprints.map((s, i) => `<text x="${L + i * slot + slot / 2}" y="${numY(s, i)}" text-anchor="middle" style="font:600 12px sans-serif;fill:${P.text};paint-order:stroke;stroke:${P.bg};stroke-width:4px;stroke-linejoin:round">${s.done}</text>`).join("");
  const ax = L + Math.max(0, winFrom) * slot;
  const avg = a.sprints.length ? `<line x1="${ax}" x2="${W - G + 6}" y1="${y(a.avg)}" y2="${y(a.avg)}" style="stroke:${P.likely};stroke-width:2;stroke-dasharray:5 4"/><text x="${W - G + 10}" y="${y(a.avg) - 3}" style="font:600 11px sans-serif;fill:${P.likely}">Average</text><text x="${W - G + 10}" y="${y(a.avg) + 11}" style="font:600 11px sans-serif;fill:${P.likely}">${fmt(a.avg, 1)}</text>` : "";
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Points committed and finished each sprint, average ${fmt(a.avg, 1)}"><line x1="${L}" x2="${W - G}" y1="${y(0)}" y2="${y(0)}" style="stroke:${P.grid}"/>${bars}${avg}${nums}</svg>`;
}
// Release burndown: points left after each future sprint at the best, likely and worst pace.
export function burndownSvg(a, P, W = 640) {
  const H = 220, L = 34, R = 10, T = 14, B = 34;
  const n = Math.max(1, ...[a.forecast.best, a.forecast.likely, a.forecast.worst].filter((v) => v != null)) + 1;
  const top = Math.max(1, a.remaining);
  const x = (i) => L + (i / n) * (W - L - R), y = (v) => T + (1 - v / top) * (H - T - B);
  const line = (pace, c, dash) => { const pts = burn(a.remaining, pace, n); return `<polyline points="${pts.map((v, i) => `${x(i)},${y(v)}`).join(" ")}" style="fill:none;stroke:${c};stroke-width:2.5${dash ? ";stroke-dasharray:6 5" : ""}"/>`; };
  const every = Math.ceil(n / 12);
  const ticks = Array.from({ length: n + 1 }, (_, i) => i).filter((i) => i % every === 0 || i === n).map((i) => `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" style="font:11px sans-serif;fill:${P.text}">${i === 0 ? "Now" : i}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Release burndown: ${a.remaining} points left${a.remaining > 0 ? `, likely done in ${whenWord(a, a.forecast.likely)}` : ""}">` +
    `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" style="stroke:${P.grid}"/><text x="${L - 6}" y="${y(top) + 4}" text-anchor="end" style="font:11px sans-serif;fill:${P.text}">${top}</text><text x="${L - 6}" y="${y(0) + 4}" text-anchor="end" style="font:11px sans-serif;fill:${P.text}">0</text>` +
    (a.lo > 0 ? line(a.lo, P.worst, true) : "") + (a.avg > 0 ? line(a.avg, P.likely) : "") + (a.hi > 0 ? line(a.hi, P.best, true) : "") + ticks + `</svg>`;
}

function markdown(v, a) {
  const f = a.forecast, d = a.dates;
  return [`# ${v.title}`, "", `Velocity: ${fmt(a.avg, 1)} points a sprint (last ${a.window}, range ${a.lo} to ${a.hi}). Trend: ${a.trend}.`, `Points left: ${a.remaining}.`, "",
    "| Case | Pace | Sprints | Lands about |", "|---|---|---|---|",
    `| Best | ${a.hi} | ${f.best ?? (a.sprints.length ? "never" : "-")} | ${nice(d.best) || "-"} |`, `| Likely | ${fmt(a.avg, 1)} | ${f.likely ?? (a.sprints.length ? "never" : "-")} | ${nice(d.likely) || "-"} |`, `| Worst | ${a.lo} | ${f.worst ?? (a.sprints.length ? "never" : "-")} | ${nice(d.worst) || "-"} |`,
    ...(a.added ? [`| Likely, if scope keeps growing | ${fmt(a.avg - a.added, 1)} | ${f.growth ?? (a.sprints.length ? "never" : "-")} | ${nice(d.growth) || "-"} |`] : []), "",
    "| Sprint | Committed | Finished | Added after planning |", "|---|---|---|---|", ...a.sprints.map((s) => `| ${s.name} | ${s.committed} | ${s.done} | ${s.added} |`), "",
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["sprint", "committed", "finished", "added_after_planning"], ...a.sprints.map((s) => [q(s.name), s.committed, s.done, s.added])].map((x) => x.join(",")).join("\n");
}
export function report(v, a = analyze(v, backlogPoints(BSAMPLE(), STSAMPLE()))) {
  const f = a.forecast, d = a.dates;
  const body = stats([["Velocity", `${fmt(a.avg, 1)} a sprint`], ["Points left", String(a.remaining)], ["Likely done in", whenWord(a, f.likely)], ["Checks", `${a.passed} of ${a.checks.length}`, a.passed === a.checks.length ? "good" : "warn"]]) +
    `<h2>Points per sprint</h2>${velocitySvg(a, PRINT)}` + legend([[C.a, "Finished"], [C.soft, "Committed"], [C.o, "Added after planning"], [C.b, `Average of the last ${a.window}`]]) +
    `<h2>When the backlog lands</h2>${burndownSvg(a, PRINT)}` + legend([[C.a, `Best, ${a.hi} a sprint`], [C.b, `Likely, ${fmt(a.avg, 1)} a sprint`], [C.o, `Worst, ${a.lo} a sprint`]]) +
    table(["Case", "Pace", "Sprints", "Lands about"], [["Best", String(a.hi), String(f.best ?? (a.sprints.length ? "Never" : "-")), nice(d.best) || "-"], ["Likely", fmt(a.avg, 1), String(f.likely ?? (a.sprints.length ? "Never" : "-")), nice(d.likely) || "-"], ["Worst", String(a.lo), String(f.worst ?? (a.sprints.length ? "Never" : "-")), nice(d.worst) || "-"],
      ...(a.added ? [["Likely, if scope keeps growing", fmt(a.avg - a.added, 1), String(f.growth ?? (a.sprints.length ? "Never" : "-")), nice(d.growth) || "-"]] : [])]) +
    `<h2>Health checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>` +
    `<h2>Sprint history</h2>` + table(["Sprint", "Committed", "Finished", "Added after planning"], a.sprints.map((s) => [esc(s.name), String(s.committed), String(s.done), String(s.added)]));
  return reportHTML({ title: v.title, kicker: "Velocity and release forecast", body,
    summary: a.sprints.length && !(a.remaining > 0) ? `The team finishes ${fmt(a.avg, 1)} points a sprint, and no points are left to forecast. Add the points left to get a date.` : a.sprints.length ? `At ${fmt(a.avg, 1)} points a sprint, the ${a.remaining} points left take ${sprintsWord(f.likely)}${d.likely ? `, landing about ${nice(d.likely)}` : ""}. Best case ${sprintsWord(f.best)}, worst case ${sprintsWord(f.worst)}.` : "Log a few sprints to get a forecast." });
}

function App() {
  const [v, setV] = useSlice(VKEY, SAMPLE, validV);
  const cw = useChartW();
  const bl = useOther(BKEY, BSAMPLE, validB), st = useOther(STKEY, STSAMPLE, validST);
  const [flash, toast] = useToast();
  const blPts = useMemo(() => backlogPoints(bl, st), [bl, st]);
  const a = useMemo(() => { const r = analyze(v, blPts); return { ...r, ...gaps(v, r) }; }, [v, blPts]);
  const up = (id, patch) => setV((x) => ({ ...x, sprints: x.sprints.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const add = () => setV((x) => ({ ...x, sprints: [...x.sprints, { id: uid(), name: `Sprint ${x.sprints.length + 1}`, committed: "", done: "", added: 0 }] }));
  const send = () => { const pace = Math.max(1, Math.round(a.avg)); updateOther(BKEY, BSAMPLE, (b) => ({ ...b, velocity: pace }), validB); flash(`The backlog and sprint planning now use ${pace} points a sprint`); };
  const f = a.forecast, d = a.dates;

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={add}>Log a sprint</button>
          <ExportMenu flash={flash} name="velocity" report={() => report(v, a)} markdown={() => markdown(v, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your sprints with the sample?")) setV(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">When the backlog <span className="tip-wrap">lands<Tip term="forecast range">The likely case uses your average of the last few sprints. The best and worst cases use your best and worst sprint in that window. Plan around the range, not a single date.</Tip></span></span></h2>
          <div className="au-head">
            <div><b className="kpi-big">{a.remaining > 0 ? f.likely ?? "–" : "–"}</b><small>sprints, likely{d.likely ? `, about ${nice(d.likely)}` : ""}</small></div>
            <div><b className="kpi-big">{a.remaining > 0 ? <>{f.best ?? "–"} to {f.worst ?? "–"}</> : "–"}</b><small>sprints, best to worst case</small></div>
          </div>
          <div className="vl-chart" dangerouslySetInnerHTML={{ __html: burndownSvg(a, SITE, cw) }} />
          <p className="tk-help au-keys"><span><i style={{ background: "var(--accent)" }} />Best, {a.hi} a sprint</span><span><i style={{ background: "var(--blue)" }} />Likely, {fmt(a.avg, 1)}</span><span><i style={{ background: "var(--orange)" }} />Worst, {a.lo}</span></p>
          {a.added > 0 && a.remaining > 0 && <p className="tk-help">If scope keeps growing by about {fmt(a.added, 1)} points a sprint, the likely case is {sprintsWord(f.growth)}{d.growth ? `, about ${nice(d.growth)}` : ""}.</p>}
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">Velocity<Tip term="velocity">Points the team finishes in a sprint. Only finished work counts, so a story that's 90% done counts as zero until it's done.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{fmt(a.avg, 1)} points a sprint</b><small> · {a.trend.toLowerCase()} · last {a.window}</small></div></div>
          <Checks list={a.checks} />
          {(a.not_checked || []).map((t) => <p className="tk-help" style={{ marginBottom: 16 }} key={t}>Not checked. {t}.</p>)}
          <div className="ps-acts"><button type="button" className="btn primary" disabled={!a.avg} onClick={send}>Use {Math.max(1, Math.round(a.avg))} in the backlog</button></div>
          <p className="tk-help">Sets the velocity the backlog and sprint planning use. <a href="/toolkit/backlog">Open the backlog&nbsp;→</a></p>
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Sprint <span className="tip-wrap">history<Tip term="added after planning">Points that came into the sprint after it started, like an urgent bug. A little is normal. A lot means the forecast will slip unless you plan for it.</Tip></span></span></h2>
        <div className="vl-chart" dangerouslySetInnerHTML={{ __html: velocitySvg(a, SITE, cw) }} />
        <p className="tk-help au-keys"><span><i style={{ background: "var(--accent)" }} />Finished</span><span><i style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }} />Committed</span><span><i style={{ background: "var(--orange)" }} />Added after planning</span></p>
        <ol className="vl-rows">
          {v.sprints.length > 3 && <li className="vl-older"><details className="tk-more"><summary>Show {v.sprints.length - 3} older sprint{v.sprints.length - 3 > 1 ? "s" : ""}</summary><ol className="vl-rows">
          {v.sprints.slice(0, -3).map((s) => (
            <li key={s.id}>
              <Text label="Sprint name" value={s.name} onChange={(x) => up(s.id, { name: x })} />
              <label><small>Committed</small><Num label={`Points committed in ${s.name}`} min={0} max={999} value={s.committed} onChange={(x) => up(s.id, { committed: x })} /></label>
              <label><small>Finished</small><Num label={`Points finished in ${s.name}`} min={0} max={999} value={s.done} onChange={(x) => up(s.id, { done: x })} /></label>
              <label><small>Added</small><Num label={`Points added after planning in ${s.name}`} min={0} max={999} value={s.added} onChange={(x) => up(s.id, { added: x })} /></label>
              <button type="button" className="tk-remove" aria-label={`Remove ${s.name}`} onClick={() => setV((x) => ({ ...x, sprints: x.sprints.filter((y) => y.id !== s.id) }))}>Remove</button>
            </li>
          ))}
          </ol></details></li>}
          {v.sprints.slice(-3).map((s) => (
            <li key={s.id}>
              <Text label="Sprint name" value={s.name} onChange={(x) => up(s.id, { name: x })} />
              <label><small>Committed</small><Num label={`Points committed in ${s.name}`} min={0} max={999} value={s.committed} onChange={(x) => up(s.id, { committed: x })} /></label>
              <label><small>Finished</small><Num label={`Points finished in ${s.name}`} min={0} max={999} value={s.done} onChange={(x) => up(s.id, { done: x })} /></label>
              <label><small>Added</small><Num label={`Points added after planning in ${s.name}`} min={0} max={999} value={s.added} onChange={(x) => up(s.id, { added: x })} /></label>
              <button type="button" className="tk-remove" aria-label={`Remove ${s.name}`} onClick={() => setV((x) => ({ ...x, sprints: x.sprints.filter((y) => y.id !== s.id) }))}>Remove</button>
            </li>
          ))}
        </ol>
      </div>

      <details className="panel sc-chart ex-edit tk-fold">
        <summary><h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Your assumptions</span></h2><small>{v.window || 3} sprints averaged, {v.weeks || 2}-week sprints{v.useBacklog ? ", points left from the backlog" : ""}</small></summary>
        <div className="ex-form">
          <Field label="Sprints to average" hint="The last few show how the team works now. Three to five is usual"><Num label="Sprints to average" min={1} max={12} value={v.window} onChange={(x) => setV({ ...v, window: x })} /></Field>
          <Field label="Weeks in a sprint"><Num label="Weeks in a sprint" min={1} max={8} value={v.weeks} onChange={(x) => setV({ ...v, weeks: x })} /></Field>
          <Field label="Next sprint starts" hint="For the dates. Optional"><input type="date" className="tk-text" aria-label="Next sprint starts" value={v.start || ""} onChange={(e) => setV({ ...v, start: e.target.value })} /></Field>
          <div className="tk-field"><span>Points left</span>
            <label className="tk-check vl-check"><input type="checkbox" checked={!!v.useBacklog} onChange={(e) => setV({ ...v, useBacklog: e.target.checked })} /> Read them from the backlog ({blPts})</label>
            {!v.useBacklog && <Num label="Points left" min={0} max={99999} value={v.remaining} onChange={(x) => setV({ ...v, remaining: x })} />}
            <small>{v.useBacklog ? "Stays in step as the backlog changes" : "Type the points left in the release"}</small>
          </div>
        </div>
      </details>

    </div>
  );
}

mount(App);
