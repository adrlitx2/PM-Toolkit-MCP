// Retro: collect notes in columns, vote on what matters, check in on how the team feels,
// and leave with a few owned actions that carry into the next retro.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Text, Sel, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, bars, esc, C } from "./lib/report.js";
import { STKEY, validST, SAMPLE as STSAMPLE } from "./lib/story-model.js";
import { BKEY, validB, SAMPLE as BSAMPLE, live, forecast } from "./lib/backlog-model.js";
import { SPKEY, validSP, SAMPLE as SPSAMPLE, capacity, commit, burndown } from "./lib/sprint-model.js";
import { RKEY, validRT, SAMPLE, FORMATS, analyze, moodOf, today, inDays, sprintNums } from "./lib/retro-model.js";
import { TKEY, validT, SAMPLE as TSAMPLE, analyze as teamAnalyze } from "./lib/agentteam-model.js";

const aiOf = (s) => ({ on: false, well: [], misfires: [], overrun: "", est: "", actual: "", changes: [], ...(s.ai || {}) });
const aiLines = (s) => { const x = aiOf(s); if (!x.on) return [];
  return ["## AI and agents", "", ...(x.est !== "" || x.actual !== "" ? [`Hours saved this sprint: ${x.actual !== "" ? x.actual : "not counted"} against an estimate of ${x.est !== "" ? x.est : "not set"}`, ""] : []),
    "What agents handled well", ...x.well.map((t) => `- ${t}`), "", "Misfires and escalations", ...x.misfires.map((t) => `- ${t}`), "", ...(x.overrun ? [`Token or cost overruns: ${x.overrun}`, ""] : []), "Workflow changes", ...x.changes.map((t) => `- ${t}`), ""]; };
const aiHtml = (s) => { const x = aiOf(s); if (!x.on) return "";
  const li = (arr) => `<ul>${arr.map((t) => `<li>${esc(t)}</li>`).join("") || "<li><small>None noted</small></li>"}</ul>`;
  return `<h2>AI and agents</h2>` + (x.est !== "" || x.actual !== "" ? stats([["Hours saved this sprint", x.actual !== "" ? String(x.actual) : "Not counted"], ["Estimate", x.est !== "" ? String(x.est) : "Not set"], ["Against the estimate", x.actual !== "" && +x.est ? `${Math.round((+x.actual / +x.est) * 100)}%` : "-", x.actual !== "" && +x.est && +x.actual < 0.8 * +x.est ? "warn" : ""]]) : "") +
    `<h3>What agents handled well</h3>${li(x.well)}<h3>Misfires and escalations</h3>${li(x.misfires)}` + (x.overrun ? `<p><b>Token or cost overruns:</b> ${esc(x.overrun)}</p>` : "") + `<h3>Workflow changes</h3>${li(x.changes)}`; };
function AiLines({ items, onChange, label, add }) {
  return <div className="up-lines">
    {items.map((x, i) => <div key={i} className="up-line"><Text label={label} value={x} onChange={(v) => onChange(items.map((y, j) => (j === i ? v : y)))} />
      <button type="button" className="tk-remove" aria-label={`Remove: ${x || label}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove</button></div>)}
    <button type="button" className="btn ghost dl-btn" onClick={() => onChange([...items, ""])}>{add}</button>
  </div>;
}
export { SAMPLE };

const when = (d) => (d ? new Date(d + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "No date");
const FACES = ["Rough", "Meh", "Okay", "Good", "Great"];

// Points committed and finished, read from sprint planning when the retro is set to use it.

function markdown(s, a, nums) {
  return [`# ${s.title}`, "", `${when(s.date)} · ${a.f.name}`, nums.committed ? `Sprint: ${fmt(nums.done)} of ${fmt(nums.committed)} points done${nums.goal ? `. Goal: ${nums.goal}` : ""}` : "", `Team check-in: ${a.mood.n ? fmt(a.mood.avg, 1) + " of 5" : "none yet"}${s.prevMood ? ` (last time ${fmt(s.prevMood, 1)})` : ""}`, "",
    ...a.cols.flatMap((c) => [`## ${c.name}`, ...c.notes.map((n) => `- ${n.text}${n.votes ? ` (${n.votes} vote${n.votes > 1 ? "s" : ""})` : ""}`), ""]),
    "## Actions", ...a.fresh.map((x) => `- [${x.done ? "x" : " "}] ${x.text} · ${x.owner || "No owner"} · ${x.due ? "due " + when(x.due) : "no date"}`), "",
    "## From last retro", ...a.prev.map((x) => `- [${x.done ? "x" : " "}] ${x.text}`), "",
    ...aiLines(s),
    "## Checks", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}
function csv(s, a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["kind", "column", "text", "votes", "owner", "due", "done"],
    ...a.cols.flatMap((c) => c.notes.map((n) => ["note", q(c.name), q(n.text), n.votes || 0, "", "", ""])),
    ...s.actions.map((x) => [x.prev ? "action from last retro" : "action", "", q(x.text), "", q(x.owner), x.due || "", x.done ? "yes" : "no"])].map((r) => r.join(",")).join("\n");
}
export function report(s, nums = { committed: +s.committed || 0, done: +s.done || 0, goal: "", team: 0 }, a = analyze(s, nums.team)) {
  const body = stats([["Points done", nums.committed ? `${fmt(nums.done)} of ${fmt(nums.committed)}` : "Not set"], ["Team check-in", a.mood.n ? `${fmt(a.mood.avg, 1)} of 5` : "None", s.prevMood && a.mood.n && a.mood.avg < s.prevMood - 0.2 ? "warn" : ""],
      ["Last retro's actions", a.prev.length ? `${a.prevDone} of ${a.prev.length} done` : "None", a.follow != null && a.follow < 2 / 3 ? "warn" : ""], ["New actions", String(a.fresh.length)]]) +
    (nums.goal ? `<p><b>Sprint goal:</b> ${esc(nums.goal)}</p>` : "") +
    (a.top ? `<h2>What got the most votes</h2>` + bars(a.fixNotes.slice(0, 5).map((n) => ({ label: n.text, value: n.votes || 0, color: n.id === a.top?.id ? C.o : C.b })), { label: "Votes on the notes to fix" }) +
    legend([[C.o, "Top problem"], [C.b, "Other notes to fix"]]) : a.fixNotes.length ? `<h2>Notes to fix</h2><p>No votes yet, so there is no top problem. Vote on the notes to pick one.</p>` : "") +
    a.cols.map((c) => `<h2>${esc(c.name)}</h2><ul>${c.notes.map((n) => `<li>${esc(n.text)}${n.votes ? ` <small>· ${n.votes} vote${n.votes > 1 ? "s" : ""}</small>` : ""}</li>`).join("") || "<li><small>No notes</small></li>"}</ul>`).join("") +
    `<h2>Actions</h2>` + table(["Action", "Owner", "Due", "Done"], a.fresh.map((x) => [esc(x.text), esc(x.owner || "No owner"), esc(x.due ? when(x.due) : ""), x.done ? "Yes" : "Not yet"])) +
    (a.prev.length ? `<h2>From last retro</h2>` + table(["Action", "Done"], a.prev.map((x) => [esc(x.text), x.done ? `<span style="color:${C.good}">Yes</span>` : `<span style="color:${C.o}">Not yet</span>`])) : "") +
    aiHtml(s) +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  return reportHTML({ title: s.title, kicker: "Retro", body,
    summary: `${a.top ? `The top problem was “${a.top.text}”. ` : ""}${a.fresh.length} new action${a.fresh.length === 1 ? "" : "s"}${a.prev.length ? `, and ${a.prevDone} of ${a.prev.length} from last time done` : ""}.` });
}

function Note({ n, onVote, onEdit, onDel }) {
  return (
    <motion.li layout transition={spring} className="rt-note" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <textarea className="tk-text rt-text" aria-label="Note" rows={Math.max(1, Math.ceil((n.text || "").length / 30))} value={n.text} onChange={(e) => onEdit(e.target.value)} />
      <span className="rt-votes">
        <button type="button" aria-label={`Remove a vote from ${n.text}`} onClick={() => onVote(-1)} disabled={!n.votes}>−</button>
        <b aria-label={`${n.votes || 0} ${(n.votes || 0) === 1 ? "vote" : "votes"}`}>{n.votes || 0}</b>
        <button type="button" aria-label={`Vote for ${n.text}`} onClick={() => onVote(1)}>+</button>
      </span>
      <button type="button" className="sw-x dl-x" aria-label={"Remove " + n.text} onClick={onDel}>×</button>
    </motion.li>
  );
}

function App() {
  const [s, setS] = useSlice(RKEY, SAMPLE, validRT);
  const sp = useOther(SPKEY, SPSAMPLE, validSP), bl = useOther(BKEY, BSAMPLE, validB), st = useOther(STKEY, STSAMPLE, validST);
  const fromSprint = useMemo(() => sprintNums(sp, bl, st), [sp, bl, st]);
  const team = useOther(TKEY, TSAMPLE, validT);
  const ai = aiOf(s), upAi = (patch) => setS((v) => ({ ...v, ai: { ...aiOf(v), ...patch } }));
  const teamCost = useMemo(() => teamAnalyze(team).cost, [team]);
  const sprintEst = Math.round((teamCost.hours / Math.max(1, teamCost.cfg.days)) * Math.max(1, +sp.len || 10));
  const sendChanges = () => {
    const ch = ai.changes.map((x) => String(x).trim()).filter(Boolean);
    if (!ch.length) return flash("Add a workflow change first");
    let n = 0;
    updateOther(TKEY, TSAMPLE, (t) => { const have = new Set((t.retroNotes || []).map((x) => x.text)); const add = ch.filter((x) => !have.has(x)).map((text) => ({ id: uid(), at: today(), from: "retro", text })); n = add.length; return { ...t, retroNotes: [...(t.retroNotes || []), ...add] }; }, validT);
    flash(n ? `Sent ${n} change${n > 1 ? "s" : ""} to the agent team builder. They'll go in its next version` : "Those are already in the agent team builder");
  };
  const nums = s.useSprint ? fromSprint : { committed: +s.committed || 0, done: +s.done || 0, goal: "", team: fromSprint.team };
  const a = useMemo(() => analyze(s, nums.team), [s, nums.team]);
  const [draft, setDraft] = useState({});
  const [flash, toast] = useToast();
  const upN = (id, patch) => setS((v) => ({ ...v, notes: v.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  const upA = (id, patch) => setS((v) => ({ ...v, actions: v.actions.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const addNote = (col) => { const t = String(draft[col] || "").trim(); if (!t) return; setS((v) => ({ ...v, notes: [...v.notes, { id: uid(), col, text: t, votes: 0 }] })); setDraft({ ...draft, [col]: "" }); };
  // An action that needs building goes to the backlog as an improvement, once, linked back to the action.
  const toBacklog = (x) => {
    const id = x.blId || uid();
    updateOther(BKEY, BSAMPLE, (b) => { if (!b.items.some((i) => i.id === id)) b.items.push({ id, type: "Improvement", title: x.text, pts: "", pri: "Should", value: "", ready: false, from: "Retro" }); return b; }, validB);
    upA(x.id, { blId: id }); flash("Added to the backlog as an improvement");
  };
  const addAction = (note) => setS((v) => ({ ...v, actions: [...v.actions, { id: uid(), prev: false, text: note ? note.text : "New action", owner: "", due: inDays(7), done: false, noteId: note?.id || "" }] }));
  const next = () => {
    if (!confirm("Start the next retro? Notes are cleared, this check-in becomes last time's, and today's actions move to “From last retro”.")) return;
    setS((v) => ({ ...v, date: today(), notes: [], prevMood: moodOf(v.mood).n ? +moodOf(v.mood).avg.toFixed(1) : v.prevMood, mood: [0, 0, 0, 0, 0],
      actions: v.actions.filter((x) => !x.prev || !x.done).map((x) => ({ ...x, prev: true })),
      ai: { ...aiOf(v), well: [], misfires: [], overrun: "", est: "", actual: "", changes: [] } }));
    flash("Ready for the next retro");
  };
  const pass = a.checks.filter((c) => c[1]).length;
  const delta = s.prevMood && a.mood.n ? a.mood.avg - s.prevMood : null;
  const linkedNotes = new Set(s.actions.map((x) => x.noteId).filter(Boolean));

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={next}>Start the next retro</button>
          <ExportMenu flash={flash} name="retro" report={() => report(s, nums, a)} markdown={() => markdown(s, a, nums)} csv={() => csv(s, a)}
            onReset={() => { if (confirm("Replace your retro with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="panel sc-chart">
        <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Notes and <span className="tip-wrap">votes<Tip term="dot voting">Everyone gets a few votes to put on the notes that matter most to them. The most-voted problems get talked about first, so the time goes where the team thinks it should.</Tip></span></span></h2>
        <div className="rt-top">
          <Field label="Format"><Sel label="Format" value={s.format} onChange={(x) => setS({ ...s, format: x })} opts={Object.entries(FORMATS).map(([k, f]) => [k, f.name])} /></Field>
          <Field label="Date"><input type="date" className="tk-num" aria-label="Date" value={s.date || ""} onChange={(e) => setS({ ...s, date: e.target.value })} /></Field>
          <p className="tk-help">{a.votes} vote{a.votes === 1 ? "" : "s"} cast. Notes sort by votes. Columns marked with a dot are the ones to fix.</p>
        </div>
        <div className="rt-board" style={{ "--n": a.cols.length }}>
          {a.cols.map((c) => (
            <section key={c.name} className={"rt-col" + (c.fix ? " fix" : "")}>
              <h3>{c.name}<small>{c.notes.length}</small></h3>
              <LayoutGroup>
                <ul>
                  <AnimatePresence initial={false}>
                    {c.notes.map((n) => <Note key={n.id} n={n} onVote={(d) => upN(n.id, { votes: Math.max(0, (n.votes || 0) + d) })} onEdit={(t) => upN(n.id, { text: t })} onDel={() => setS((v) => ({ ...v, notes: v.notes.filter((y) => y.id !== n.id) }))} />)}
                  </AnimatePresence>
                </ul>
              </LayoutGroup>
              <form className="rt-add" onSubmit={(e) => { e.preventDefault(); addNote(c.i); }}>
                <input className="tk-text" aria-label={`Add a note to ${c.name}`} placeholder="Add a note" value={draft[c.i] || ""} onChange={(e) => setDraft({ ...draft, [c.i]: e.target.value })} />
                <button type="submit" className="btn ghost dl-btn">Add</button>
              </form>
            </section>
          ))}
        </div>
      </div>

      <div className="sc-top">
        <div className="panel sc-chart ex-edit">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">Actions<Tip term="retro action">A small change the team agrees to try next sprint, with one owner and a date. Fewer actions that happen beat a long list that doesn't.</Tip></span></span></h2>
          {a.fixNotes.length > 0 && <>
            <p className="label lc-sub">Most-voted problems</p>
            <ul className="rt-fix">{a.fixNotes.slice(0, 4).map((n) => (
              <li key={n.id} className={n.id === a.top?.id ? "top" : ""}>
                <span><b>{n.text}</b><small>{n.votes || 0} vote{n.votes === 1 ? "" : "s"}{linkedNotes.has(n.id) ? " · has an action" : ""}</small></span>
                {!linkedNotes.has(n.id) && <button type="button" className="btn ghost dl-btn" onClick={() => { addAction(n); flash("Action added"); }}>Make it an action</button>}
              </li>))}</ul>
          </>}
          <p className="label lc-sub">This retro's actions</p>
          <ol className="rt-actions">
            <AnimatePresence initial={false}>
              {a.fresh.map((x) => (
                <motion.li key={x.id} layout transition={spring} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={x.done ? "done" : ""}>
                  <button type="button" className="lc-tick" data-s={x.done ? "done" : "todo"} aria-label={`${x.text}: ${x.done ? "done" : "not done"}`} onClick={() => upA(x.id, { done: !x.done })}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">{x.done && <path d="m6 12.5 4 4 8-9" />}</svg></button>
                  <div className="rt-act">
                    <Text label="Action" value={x.text} onChange={(t) => upA(x.id, { text: t })} />
                    <div className="rt-act-meta">
                      <Text label="Owner" placeholder="Owner" value={x.owner} onChange={(t) => upA(x.id, { owner: t })} />
                      <input type="date" className="tk-num" aria-label="Due" value={x.due || ""} onChange={(e) => upA(x.id, { due: e.target.value })} />
                      {!x.done && <button type="button" className={"btn ghost dl-btn rt-bl" + (x.blId ? " on" : "")} disabled={!!x.blId} onClick={() => toBacklog(x)}>{x.blId ? "In the backlog" : "Add to backlog"}</button>}
                      <button type="button" className="sw-x dl-x" aria-label={"Remove " + x.text} onClick={() => setS((v) => ({ ...v, actions: v.actions.filter((y) => y.id !== x.id) }))}>×</button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => addAction()}>Add an action</button></div>
          {a.prev.length > 0 && <>
            <p className="label lc-sub rt-prev-h">From last retro</p>
            <ol className="rt-actions prev">{a.prev.map((x) => (
              <li key={x.id} className={x.done ? "done" : "open"}>
                <button type="button" className="lc-tick" data-s={x.done ? "done" : "todo"} aria-label={`${x.text}: ${x.done ? "done" : "not done"}`} onClick={() => upA(x.id, { done: !x.done })}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">{x.done && <path d="m6 12.5 4 4 8-9" />}</svg></button>
                <span className="rt-prev"><b>{x.text}</b><small>{x.owner || "No owner"} · {x.done ? "Done" : "Not done yet"}</small></span>
              </li>))}</ol>
          </>}
        </div>

        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">How it <span className="tip-wrap">went<Tip term="team check-in">Each person rates the sprint from 1 to 5, without names. A drop from last time is worth a conversation even when the numbers look fine.</Tip></span></span></h2>
          <div className="rt-mood">
            <div className="rt-mood-top"><Count className="kpi-big" value={a.mood.avg} d={1} /><span>of 5 from {a.mood.n} {a.mood.n === 1 ? "person" : "people"}{delta != null && <small className={delta < -0.2 ? "lc-late" : ""}>{delta >= 0 ? "Up" : "Down"} {fmt(Math.abs(delta), 1)} from last time</small>}</span></div>
            <ul className="rt-faces">{FACES.map((f, i) => (
              <li key={f}><span>{f}</span>
                <i><motion.b initial={false} animate={{ width: `${a.mood.n ? ((s.mood[i] || 0) / Math.max(...s.mood, 1)) * 100 : 0}%` }} transition={spring} /></i>
                <span className="rt-count"><button type="button" aria-label={`One less ${f}`} disabled={!s.mood[i]} onClick={() => setS({ ...s, mood: s.mood.map((m, k) => (k === i ? Math.max(0, m - 1) : m)) })}>−</button><b>{s.mood[i] || 0}</b><button type="button" aria-label={`One more ${f}`} onClick={() => setS({ ...s, mood: s.mood.map((m, k) => (k === i ? m + 1 : m)) })}>+</button></span>
              </li>))}</ul>
          </div>
          <div className="rt-sprint">
            <div className="rt-sprint-top"><span className="label">The sprint</span>
              <Sel label="Sprint numbers" value={s.useSprint ? "1" : ""} onChange={(x) => setS({ ...s, useSprint: !!x })} opts={[["1", "From sprint planning"], ["", "Enter them here"]]} /></div>
            {s.useSprint
              ? <p className="tk-help"><b>{fmt(nums.done)} of {fmt(nums.committed)} points done</b>{nums.goal ? `. Goal: ${nums.goal}` : ""}</p>
              : <div className="rt-sprint-in"><Field label="Committed"><Num label="Points committed" min={0} value={s.committed} onChange={(x) => setS({ ...s, committed: x })} /></Field><Field label="Done"><Num label="Points done" min={0} value={s.done} onChange={(x) => setS({ ...s, done: x })} /></Field></div>}
            {nums.committed > 0 && <i className="lc-share-bar"><motion.b initial={false} animate={{ width: `${Math.min(100, (nums.done / nums.committed) * 100)}%` }} transition={spring} /></i>}
          </div>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
        </div>
      </div>


      <div className="panel sc-chart ex-edit rt-ai">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">AI and <span className="tip-wrap">agents<Tip term="AI retro">If the team works with AI agents, look back on them too: what they did well, where they went wrong, what they cost and the time they actually saved against the estimate.</Tip></span></span></h2>
        <label className="tk-check vl-check"><input type="checkbox" checked={ai.on} onChange={(e) => upAi({ on: e.target.checked })} /> This team works with AI agents</label>
        {ai.on && <div className="rt-ai-body">
          <div className="rt-ai-nums">
            <Field label="Hours saved this sprint, estimated" hint={`The agent team builder estimates about ${sprintEst} over ${+sp.len || 10} working days`}><Num label="Hours saved, estimated" value={ai.est} min={0} max={100000} onChange={(v) => upAi({ est: v })} /></Field>
            <Field label="Hours saved this sprint, actually" hint="From the team's own count"><Num label="Hours saved, actually" value={ai.actual} min={0} max={100000} onChange={(v) => upAi({ actual: v })} /></Field>
            <button type="button" className="btn ghost dl-btn" onClick={() => { upAi({ est: sprintEst }); flash("Pulled the estimate from the agent team builder"); }}>Use the builder's estimate</button>
            {ai.actual !== "" && +ai.est > 0 && <p className="rt-ai-vs"><b>{Math.round((+ai.actual / +ai.est) * 100)}%</b> of the estimate. {+ai.actual < 0.8 * +ai.est ? "Lower the minutes by hand or raise the review minutes in the builder." : "The estimate holds up."}</p>}
          </div>
          <div className="tk-field wide"><span>What agents handled well</span><AiLines items={ai.well} onChange={(v) => upAi({ well: v })} label="Handled well" add="Add one" /></div>
          <div className="tk-field wide"><span>Misfires and escalations</span><AiLines items={ai.misfires} onChange={(v) => upAi({ misfires: v })} label="Misfire" add="Add one" /></div>
          <Field wide label="Token or cost overruns"><Text label="Token or cost overruns" value={ai.overrun} onChange={(v) => upAi({ overrun: v })} /></Field>
          <div className="tk-field wide"><span>Workflow changes to make</span><AiLines items={ai.changes} onChange={(v) => upAi({ changes: v })} label="Workflow change" add="Add a change" /></div>
          <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={sendChanges}>Send changes to the agent team builder</button>
            <small className="tk-help">They show up there as notes for the next saved version. <a href="/toolkit/agentteam">Open the agent team builder&nbsp;→</a></small></div>
        </div>}
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>The check-in average is each rating times how many people gave it, divided by the number of people. Last time's average is saved when you start the next retro.</p>
        <p>Starting the next retro clears the notes, keeps any action that isn't done, and moves this retro's actions under “From last retro”, so the next one starts by checking them. Sprint numbers come from sprint planning: committed points, and committed minus what's left on the burndown.</p>
      </details>
    </div>
  );
}

mount(App);
