// User stories: write stories with acceptance criteria, size them in story points, check each one
// against INVEST, and see how many points are ready for a sprint. Pulls stories from the PRD.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, readSlice } from "./lib/store.js";
import { spring, fmt, useToast, copy, Text, Sel, Field, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { SAMPLE as PRDSAMPLE } from "./lib/prd-model.js";
import { STKEY, validST, SAMPLE, PRI, POINTS, analyze, story, acDone } from "./lib/story-model.js";
export { SAMPLE, analyze };

const ST_COLOR = { Ready: "#0c7a6d", Almost: "#2456c9", "Needs work": "#b8460b" };
const FIX = { I: "it waits on other work", N: "it says how to build it, not what", V: "it doesn't say why it matters", E: "it has no size yet", S: "it's too big for one sprint, so split it", T: "its acceptance criteria are missing or incomplete" };
const STATUS = ["Ready", "Almost", "Needs work"];
const order = (r) => PRI.indexOf(r.pri) * 10 + STATUS.indexOf(r.status);
const acText = (a) => `Given ${a.given || "…"}\nWhen ${a.when || "…"}\nThen ${a.then || "…"}`;

function PointsChart({ rows }) {
  const pris = PRI.filter((p) => rows.some((r) => r.pri === p));
  const max = Math.max(1, ...pris.map((p) => rows.filter((r) => r.pri === p).reduce((a, r) => a + r.pts, 0)));
  return (
    <div className="us-chart" role="img" aria-label="Story points by priority and readiness">
      {pris.map((p) => {
        const mine = rows.filter((r) => r.pri === p), tot = mine.reduce((a, r) => a + r.pts, 0);
        return (
          <div key={p} className="us-bar">
            <span className="us-pri">{p}</span>
            <div className="us-track">
              {STATUS.map((s) => { const v = mine.filter((r) => r.status === s).reduce((a, r) => a + r.pts, 0); return v ? <motion.i key={s} style={{ background: ST_COLOR[s] }} initial={false} animate={{ width: (v / max) * 100 + "%" }} transition={spring} title={`${s}: ${v} points`} /> : null; })}
            </div>
            <b>{tot}<small> pts</small></b>
          </div>
        );
      })}
    </div>
  );
}

function markdown(k, rows) {
  return [`# ${k.title}`, "", ...rows.flatMap((r, i) => [
    `## ${i + 1}. ${r.pri}, ${r.pts || "?"} points (${r.status})`, "", story(r), "",
    ...(r.ac.length ? ["Acceptance criteria:", "", ...r.ac.flatMap((a, j) => [`${j + 1}. Given ${a.given}, when ${a.when}, then ${a.then}.`]), ""] : ["No acceptance criteria yet.", ""]),
    ...(r.dep ? [`Depends on: ${r.dep}`, ""] : []),
    ...r.checks.map(([, n, t, ok]) => `- [${ok ? "x" : " "}] ${n}: ${t}`), ""])].join("\n");
}
function csv(rows) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["priority", "points", "as", "want", "so_that", "acceptance_criteria", "depends_on", "invest_passed", "status"],
    ...rows.map((r) => [r.pri, r.pts, q(r.as), q(r.want), q(r.so), q(r.ac.map((a) => `Given ${a.given}; when ${a.when}; then ${a.then}`).join(" | ")), q(r.dep), r.passed, r.status])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows = k.items.map(analyze).sort((a, b) => order(a) - order(b))) {
  const pts = rows.reduce((a, r) => a + r.pts, 0), ready = rows.filter((r) => r.ready), rpts = ready.reduce((a, r) => a + r.pts, 0);
  const body = stats([["Stories", String(rows.length)], ["Points", String(pts)], ["Ready for a sprint", `${rpts} pts`, rpts === pts ? "good" : "warn"], ["Need splitting", String(rows.filter((r) => r.pts > 8).length), "warn"]]) +
    `<h2>Points by priority</h2>` + bars(PRI.filter((p) => rows.some((r) => r.pri === p)).map((p) => { const m = rows.filter((r) => r.pri === p); return { label: p, sub: `${m.length} stor${m.length === 1 ? "y" : "ies"}`, value: m.reduce((a, r) => a + r.pts, 0), parts: STATUS.map((s) => ({ v: m.filter((r) => r.status === s).reduce((a, r) => a + r.pts, 0), c: ST_COLOR[s] })) }; }), { max: Math.max(1, ...PRI.map((p) => rows.filter((r) => r.pri === p).reduce((a, r) => a + r.pts, 0))), label: "Story points", unit: " pts" }) +
    legend(Object.entries(ST_COLOR).map(([z, c]) => [c, z])) +
    `<h2>INVEST checks</h2>` + table(["#", "Story", "I", "N", "V", "E", "S", "T"], rows.map((r, i) => [String(i + 1), esc(story(r)), ...r.checks.map(([, , , ok]) => ok ? `<span style="color:${C.good}">Yes</span>` : `<span style="color:${C.warn}">No</span>`)])) +
    `<p><small>Independent, Negotiable, Valuable, Estimable, Small and Testable. A story is ready when it passes all six.</small></p>` +
    `<h2>Stories and acceptance criteria</h2>` + rows.map((r, i) => `<div class="callout"><p><b>${i + 1}. ${esc(story(r))}</b></p><p><small>${esc(r.pri)} · ${r.pts || "?"} points · ${esc(r.status)}</small></p>${r.ac.length ? `<ol>${r.ac.map((a) => `<li>Given ${esc(a.given)}, when ${esc(a.when)}, then ${esc(a.then)}.</li>`).join("")}</ol>` : `<p style="color:${C.warn}">No acceptance criteria yet.</p>`}</div>`).join("");
  return reportHTML({ title: k.title, kicker: "User stories", body,
    summary: `${ready.length} of ${rows.length} stories are ready for a sprint, worth ${rpts} of ${pts} points.${rows.some((r) => r.pts > 8) ? " Stories over 8 points should be split first." : ""}${rows.some((r) => !r.ac.length) ? ` ${rows.filter((r) => !r.ac.length).length} ${rows.filter((r) => !r.ac.length).length > 1 ? "still need" : "still needs"} acceptance criteria.` : ""}` });
}

function App() {
  const [k, setK] = useSlice(STKEY, SAMPLE, validST);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => k.items.map(analyze).sort((a, b) => order(a) - order(b)), [k]);
  const cur = rows.find((r) => r.id === open) || rows.find((r) => !r.ready) || rows[0];
  const pts = rows.reduce((a, r) => a + r.pts, 0), rpts = rows.filter((r) => r.ready).reduce((a, r) => a + r.pts, 0);
  const up = (id, patch) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const upAc = (id, aid, patch) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ac: (it.ac || []).map((a) => (a.id === aid ? { ...a, ...patch } : a)) } : it)) }));
  const addAc = (id) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ac: [...(it.ac || []), { id: uid(), given: "", when: "", then: "" }] } : it)) }));
  const rmAc = (id, aid) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ac: (it.ac || []).filter((a) => a.id !== aid) } : it)) }));
  const addOne = () => { const id = uid(); setK((s) => ({ ...s, items: [...s.items, { id, as: "", want: "", so: "", pts: "", pri: "Should", dep: "", ac: [{ id: uid(), given: "", when: "", then: "" }] }] })); setOpen(id); };
  const pull = () => {
    const prd = readSlice("prd"), docs = prd && typeof prd.docs === "object" ? prd.docs : PRDSAMPLE().docs;
    const all = Object.entries(docs).flatMap(([did, d]) => (Array.isArray(d?.stories) ? d.stories : []).filter((s) => s && (s.want || s.as)).map((s) => ({ ...s, key: `${did}:${s.id}` })));
    if (!all.length) { flash("Add a story in the PRD generator first"); return; }
    const have = new Set(k.items.map((x) => x.prdId).filter(Boolean));
    const add = all.filter((s) => !have.has(s.key)).map((s) => {
      const L = String(s.ac || "").split(/\n+/).map((x) => x.trim());
      const g = L.find((x) => /^given\b/i.test(x)), w = L.find((x) => /^when\b/i.test(x)), t = L.find((x) => /^then\b/i.test(x));
      return { id: uid(), prdId: s.key, as: s.as || "", want: s.want || "", so: s.so || "", pri: PRI.includes(s.pri) ? s.pri : "Should", pts: "", dep: "",
        ac: g || w || t ? [{ id: uid(), given: (g || "").replace(/^given\s*/i, ""), when: (w || "").replace(/^when\s*/i, ""), then: (t || "").replace(/^then\s*/i, "") }] : [] };
    });
    setK((s) => ({ ...s, items: [...s.items, ...add] }));
    flash(add.length ? `Added ${add.length} stor${add.length > 1 ? "ies" : "y"} from the PRD. Give ${add.length > 1 ? "them" : "it"} a size.` : "No new stories in the PRD");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull from the PRD</button>
          <button type="button" className="btn" onClick={addOne}>Add story</button>
          <ExportMenu flash={flash} name="user-stories" report={() => report(k, rows)} markdown={() => markdown(k, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your stories with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">What's <span className="tip-wrap">ready<Tip term="story points">A relative size for each story: 1, 2, 3, 5, 8 or 13. Bigger numbers mean more work or more unknowns. Stories over 8 points are usually split before a sprint.</Tip></span></span></h2>
          <div className="us-big">
            <span><small>Ready for a sprint</small><b>{rpts}<i> of {pts} pts</i></b></span>
            <span><small>Stories ready</small><b>{rows.filter((r) => r.ready).length}<i> of {rows.length}</i></b></span>
          </div>
          <PointsChart rows={rows} />
          <ul className="ps-key">{Object.entries(ST_COLOR).map(([z, c]) => <li key={z}><i style={{ background: c }} />{z}</li>)}</ul>
          {rows.some((r) => !r.ready) ? <>
            <span className="label us-fixh">Fix before the sprint</span>
            <ol className="us-fix">{rows.filter((r) => !r.ready).map((r) => { const n = rows.indexOf(r) + 1; const bad = r.checks.filter((c) => !c[3]); return (
              <li key={r.id}><button type="button" onClick={() => setOpen(r.id)}><span className="tk-idx">{n}</span><span>{r.want ? String(r.want).replace(/^to\s+/i, "").replace(/^./, (c) => c.toUpperCase()) : "New story"}<small>{bad.map((c) => FIX[c[0]]).join(", and ").replace(/^./, (c) => c.toUpperCase())}.</small></span></button></li>); })}</ol>
          </> : <p className="us-allok">Every story passes all six checks.</p>}
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">The <span className="tip-wrap">story<Tip term="INVEST">Six checks for a good story: Independent, Negotiable, Valuable, Estimable, Small and Testable. The panel opens on the first story that still needs work.</Tip></span></span></h2>
          {cur && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                <div className="pa-top"><div><b>{cur.pri} · {cur.pts || "?"} points</b><small>{cur.passed} of 6 checks</small></div><span className="kano-cat" style={{ "--c": ST_COLOR[cur.status] }}>{cur.status}</span></div>
                <p className="ps-st us-story">{story(cur)}</p>
                <span className="label">Acceptance criteria</span>
                {cur.ac.length ? <ol className="us-ac">{cur.ac.map((a) => <li key={a.id} className={acDone(a) ? "" : "warn"}><b>Given</b> {a.given || "…"} <b>when</b> {a.when || "…"} <b>then</b> {a.then || "…"}</li>)}</ol> : <p className="pa-empty us-none">None yet. Add at least one before the sprint.</p>}
                <ul className="us-invest">{cur.checks.map(([l, n, t, ok]) => <li key={l} className={ok ? "ok" : ""} aria-label={`${n}: ${t}, ${ok ? "passes" : "not yet"}`}><i aria-hidden="true">{l}</i><span><b>{n}</b> {t}</span></li>)}</ul>
                <div className="ps-acts">
                  <button type="button" className="btn primary" onClick={() => copy(`${story(cur)}\n\nAcceptance criteria:\n${cur.ac.map((a, i) => `${i + 1}. ${acText(a).replace(/\n/g, " ")}`).join("\n")}`, flash, "Copied the story")}>Copy the story</button>
                  <button type="button" className="btn" onClick={() => setOpen(cur.id)}>Edit it below</button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Your <span className="tip-wrap">stories<Tip term="order">Sorted by priority, then by how ready each story is.</Tip></span></span></h2>
      <p className="tk-help">Open a story to edit it and its acceptance criteria.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, n) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head ps us" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}</span>
                <span className="kano-name">{r.want ? String(r.want).replace(/^to\s+/i, "").replace(/^./, (c) => c.toUpperCase()) : "New story"}<small>{r.pri} · {r.as || "Who is it for?"} · {r.ac.length} criteri{r.ac.length === 1 ? "on" : "a"}</small></span>
                <span className="us-dots" aria-label={`${r.passed} of 6 INVEST checks`}>{r.checks.map(([l, , , ok]) => <i key={l} className={ok ? "ok" : ""}>{l}</i>)}</span>
                <span className="kano-bw"><small>Points</small><b>{r.pts || "?"}</b></span>
                <span className="kano-cat" style={{ "--c": ST_COLOR[r.status] }}>{r.status}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field label="As a…" hint="Who it's for, like a dispatcher"><Text label="As a" value={r.as} onChange={(v) => up(r.id, { as: v })} /></Field>
                  <Field label="I want…" hint="What they want, like to pick a window"><Text label="I want" value={r.want} onChange={(v) => up(r.id, { want: v })} /></Field>
                  <Field wide label="So that…" hint="Why it matters to them"><Text label="So that" value={r.so} onChange={(v) => up(r.id, { so: v })} /></Field>
                  <Field label="Priority"><Sel label="Priority" value={r.pri} onChange={(v) => up(r.id, { pri: v })} opts={PRI} /></Field>
                  <Field label="Story points" hint={r.pts > 8 ? "Split it into smaller stories" : "Relative size, not hours"}>
                    <span className="us-pts" role="radiogroup" aria-label="Story points">{POINTS.map((p) => <button key={p} type="button" role="radio" aria-checked={r.pts === p} className={r.pts === p ? "on" : ""} onClick={() => up(r.id, { pts: p })}>{p}</button>)}</span>
                  </Field>
                  <Field wide label="Depends on" hint="Leave blank if it can ship on its own"><Text label="Depends on" value={r.dep} onChange={(v) => up(r.id, { dep: v })} /></Field>
                  <div className="us-acedit">
                    <span className="label">Acceptance criteria</span>
                    {r.ac.map((a, j) => (
                      <div key={a.id} className="us-acrow">
                        <span className="us-acn">{j + 1}</span>
                        <div className="us-acf"><span aria-hidden="true">Given</span><Text label={`Criterion ${j + 1}: given`} placeholder="Given…" value={a.given} onChange={(v) => upAc(r.id, a.id, { given: v })} /></div>
                        <div className="us-acf"><span aria-hidden="true">When</span><Text label={`Criterion ${j + 1}: when`} placeholder="When…" value={a.when} onChange={(v) => upAc(r.id, a.id, { when: v })} /></div>
                        <div className="us-acf"><span aria-hidden="true">Then</span><Text label={`Criterion ${j + 1}: then`} placeholder="Then…" value={a.then} onChange={(v) => upAc(r.id, a.id, { then: v })} /></div>
                        <button type="button" className="us-acx" aria-label={`Remove criterion ${j + 1}`} onClick={() => rmAc(r.id, a.id)}>×</button>
                      </div>
                    ))}
                    <button type="button" className="btn" onClick={() => addAc(r.id)}>Add a criterion</button>
                  </div>
                  <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this story</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the builder works</summary>
        <p>A user story says who wants something, what they want and why. Acceptance criteria say how you'll know it's done, written as Given, When, Then so anyone can test them.</p>
        <p>Each story is checked against INVEST: it should stand on its own, say what rather than how, carry a reason, have a size, fit in a sprint and be testable. Ready stories are the ones a team can pull into a sprint without more questions.</p>
      </details>
    </div>
  );
}

mount(App);
