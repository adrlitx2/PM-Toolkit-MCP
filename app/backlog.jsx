// Backlog manager: order every story, bug, tech debt and spike in one list, see where the team's
// velocity cuts it into sprints, and check the top of the list is refined before planning.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { STKEY, validST, SAMPLE as STSAMPLE, analyze as stAnalyze } from "./lib/story-model.js";
import { BKEY, validB, SAMPLE, TYPES, PRI, live, forecast, checks, perPoint } from "./lib/backlog-model.js";
export { SAMPLE };
import { useListTools } from "./lib/paste.jsx";
import { read } from "./lib/paste-model.js";

const PTS = [1, 2, 3, 5, 8, 13];
const PASTE_FIELDS = [
  { k: "title", label: "Item", name: true, names: ["title", "name", "summary", "story", "user story", "backlog item", "issue", "task", "what"], read: read.text() },
  { k: "type", label: "Type", names: ["issue type", "kind"], read: read.opts(TYPES, { techdebt: "Tech debt", debt: "Tech debt", feature: "Story", task: "Story", enhancement: "Improvement", research: "Spike", defect: "Bug" }), rule: `Use ${TYPES.join(", ")}.` },
  { k: "pts", label: "Points", names: ["story points", "estimate", "size", "pts", "sp"], read: read.opts(PTS), rule: "Use 1, 2, 3, 5, 8 or 13." },
  { k: "pri", label: "Priority", names: ["moscow"], read: read.opts(PRI, { wont: "Won't" }), rule: "Use Must, Should, Could or Won't." },
  { k: "value", label: "Value", names: ["value to customers", "customer value", "business value"], read: read.dots(), rule: "Use a whole number from 1 to 5." },
  { k: "ready", label: "Ready", names: ["refined", "status ready", "ready for sprint"], read: read.yesno(), rule: "Use Yes or No.", show: (v) => (v ? "Yes" : "Not yet") },
];

const READY = "#0c7a6d", NOT = "#b8460b";
const TYPE_C = { Story: "#2456c9", Bug: "#b8460b", "Tech debt": "#6b5bd6", Spike: "#0c7a6d", Improvement: "#8a6a00" };
const sprintName = (n) => `Sprint ${n}`;

function SprintChart({ rows, velocity }) {
  const n = Math.max(1, ...rows.map((r) => r.sprint));
  const cols = Array.from({ length: n }, (_, i) => rows.filter((r) => r.sprint === i + 1));
  const top = Math.max(velocity, ...cols.map((c) => c.reduce((a, r) => a + r.pts, 0)));
  const H = 220;
  return (
    <div className="bl-chart" role="img" aria-label={`Forecast at ${velocity} points a sprint: ${n} sprints`}>
      <div className="bl-cols" style={{ height: H }}>
        <i className="bl-vel" style={{ bottom: (velocity / top) * H }}><span>Velocity {velocity}</span></i>
        {cols.map((c, i) => (
          <div key={i} className="bl-col">
            <div className="bl-stack">
              {c.map((r) => <motion.span key={r.id} layout transition={spring} title={`${r.title}: ${r.pts || "?"} points, ${r.ready ? "ready" : "not ready"}`}
                style={{ height: Math.max(3, (Math.max(r.pts, 0.5) / top) * H) - 2, background: r.ready ? READY : NOT }}>{(r.pts / top) * H > 22 ? <b>{r.pts}</b> : null}</motion.span>)}
            </div>
          </div>
        ))}
      </div>
      <div className="bl-labels">{cols.map((c, i) => <small key={i}>{sprintName(i + 1)}<br /><b>{c.reduce((a, r) => a + r.pts, 0)} pts</b></small>)}</div>
    </div>
  );
}

function markdown(b, rows) {
  return [`# ${b.title}`, "", `Velocity: ${b.velocity} points a sprint.`, "",
    "| # | Item | Type | Priority | Points | Value | Ready | Sprint |", "|---|---|---|---|---|---|---|---|",
    ...rows.map((r, i) => `| ${i + 1} | ${r.title} | ${r.type} | ${r.pri} | ${r.pts || "?"} | ${r.value} | ${r.ready ? "Yes" : "No"} | ${r.sprint} |`), "",
    ...checks(rows).map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(rows) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["order", "item", "type", "priority", "points", "value", "ready", "forecast_sprint"], ...rows.map((r, i) => [i + 1, q(r.title), r.type, r.pri, r.pts, r.value, r.ready ? "yes" : "no", r.sprint])].map((x) => x.join(",")).join("\n");
}
export function report(b, rows = forecast(live(b, STSAMPLE()), b.velocity)) {
  const n = Math.max(1, ...rows.map((r) => r.sprint)), c = checks(rows), pts = rows.reduce((a, r) => a + r.pts, 0);
  const top = Math.max(b.velocity, ...Array.from({ length: n }, (_, i) => rows.filter((r) => r.sprint === i + 1).reduce((a, r) => a + r.pts, 0)));
  const W = 640, H = 220, cw = Math.min(120, (W - 40) / n - 16);
  const svg = `<svg viewBox="0 0 ${W} ${H + 46}" width="100%" role="img" aria-label="Sprint forecast">` +
    Array.from({ length: n }, (_, i) => { let y = H; const x = 20 + i * (cw + 16);
      return rows.filter((r) => r.sprint === i + 1).map((r) => { const h = Math.max(2, (r.pts / top) * H) - 2; y -= h + 2; return `<rect x="${x}" y="${y + 2}" width="${cw}" height="${h}" rx="3" fill="${r.ready ? C.good : C.warn}"><title>${esc(r.title)}</title></rect>${h > 16 ? `<text x="${x + cw / 2}" y="${y + 2 + h / 2 + 4}" text-anchor="middle" class="v" fill="#fff">${r.pts}</text>` : ""}`; }).join("") +
        `<text x="${x + cw / 2}" y="${H + 18}" text-anchor="middle" class="s">Sprint ${i + 1}</text>`; }).join("") +
    `<line x1="10" x2="${W - 10}" y1="${H - (b.velocity / top) * H}" y2="${H - (b.velocity / top) * H}" stroke="${C.line}" stroke-dasharray="4 4"/><text x="${W - 10}" y="${H - (b.velocity / top) * H - 6}" text-anchor="end" class="s">Velocity ${b.velocity}</text></svg>`;
  const body = stats([["Items", String(rows.length)], ["Points", String(pts)], ["Sprints at this velocity", String(n)], ["Health checks", `${c.filter((x) => x[1]).length} of ${c.length}`, c.every((x) => x[1]) ? "good" : "warn"]]) +
    `<h2>Forecast at ${b.velocity} points a sprint</h2>${svg}` + legend([[C.good, "Ready"], [C.warn, "Needs refining"]]) +
    `<h2>Health checks</h2><ul>${c.map(([nm, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(nm)}. ${esc(t)}.</li>`).join("")}</ul>` +
    `<h2>The backlog, in order</h2>` + table(["#", "Item", "Type", "Priority", "Points", "Ready", "Sprint"], rows.map((r, i) => [String(i + 1), esc(r.title), esc(r.type), esc(r.pri), String(r.pts || "?"), r.ready ? "Yes" : `<span style="color:${C.warn}">No</span>`, String(r.sprint)]));
  const near = rows.filter((r) => r.sprint <= 2 && !r.ready).length;
  return reportHTML({ title: b.title, kicker: "Backlog forecast", body,
    summary: !rows.length ? "No backlog items yet. Add some to see the forecast." : `${pts} points of work is about ${n} sprint${n > 1 ? "s" : ""} at ${b.velocity} points each.${near ? ` ${near} item${near > 1 ? "s" : ""} in the next two sprints still need refining.` : " The next two sprints are ready to plan."}` });
}

function App() {
  const [b, setB] = useSlice(BKEY, SAMPLE, validB);
  const stories = useOther(STKEY, STSAMPLE, validST);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => forecast(live(b, stories), b.velocity), [b, stories]);
  const c = checks(rows), n = Math.max(1, ...rows.map((r) => r.sprint));
  const up = (id, patch) => setB((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const move = (i, d) => setB((s) => { const a = [...s.items], j = i + d; if (j < 0 || j >= a.length) return s; [a[i], a[j]] = [a[j], a[i]]; return { ...s, items: a }; });
  const sortIt = () => {
    const by = new Map(rows.map((r) => [r.id, r]));
    setB((s) => ({ ...s, items: [...s.items].sort((x, y) => { const a = by.get(x.id), z = by.get(y.id); return PRI.indexOf(a.pri) - PRI.indexOf(z.pri) || perPoint(z) - perPoint(a); }) }));
    flash("Sorted by priority, then value per point");
  };
  const pull = () => {
    const have = new Set(b.items.map((x) => x.stId).filter(Boolean));
    const add = stories.items.filter((s) => !have.has(s.id)).map((s) => { const a = stAnalyze(s); return { id: uid(), stId: s.id, type: "Story", title: String(s.want || "New story").replace(/^to\s+/i, "").replace(/^./, (c) => c.toUpperCase()), pts: a.pts, pri: a.pri, value: "", ready: a.ready }; });
    setB((s) => ({ ...s, items: [...s.items, ...add] }));
    flash(add.length ? `Added ${add.length} stor${add.length > 1 ? "ies" : "y"} to the bottom. Set ${add.length > 1 ? "their" : "its"} value, then sort.` : "Every story is already in the backlog");
  };
  const lt = useListTools({ items: b.items, sample: SAMPLE().items, fields: PASTE_FIELDS, noun: { one: "item", many: "items" },
    make: (row) => ({ id: uid(), type: "Story", title: "", pts: "", pri: "Should", value: "", ready: false, ...row }),
    apply: (items, { cleared }) => setB((p) => ({ ...p, items, title: cleared && p.title === SAMPLE().title ? "My backlog" : p.title })),
    snapshot: () => b, restore: (old) => setB(old),
    note: "A row with no type comes in as a Story, with no priority as Should, and with no Ready as not ready yet" });

  const addOne = () => { const id = uid(); setB((s) => ({ ...s, items: [...s.items, { id, type: "Story", title: "", pts: "", pri: "Should", value: "", ready: false }] })); setOpen(id); };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull in user stories</button>
          <button type="button" className="btn" onClick={addOne}>Add item</button>
          {lt.buttons}
          <ExportMenu flash={flash} name="backlog" report={() => report(b, rows)} markdown={() => markdown(b, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your backlog with the sample?")) setB(SAMPLE()); }} />
        </div>
      </div>
      {toast}
      {lt.panel}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Sprint <span className="tip-wrap">forecast<Tip term="velocity">How many story points the team finishes in a typical sprint. Use the average of your last three sprints. The list is cut into sprints in order, so the forecast never reorders your backlog.</Tip></span></span></h2>
          <div className="bl-vin">
            <span className="label">Velocity, points a sprint</span>
            <Num label="Velocity" value={b.velocity} min={1} max={200} onChange={(v) => setB({ ...b, velocity: v })} />
            <span className="bl-sum">{rows.reduce((a, r) => a + r.pts, 0)} points is about <b>{n} sprint{n > 1 ? "s" : ""}</b></span>
          </div>
          <SprintChart rows={rows} velocity={+b.velocity || 1} />
          <ul className="ps-key"><li><i style={{ background: READY }} />Ready</li><li><i style={{ background: NOT }} />Needs refining</li></ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Backlog <span className="tip-wrap">health<Tip term="refined">A refined item is clear enough to pull into a sprint: sized, with acceptance criteria. Teams aim to keep about two sprints of refined work at the top.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{c.filter((x) => x[1]).length} of {c.length} checks pass</b><small>{rows.filter((r) => r.sprint <= 2).length} items in the next two sprints</small></div></div>
          <Checks list={c} />
          {(() => { const near = rows.filter((r) => r.sprint <= 2), tot = near.reduce((a, r) => a + r.pts, 0) || 1; return <>
            <span className="label bl-mixh">Mix of work in the next two <span className="tip-wrap">sprints<Tip term="mix">Points by type. A healthy backlog keeps room for bugs and tech debt, not only new stories.</Tip></span></span>
            <div className="bl-mix">{TYPES.map((t) => { const v = near.filter((r) => r.type === t).reduce((a, r) => a + r.pts, 0); return v ? <motion.i key={t} initial={false} animate={{ width: (v / tot) * 100 + "%" }} transition={spring} style={{ background: TYPE_C[t] }} title={`${t}: ${v} points`} /> : null; })}</div>
            <ul className="ps-key">{TYPES.map((t) => { const v = near.filter((r) => r.type === t).reduce((a, r) => a + r.pts, 0); return v ? <li key={t}><i style={{ background: TYPE_C[t] }} />{t} {Math.round((v / tot) * 100)}%</li> : null; })}</ul>
          </>; })()}
          <div className="ps-acts">
            <button type="button" className="btn primary" onClick={sortIt}>Sort by priority and value</button>
            <a className="btn" href="/toolkit/stories">Refine in user stories</a>
          </div>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">The backlog, in <span className="tip-wrap">order<Tip term="order">The top is what the team does next. Move items up or down, or sort by priority and then by value per point.</Tip></span></span></h2>
      <p className="tk-help">Items linked to a user story take their size, priority and readiness from it.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, i) => (
            <React.Fragment key={r.id}>
              {(i === 0 || rows[i - 1].sprint !== r.sprint) && <li className="bl-cut" aria-hidden="true"><span>{sprintName(r.sprint)}</span></li>}
              <motion.li layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
                <button type="button" className="kano-head sc-head bl" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                  <span className="tk-idx">{i + 1}</span>
                  <span className="kano-name">{r.title || "New item"}<small><span className="bl-type" style={{ "--c": TYPE_C[r.type] }}>{r.type}</span> · {r.pri} · {r.value === "" || r.value == null ? "value not set" : `value ${r.value} of 5`}{r.linked ? " · from user stories" : ""}</small></span>
                  <span className="kano-bw"><small>Points</small><b>{r.pts || "?"}</b></span>
                  <span className="kano-cat" style={{ "--c": r.ready ? READY : NOT }}>{r.ready ? "Ready" : "Refine"}</span>
                </button>
                <AnimatePresence initial={false}>{open === r.id && (
                  <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                    <div className="bl-move">
                      <button type="button" className="btn" disabled={i === 0} onClick={() => move(b.items.findIndex((x) => x.id === r.id), -1)}>Move up</button>
                      <button type="button" className="btn" disabled={i === rows.length - 1} onClick={() => move(b.items.findIndex((x) => x.id === r.id), 1)}>Move down</button>
                    </div>
                    {r.linked ? <p className="bl-linked">Linked to a user story{r.why?.length ? `. It still needs: ${r.why.join(", ").toLowerCase()}.` : ", and it's ready."} <a href="/toolkit/stories">Edit it in user stories</a></p> : <>
                      <Field wide label="Item"><Text label="Item" value={r.title} onChange={(v) => up(r.id, { title: v })} /></Field>
                      <Field label="Story points"><Sel label="Story points" numeric value={r.pts} onChange={(v) => up(r.id, { pts: v })} opts={[[0, "Not sized"], 1, 2, 3, 5, 8, 13].map((x) => Array.isArray(x) ? x : [x, String(x)])} /></Field>
                      <Field label="Priority"><Sel label="Priority" value={r.pri} onChange={(v) => up(r.id, { pri: v })} opts={PRI} /></Field>
                      <Field label="Refined and ready" hint="Sized, clear and testable"><Sel label="Ready" value={r.ready ? "y" : "n"} onChange={(v) => up(r.id, { ready: v === "y" })} opts={[["y", "Yes"], ["n", "Not yet"]]} /></Field>
                    </>}
                    <Field label="Type"><Sel label="Type" value={r.type} onChange={(v) => up(r.id, { type: v })} opts={TYPES} /></Field>
                    <Field label="Value to customers" hint="1 is nice to have, 5 is critical"><Dots label="Value" value={r.value} onChange={(v) => up(r.id, { value: v })} /></Field>
                    <button type="button" className="tk-remove" onClick={() => { setB((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove from the backlog</button>
                  </motion.div>)}
                </AnimatePresence>
              </motion.li>
            </React.Fragment>
          ))}
        </ol>
      </LayoutGroup>
      {!rows.length && <p className="pl-empty">Your backlog is empty. Add an item, pull in user stories, or paste your list from a spreadsheet.</p>}

      <details className="tk-how">
        <summary>How the forecast works</summary>
        <p>The list is read from the top. Items fill a sprint until the next one would go over your velocity, then the next sprint starts. One item bigger than the velocity gets a sprint of its own, which is a sign it should be split.</p>
        <p>Sorting puts Must items first, then Should, Could and Won't. Inside each group, items with more value per story point go higher.</p>
      </details>
    </div>
  );
}

mount(App);
