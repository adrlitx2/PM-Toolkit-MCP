// Stakeholder interviews: plan who to talk to in three roles, build a question guide for each one question at a
// time, log what each person said question by question, and read when each role has stopped adding new points and
// where the roles pull apart. Every person is marked real or simulated, and simulated people never count as
// research here or in the tools after it.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { spring, useToast, copy, Text, Sel, Num, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { Modal } from "./lib/modal.jsx";
import { IKEY, validIV, SAMPLE, analyze, ROLES, roleOf, MIN, MAX, MIN_PER_Q, FRAMES, GUIDE, stepsFor, stepOf, fill, guideOf, momCheck, lines, isSim, toPersona, toProblems, simPrompt } from "./lib/interview-model.js";
import { PKEY, validP, SAMPLE as PASAMPLE } from "./lib/persona-model.js";
import { PSKEY, validPS, SAMPLE as PSAMPLE } from "./lib/problem-model.js";
export { SAMPLE, analyze };

const SRC = { real: ["Real", "#0c7a6d"], simulated: ["Simulated", "#b8460b"] };
const KIND = [["want", "Want"], ["pain", "Pain"]];
const srcOf = (p) => (isSim(p) ? SRC.simulated : SRC.real);
const who = (p) => `${p.name || "Unnamed"}${isSim(p) ? " (simulated)" : ""}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const names = (l) => l.join(", ").replace(/, ([^,]*)$/, " and $1");
const frameOf = (q) => FRAMES[stepOf(q.step)?.frame || "own"];
const answered = (p, guide) => guide.filter((q) => String(p.answers?.[q.id] || "").trim()).length;
const credit = (f) => (f.by ? `${f.name} · ${f.by}` : f.name);
const ptText = (a, p) => p.points.map((id) => a.points.find((x) => x.id === id)?.text).filter(Boolean);
const byRole = (c, side) => names(ROLES.filter((r) => c[side].by[r.id]).map((r) => `${c[side].by[r.id]} ${(c[side].by[r.id] === 1 ? r.one : r.name).toLowerCase()}`));
const CREDIT = "The questions blend the critical incident technique (John C. Flanagan, 1954), the forces of progress (Bob Moesta and Chris Spiek), SPIN (Neil Rackham) and The Mom Test (Rob Fitzpatrick), written in this tool's own words.";

function summary(a) {
  if (!a.n) return "Plan who to talk to and add the first person to get started.";
  const c = a.collide[0];
  return `${plural(a.n, "person")} across three roles: ${a.real} real and ${a.sim} simulated. ` +
    (c ? `The roles pull apart on “${c.a.text}” against “${c.b.text}”. ` : "") +
    (a.real ? `${a.roles.filter((r) => r.done).length} of 3 roles have been heard.` : "Nobody real has been interviewed yet, so this plans the interviews and proves nothing.");
}

function markdown(s, a) {
  const L = [`# ${s.title}`, "", s.topic ? `**What you're asking about:** the last time they ${s.topic}` : "", s.idea ? `**The idea (not pitched in the interviews):** ${s.idea}` : "", "",
    a.sim ? `> ${a.sim} of ${a.n} people are simulated. Their answers were written for them, so they plan real interviews and aren't research.` : "", ""];
  for (const r of a.roles) {
    L.push(`## ${r.name}: ${r.line.toLowerCase()}`, "", `Planned ${r.target}, varied by ${r.vary || "not set"}. ${r.n} so far: ${r.real} real, ${r.sim} simulated. ${r.status}.`, "",
      `**Questions** (${plural(r.guide.length, "question")}, about ${r.minutes} minutes)`, ...r.guide.flatMap((q, i) => { const c = coachOf(q); return [`${i + 1}. ${q.text}${q.follow ? ` *Follow-up: ${q.follow}*` : ""} (${frameOf(q).name})`, `   - Finding out: ${c.goal}`, `   - How to ask: ${c.how}`, `   - Listen for: ${c.listen}`, `   - If it's thin: ${c.weak}`]; }), "");
    for (const p of r.list) {
      L.push(`### ${p.n}. ${p.name || "Unnamed"}${isSim(p) ? " (SIMULATED, not a real person)" : " (real interview)"}`, "", p.about ? `*${p.about}*${p.date ? ` · ${p.date}` : ""}` : "", "");
      for (const q of r.guide) if (String(p.answers?.[q.id] || "").trim()) L.push(`**${q.text}**`, "", p.answers[q.id], "");
      L.push(...lines(p.notes), "", ...(!isSim(p) && p.quote ? [`> ${p.quote}`, ""] : []), `Points: ${ptText(a, p).join("; ") || "none yet"}. New for the role: ${p.fresh.length}.`, "");
    }
  }
  if (a.collide.length) L.push("## Where the roles pull apart", "", ...a.collide.map((c) => `- ${c.a.text} (${byRole(c, "a")}) against ${c.b.text} (${byRole(c, "b")})`), "");
  if (a.shared.length) L.push("## Raised in every role", "", ...a.shared.map((x) => `- ${x.text}`), "");
  L.push("## Checks", "", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}. ${t}.`), "", CREDIT);
  return L.filter((x, i, arr) => !(x === "" && arr[i - 1] === "")).join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["role", "order", "name", "source", "about", "date", "points", "new_for_role", "answers", "notes"],
    ...a.roles.flatMap((r) => r.list.map((p) => [r.id, p.n, q(p.name), isSim(p) ? "simulated" : "real", q(p.about), q(p.date), q(ptText(a, p).join("; ")), p.fresh.length,
      q(r.guide.filter((g) => String(p.answers?.[g.id] || "").trim()).map((g) => `${g.text} ${p.answers[g.id]}`).join(" | ")), q(lines(p.notes).join(" "))]))].map((x) => x.join(",")).join("\n");
}
export function report(s, a = analyze(s)) {
  const body = stats([["People", String(a.n)], ["Real interviews", `${a.real} of ${a.n}`, a.real ? "good" : "warn"], ["Points heard", String(a.points.length)], ["Where roles pull apart", String(a.collide.length), a.collide.length ? "warn" : "good"]]) +
    (a.sim ? `<div class="callout"><p><b>${a.sim} of ${a.n} people are simulated.</b> Their answers were written for them, so they help plan the real interviews. They aren't research, and they don't count as evidence in Personas or Problem statements.</p></div>` : "") +
    (s.topic ? `<p><b>What you're asking about:</b> the last time they ${esc(s.topic)}</p>` : "") + (s.idea ? `<p><b>The idea, not pitched in the interviews:</b> ${esc(s.idea)}</p>` : "") +
    `<h2>Who you're talking to</h2>` + table(["Role", "Planned", "So far", "Real", "Simulated", "Where it stands"], a.roles.map((r) => [`${esc(r.name)}<br><small>${esc(r.line)}</small>`, String(r.target), String(r.n), String(r.real), String(r.sim), esc(r.status)])) +
    a.roles.map((r) => r.list.length ? `<h2>${esc(r.name)}: new points from each person</h2>` + bars(r.list.map((p) => ({ label: `${p.n}. ${who(p)}`, sub: p.about, value: p.fresh.length, color: isSim(p) ? C.o : C.a })), { max: Math.max(3, ...r.list.map((p) => p.fresh.length)), label: `New points from each ${r.one.toLowerCase()}` }) : "").join("") +
    legend([[C.a, "Real interview"], [C.o, "Simulated"]]) +
    `<p><small>A role has been heard when the last real person added fewer than two new points, after at least ${MIN}. Simulated voices running out of points shows the questions are ready, not that the role has been heard.</small></p>` +
    (a.collide.length ? `<h2>Where the roles pull apart</h2><ul>${a.collide.map((c) => `<li><b>${esc(c.a.text)}</b> (${esc(byRole(c, "a"))}) against <b>${esc(c.b.text)}</b> (${esc(byRole(c, "b"))})</li>`).join("")}</ul>` : "") +
    (a.shared.length ? `<h2>Raised in every role</h2><ul>${a.shared.map((x) => `<li>${esc(x.text)}</li>`).join("")}</ul>` : "") +
    (a.points.length ? `<h2>Every point, by role</h2>` + table(["Point", "Kind", ...ROLES.map((r) => r.name), "Real"], a.points.map((x) => [esc(x.text), x.kind === "pain" ? "Pain" : "Want", ...ROLES.map((r) => String(x.by[r.id])), String(x.real)])) : "") +
    a.roles.map((r) => `<h2>Questions for ${esc(r.name.toLowerCase())}</h2><p><small>${plural(r.guide.length, "question")}, about ${r.minutes} minutes</small></p>` + (r.guide.length ? `<ol>${r.guide.map((q) => { const m = momCheck(q.text); const c = coachOf(q); return `<li>${esc(q.text)}${q.follow ? `<br><small>Follow-up: ${esc(q.follow)}</small>` : ""}<br><small><b>Finding out:</b> ${esc(c.goal)} <b>Listen for:</b> ${esc(c.listen)} <b>If it's thin:</b> ${esc(c.weak)}</small><br><small>${esc(frameOf(q).name)}</small>${m.length ? ` <small style="color:${C.warn}">(${esc(m[0])})</small>` : ""}</li>`; }).join("")}</ol>` : `<p><small>No questions yet.</small></p>`)).join("") +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>` +
    `<p><small>${esc(CREDIT)}</small></p>`;
  return reportHTML({ title: s.title, kicker: "Stakeholder interviews", body, summary: summary(a) });
}

function NewPoints({ r }) {
  const max = Math.max(3, ...r.list.map((p) => p.fresh.length));
  if (!r.list.length) return <p className="tk-help">Nobody yet.</p>;
  return (
    <ol className="iv-bars" aria-label={`New points from each ${r.one.toLowerCase()}`}>
      {r.list.map((p) => (
        <li key={p.id}>
          <span className="iv-who">{p.n}. {p.name || "Unnamed"}<span className="kano-cat" style={{ "--c": srcOf(p)[1] }}>{srcOf(p)[0]}</span></span>
          <span className="iv-bar" aria-hidden="true"><motion.i initial={false} animate={{ width: (p.fresh.length / max) * 100 + "%" }} transition={spring} style={{ background: isSim(p) ? "var(--orange)" : "var(--accent)" }} /></span>
          <b className="iv-n">{p.fresh.length}<span className="sr-only"> new</span></b>
        </li>
      ))}
    </ol>
  );
}

// The coaching card for one question: what you're finding out and why, how to ask it, what a useful answer
// sounds like and what to do when the answer comes back thin.
const coachOf = (q) => ({ ...(GUIDE[q?.step] || GUIDE.own), why: stepOf(q?.step)?.why || "" });
function Coach({ q, during }) {
  const c = coachOf(q);
  const rows = [["You're finding out", c.goal], ...(c.why && !during ? [["Why it matters", c.why]] : []), ["How to ask it", c.how], ["Listen for", c.listen], ["If the answer is thin", c.weak]];
  return <dl className="iv-coach">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function Flags({ text }) {
  const m = momCheck(text);
  return (
    <div className="iv-flags" role="status" aria-live="polite">
      {String(text || "").trim() && (m.length ? <ul className="ps-checks">{m.map((n) => <li key={n}><i aria-hidden="true">!</i><span><b>Mom Test:</b> {n}</span></li>)}</ul>
        : <p className="iv-ok"><i aria-hidden="true">✓</i> Passes the Mom Test: it asks about their life and the past.</p>)}
    </div>
  );
}

const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true">{d.map((x) => <path key={x} d={x} />)}</svg>;
const IC = { edit: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"], up: ["m18 15-6-6-6 6"], down: ["m6 9 6 6 6-6"], del: ["M3 6h18", "M8 6V4h8v2", "m19 6-1 14H6L5 6"] };

function App() {
  const [s, setS] = useSlice(IKEY, SAMPLE, validIV);
  const [open, setOpen] = useState(null);
  const [folds, setFolds] = useState({});
  const [qRole, setQRole] = useState("buyer");
  const [build, setBuild] = useState(null); // { role, i, mode: "steps" | "edit" | "own", qid, drafts }
  const [log, setLog] = useState(null); // { pid, i }
  const [gone, setGone] = useState(null); // the last question removed, so it can be put back
  const [draft, setDraft] = useState({ text: "", kind: "want" });
  const [flash, toast] = useToast();
  const a = useMemo(() => analyze(s), [s]);
  const pts = s.points || [];
  const up = (id, patch) => setS((v) => ({ ...v, people: v.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const setPlan = (r, patch) => setS((v) => ({ ...v, plan: { ...(v.plan || {}), [r]: { ...(v.plan?.[r] || {}), ...patch } } }));
  const setGuide = (r, fn) => setS((v) => ({ ...v, guide: { ...(v.guide || {}), [r]: fn(guideOf(v, r)) } }));
  const add = (role, source) => { const id = uid(); setS((v) => ({ ...v, people: [...v.people, { id, role, source, name: "", about: "", date: "", notes: "", quote: "", answers: {}, points: [] }] })); setOpen(id); };
  const toggle = (p, id) => up(p.id, { points: p.points.includes(id) ? p.points.filter((x) => x !== id) : [...p.points, id] });
  const addPoint = (p) => {
    const text = draft.text.trim(); if (!text) return;
    const have = pts.find((x) => x.text.trim().toLowerCase() === text.toLowerCase()), id = have ? have.id : uid();
    setS((v) => ({ ...v, points: have ? v.points : [...v.points, { id, text, kind: draft.kind }], people: v.people.map((x) => (x.id === p.id && !x.points.includes(id) ? { ...x, points: [...x.points, id] } : x)) }));
    setDraft({ text: "", kind: draft.kind });
  };
  const upPoint = (id, patch) => setS((v) => ({ ...v, points: v.points.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const dropPoint = (id) => setS((v) => ({ ...v, points: v.points.filter((x) => x.id !== id).map((x) => (x.vs === id ? { ...x, vs: "" } : x)), people: v.people.map((p) => ({ ...p, points: p.points.filter((x) => x !== id) })) }));

  // The question builder: the role's steps in order, then one step for a question of your own, then a summary.
  const steps = build ? stepsFor(build.role) : [];
  const guideNow = build ? guideOf(s, build.role) : [];
  const endStep = !!build && build.mode === "steps" && build.i > steps.length;
  const ownStep = !!build && (build.mode === "own" || (build.mode === "steps" && build.i === steps.length));
  const st = !build ? null : build.mode === "steps" ? (build.i < steps.length ? steps[build.i] : null) : build.mode === "edit" ? stepOf(guideNow.find((q) => q.id === build.qid)?.step) : null;
  const fr = st ? FRAMES[st.frame] : FRAMES.own;
  const stepKey = !build ? "" : build.mode === "edit" ? "edit:" + build.qid : ownStep ? "own" : endStep ? "end" : st.id;
  const seed = () => {
    if (build.mode === "edit") { const q = guideNow.find((x) => x.id === build.qid); return { text: q?.text || "", follow: q?.follow || "" }; }
    if (ownStep || endStep) return { text: "", follow: "" };
    const have = guideNow.find((x) => x.step === st.id);
    return have ? { text: have.text, follow: have.follow } : { text: fill(st.q, s.topic), follow: fill(st.follow, s.topic) };
  };
  const cur = build ? build.drafts[stepKey] || seed() : null;
  const setCur = (patch) => setBuild((b) => ({ ...b, drafts: { ...b.drafts, [stepKey]: { ...cur, ...patch } } }));
  // Reopening the same role keeps what was typed and the step you were on, so closing the pop-up loses nothing.
  const startBuild = (role, mode = "steps", qid) => setBuild((b) => {
    const same = b && b.role === role && b.mode === mode && b.qid === qid;
    return { role, mode, qid, i: same && b.i <= stepsFor(role).length ? b.i : 0, drafts: b && b.role === role ? b.drafts : {} };
  });
  const saveStep = () => {
    const text = cur.text.trim(), follow = cur.follow.trim(), role = build.role; if (!text) return false;
    if (build.mode === "edit") setGuide(role, (g) => g.map((q) => (q.id === build.qid ? { ...q, text, follow } : q)));
    else if (ownStep) setGuide(role, (g) => [...g, { id: uid(), step: "own", text, follow }]);
    else {
      const order = steps.map((x) => x.id);
      setGuide(role, (g) => {
        const at = g.findIndex((q) => q.step === st.id);
        if (at >= 0) return g.map((q, i) => (i === at ? { ...q, text, follow } : q));
        const before = g.reduce((k, q, i) => (order.indexOf(q.step) > -1 && order.indexOf(q.step) < order.indexOf(st.id) ? i + 1 : k), 0);
        return [...g.slice(0, before), { id: uid(), step: st.id, text, follow }, ...g.slice(before)];
      });
    }
    setBuild((b) => { const d = { ...b.drafts }; delete d[stepKey]; return { ...b, drafts: d }; });
    return true;
  };
  const go = (d) => setBuild((b) => ({ ...b, i: b.i + d }));
  const closeBuild = () => setBuild((b) => (b ? { ...b, shut: true } : b));
  const move = (role, i, d) => setGuide(role, (g) => { const x = [...g], j = i + d; if (j < 0 || j >= x.length) return g; [x[i], x[j]] = [x[j], x[i]]; return x; });
  const remove = (role, i) => { setGone({ role, i, q: guideOf(s, role)[i] }); setGuide(role, (x) => x.filter((_, k) => k !== i)); };
  const putBack = () => { if (!gone) return; setGuide(gone.role, (g) => [...g.slice(0, gone.i), gone.q, ...g.slice(gone.i)]); setGone(null); };

  // Logging one interview, a question at a time, then anything else they said.
  const lp = log && s.people.find((p) => p.id === log.pid);
  const lguide = lp ? guideOf(s, lp.role) : [];
  const lq = lp && log.i < lguide.length ? lguide[log.i] : null;
  const setAnswer = (qid, v) => up(lp.id, { answers: { ...(lp.answers || {}), [qid]: v } });

  const sendPersonas = () => {
    let added = 0;
    updateOther(PKEY, PASAMPLE, (sv) => {
      const items = [...sv.items];
      for (const r of a.roles.filter((x) => x.n)) {
        const node = toPersona(a, r.id), key = `iv:${r.id}`, at = items.findIndex((x) => x.ivKey === key);
        if (at >= 0) items[at] = { ...items[at], ...node }; else { items.push({ id: uid(), ivKey: key, age: "", gender: "", occupation: "", location: "", devices: "", share: "", value: "", reach: "", ...node }); added++; }
      }
      return { ...sv, items };
    }, validP);
    flash(added ? `Added ${plural(added, "persona")}. Simulated people count as a guess there` : "Updated them in personas");
  };
  const sendProblems = () => {
    let added = 0;
    updateOther(PSKEY, PSAMPLE, (sv) => {
      const items = [...sv.items];
      for (const r of a.roles) for (const pr of toProblems(a, r.id)) {
        const { key, ...node } = pr, at = items.findIndex((x) => x.ivKey === key);
        if (at >= 0) items[at] = { ...items[at], ...node }; else { items.push({ id: uid(), ivKey: key, when: "", today: "", status: "New", metric: "", idea: "", size: "", sev: "", fit: "", ...node }); added++; }
      }
      return { ...sv, items };
    }, validPS);
    flash(added ? `Added ${plural(added, "problem statement")}. Simulated people count as a guess there` : "Updated them in problem statements");
  };
  const QR = a.roles.find((r) => r.id === qRole);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <ExportMenu flash={flash} name="interviews" report={() => report(s, a)} markdown={() => markdown(s, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your interviews with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}
      {a.sim > 0 && <p className="iv-note" role="note"><span className="kano-cat" style={{ "--c": SRC.simulated[1] }}>Simulated</span> {a.sim} of {a.n} people are simulated. Their answers were written for them, so they help you plan the real interviews. They aren't research, and they never count as evidence in the tools after this one.</p>}

      <div className="iv-top">
        <Field wide label="What you're asking about" hint="A few words that finish “the last time you had to…”, like “book and schedule moving jobs”"><Text label="What you're asking about" value={s.topic || ""} onChange={(v) => setS({ ...s, topic: v })} /></Field>
        <Field wide label="The idea behind it" hint="For you only. Don't pitch it in the interview, or people react to the idea instead of telling you what happened"><Text label="The idea behind it" value={s.idea || ""} onChange={(v) => setS({ ...s, idea: v })} /></Field>
      </div>

      <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Plan who to <span className="tip-wrap">talk to<Tip term="three roles">The person who pays, the person who sets it up and the person who uses it every day want different things from the same product. Four to six in each role, chosen to differ in what changes the answer.</Tip></span></span></h2>
      <div className="iv-roles">
        {a.roles.map((r) => (
          <details className="panel iv-role iv-fold" key={r.id} onToggle={(e) => { const o = e.currentTarget.open; setFolds((f) => ({ ...f, [r.id]: o })); }}>
            <summary>
              <span className="iv-fold-t"><b>{r.name}</b><small>{r.line}</small></span>
              <span className="iv-fold-n">{r.n} of {r.target}<small>{r.real} real</small></span>
              <span className="iv-status" style={{ "--c": r.done ? "var(--accent)" : "var(--orange)" }}>{r.status}</span>
            </summary>
            {folds[r.id] && <div className="iv-fold-in">
              <Field label="How many to talk to" hint={`${MIN} to ${MAX}. Add one more only if the last person added two or more new points`}><Num label={`How many ${r.name.toLowerCase()} to talk to`} value={s.plan?.[r.id]?.target ?? 5} min={MIN} max={MAX} onChange={(v) => setPlan(r.id, { target: v })} /></Field>
              <Field label="What to vary" hint="What changes their answer, like company size or kind of work"><Text label={`What to vary among ${r.name.toLowerCase()}`} value={s.plan?.[r.id]?.vary || ""} onChange={(v) => setPlan(r.id, { vary: v })} /></Field>
              <p className="iv-count"><b>{r.n}</b> so far · {r.real} real · {r.sim} simulated</p>
            </div>}
          </details>
        ))}
      </div>

      <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Build the <span className="tip-wrap">questions<Tip term="where the questions come from">Every guide opens with one real event (the critical incident technique), then what pushed and pulled them and what held them back (the forces of progress). Buyers go on to cost and approval (from SPIN), admins to setup and risk, end users to their day and workarounds. The Mom Test checks every question.</Tip></span></span></h2>
      <div className="iv-seg" role="group" aria-label="Whose questions to show">
        {a.roles.map((r) => <button key={r.id} type="button" className="chip" aria-pressed={qRole === r.id} onClick={() => setQRole(r.id)}>{r.name} · {r.guide.length}</button>)}
      </div>
      <div className="panel iv-guide">
        <div className="iv-guide-h">
          <h3>Questions for {QR.name.toLowerCase()}</h3>
          <p className="iv-len">{plural(QR.guide.length, "question")} · about {QR.minutes} minutes</p>
        </div>
        <div className="iv-acts">
          <button type="button" className={"btn" + (QR.guide.length ? "" : " primary")} onClick={() => startBuild(QR.id)}>{QR.guide.length ? "Go through the steps again" : "Build the questions step by step"}</button>
          <button type="button" className="btn" onClick={() => startBuild(QR.id, "own")}>Write your own question</button>
        </div>
        {gone && gone.role === QR.id && <p className="iv-undo" role="status">Removed “{gone.q.text}” <button type="button" className="btn" onClick={putBack}>Put it back</button></p>}
        {QR.guide.length ? (
          <ol className="iv-qs">
            {QR.guide.map((q, i) => { const m = momCheck(q.text), sp = stepOf(q.step); return (
              <li key={q.id} className={"iv-q" + (m.length ? " warn" : "")}>
                <span className="iv-qn" aria-hidden="true">{i + 1}</span>
                <div className="iv-qt">
                  <span className="iv-frame">{sp ? `${frameOf(q).name}: ${sp.label}` : frameOf(q).name}</span>
                  <p>{q.text}</p>
                  {q.follow && <small>Follow-up: {q.follow}</small>}
                  <details className="iv-coachbox"><summary>What it's for and how to ask it</summary><Coach q={q} /></details>
                  {m.length > 0 && <small className="iv-warn">{m[0]}</small>}
                </div>
                <div className="iv-qa">
                  <button type="button" className="iv-ic" aria-label={`Edit question ${i + 1}`} onClick={() => startBuild(QR.id, "edit", q.id)}><Icon d={IC.edit} /></button>
                  <button type="button" className="iv-ic" aria-label={`Move question ${i + 1} up`} disabled={!i} onClick={() => move(QR.id, i, -1)}><Icon d={IC.up} /></button>
                  <button type="button" className="iv-ic" aria-label={`Move question ${i + 1} down`} disabled={i === QR.guide.length - 1} onClick={() => move(QR.id, i, 1)}><Icon d={IC.down} /></button>
                  <button type="button" className="iv-ic" aria-label={`Remove question ${i + 1}`} onClick={() => remove(QR.id, i)}><Icon d={IC.del} /></button>
                </div>
              </li>); })}
          </ol>
        ) : <p className="tk-help">No questions yet. The steps take about five minutes and fill in starters from what you're asking about.</p>}
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Talk to <span className="tip-wrap">them<Tip term="real or simulated">After each real interview, log it question by question. To try the questions first, copy a prompt for your AI assistant: it plays the people you planned, and everything it writes stays marked as simulated.</Tip></span></span></h2>
      <div className="iv-acts">
        {ROLES.map((r) => <button key={r.id} type="button" className="btn" onClick={() => add(r.id, "real")}>Add a real {r.one.toLowerCase()}</button>)}
        <button type="button" className="btn" onClick={() => add("user", "simulated")}>Add a simulated person</button>
        <button type="button" className="btn primary" onClick={() => copy(simPrompt(s, a), flash, "Copied the prompt. Log each answer back here as a simulated person")}>Copy a prompt for your AI assistant</button>
      </div>
      <p className="tk-help">Your AI assistant can also run this tool through the connector on the <a href="/toolkit/mcp">MCP page</a>. Anything it writes is simulated.</p>
      {a.roles.map((r) => (
        <div key={r.id} className="iv-group">
          <h3 className="iv-gh">{r.name} <small>{r.n} of {r.target}</small></h3>
          {r.list.length ? (
            <ol className="kano-list">
              {r.list.map((p) => { const done = answered(p, r.guide); return (
                <li key={p.id} className={"kano-row" + (open === p.id ? " open" : "")}>
                  <button type="button" className="kano-head sc-head iv-head" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                    <span className="tk-idx">{p.n}</span>
                    <span className="kano-name">{p.name || "New person"}<small>{p.about || "Who are they?"} · {done ? `${done} of ${r.guide.length} answers` : String(p.notes || "").trim() ? "notes pasted" : "not logged yet"} · {plural(p.points.length, "point")}, {p.fresh.length} new</small></span>
                    <span className="kano-cat" style={{ "--c": srcOf(p)[1] }}>{srcOf(p)[0]}</span>
                  </button>
                  <AnimatePresence initial={false}>{open === p.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                      <div className="iv-wide iv-logrow">
                        <button type="button" className="btn primary" onClick={() => setLog((l) => ({ pid: p.id, i: l && l.pid === p.id && l.i <= r.guide.length ? l.i : 0 }))}>{done ? "Keep logging, question by question" : "Log the interview, question by question"}</button>
                        <span className="tk-help">{done} of {r.guide.length} questions answered</span>
                      </div>
                      <Field label="Name" hint={isSim(p) ? "A made-up first name" : "A first name or initials is enough"}><Text label="Name" value={p.name} onChange={(v) => up(p.id, { name: v })} /></Field>
                      <Field label="Real or simulated" hint={isSim(p) ? "Written for them. Never counts as research" : "You talked to this person"}><Sel label="Real or simulated" value={isSim(p) ? "simulated" : "real"} opts={[["real", "Real interview"], ["simulated", "Simulated"]]} onChange={(v) => up(p.id, { source: v, ...(v === "simulated" ? { quote: "" } : {}) })} /></Field>
                      <Field label="Role" hint={roleOf(p.role).line}><Sel label="Role" value={p.role} opts={ROLES.map((x) => [x.id, x.one])} onChange={(v) => up(p.id, { role: v })} /></Field>
                      <Field label="Date" hint="When you talked"><Text label="Date" value={p.date || ""} onChange={(v) => up(p.id, { date: v })} /></Field>
                      <Field wide label="Who they are" hint="What sets them apart, like company size or kind of work"><Text label="Who they are" value={p.about} onChange={(v) => up(p.id, { about: v })} /></Field>
                      {isSim(p) ? <p className="tk-help iv-wide">A simulated person can't be quoted, so there's no quote field.</p>
                        : <Field wide label="A line to quote" hint="Their exact words, for Personas"><Text label="A line to quote" value={p.quote || ""} onChange={(v) => up(p.id, { quote: v })} /></Field>}
                      <div className="iv-wide">
                        <span className="label" id={`pts-${p.id}`}>Points they raised</span>
                        <div className="iv-chips" role="group" aria-labelledby={`pts-${p.id}`}>
                          {pts.filter((x) => x.text.trim()).map((x) => <button key={x.id} type="button" className="chip" aria-pressed={p.points.includes(x.id)} onClick={() => toggle(p, x.id)}>{x.text}</button>)}
                        </div>
                      </div>
                      <details className="tk-how iv-wide iv-paste">
                        <summary>Notes that don't fit a question{String(p.notes || "").trim() ? " (has notes)" : ""}</summary>
                        <Text area rows={5} label="Notes that don't fit a question, or a pasted transcript" placeholder="Anything else they said, or a whole transcript" value={p.notes} onChange={(v) => up(p.id, { notes: v })} />
                      </details>
                      <button type="button" className="tk-remove" onClick={() => { setS((v) => ({ ...v, people: v.people.filter((x) => x.id !== p.id) })); setOpen(null); }}>Remove this person</button>
                    </motion.div>)}
                  </AnimatePresence>
                </li>); })}
            </ol>
          ) : <p className="tk-help">No {r.name.toLowerCase()} yet.</p>}
        </div>
      ))}
      <details className="tk-how iv-codes">
        <summary>Edit the points ({pts.length})</summary>
        <p className="tk-help">A point is one thing someone raised, in a few words. Mark two points that pull opposite ways, and the read below shows where the roles collide.</p>
        <ul className="iv-codelist">
          {pts.map((x) => (
            <li key={x.id}>
              <Text label="Point" value={x.text} onChange={(v) => upPoint(x.id, { text: v })} />
              <Sel label={`Want or pain: ${x.text}`} value={x.kind || "want"} opts={KIND} onChange={(v) => upPoint(x.id, { kind: v })} />
              <Sel label={`Pulls against: ${x.text}`} value={x.vs || ""} opts={[["", "Pulls against nothing"], ...pts.filter((y) => y.id !== x.id && y.text.trim()).map((y) => [y.id, `Pulls against: ${y.text}`])]} onChange={(v) => upPoint(x.id, { vs: v })} />
              <button type="button" className="tk-remove" onClick={() => dropPoint(x.id)}>Remove</button>
            </li>
          ))}
        </ul>
      </details>

      <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Read what you <span className="tip-wrap">heard<Tip term="when to stop">Talk to the planned number in each role. If the last person still added two or more new points, talk to one more, up to six. Only real people can show a role has been heard.</Tip></span></span></h2>
      <div className="iv-roles">
        {a.roles.map((r) => (
          <div className="panel iv-role" key={r.id}>
            <h3>{r.name}: new points from each person</h3>
            <NewPoints r={r} />
            <p className="iv-status" style={{ "--c": r.done ? "var(--accent)" : "var(--orange)" }}>{r.status}</p>
          </div>
        ))}
      </div>
      <div className="sc-top iv-read">
        <div className="panel sc-chart">
          <h3>Where the roles pull apart</h3>
          {a.collide.length ? <ul className="iv-collide">{a.collide.map((c) => (
            <li key={c.a.id + c.b.id}><b>{c.a.text}</b><small>{byRole(c, "a")}</small><span className="iv-vs">against</span><b>{c.b.text}</b><small>{byRole(c, "b")}</small></li>
          ))}</ul> : <p className="tk-help">Nothing yet. Mark two points that pull opposite ways under Edit the points.</p>}
          <h3>Raised in every role</h3>
          {a.shared.length ? <ul className="pa-list">{a.shared.map((x) => <li key={x.id}>{x.text}</li>)}</ul> : <p className="tk-help">No point has come up in all three roles yet.</p>}
        </div>
        <div className="panel sc-side">
          <h3>{a.passed} of {a.checks.length} checks pass</h3>
          <Checks list={a.checks} />
          <div className="iv-acts">
            <button type="button" className="btn" disabled={!a.n} onClick={sendPersonas}>Send to personas</button>
            <button type="button" className="btn" disabled={!a.n} onClick={sendProblems}>Send to problem statements</button>
          </div>
          <p className="tk-help">One persona per role, and each want two or more people raised as a problem statement. Simulated people count as a guess there, never as research, and only a real person's words become a quote. <a href="/toolkit/personas">Open personas&nbsp;→</a></p>
        </div>
      </div>

      <details className="tk-how">
        <summary>How the interviews tool works</summary>
        <p>Buyers, admins and end users want different things from the same product, so each role gets its own people and its own questions. Plan four to six in each, chosen to differ in what changes the answer.</p>
        <p>The question builder blends four methods, in this tool's own words. Every guide opens with one real event, step by step, from the critical incident technique (John C. Flanagan, 1954). Then it asks what pushed people away from today, what pulled them toward something new, and what worries and habits held them back, from the forces of progress (Bob Moesta and Chris Spiek). Buyers go on to who approves, what the problem cost and what it led to, from SPIN (Neil Rackham). Where SPIN would ask how a fix would help, the tool asks what the problem costs today. Admins go on to setup and risk, and end users to their day and workarounds. The Mom Test (Rob Fitzpatrick) checks every question: ask about their life and the past, don't pitch, and don't ask people to predict.</p>
        <p>After each interview, log what the person said question by question and mark the points they raised. The tool counts how many were new for the role. Talk to the planned number; if the last person still added two or more new points, add one more, up to six. Two points marked as pulling opposite ways show where the roles collide.</p>
        <p>Every person is marked real or simulated. Simulated answers help you try the questions before you book real time with people. They never count as research: not in the checks here, and not in Personas or Problem statements.</p>
      </details>

      <Modal open={!!build && !build.shut} onClose={closeBuild} step={stepKey}
        kicker={!build ? "" : build.mode !== "steps" ? roleOf(build.role).name : endStep ? `${roleOf(build.role).name} · done` : `${roleOf(build.role).name} · step ${build.i + 1} of ${steps.length + 1}`}
        title={!build ? "" : endStep ? "Your guide is ready" : ownStep ? "A question of your own" : build.mode === "edit" ? "Edit the question" : st.label}
        foot={!build ? null : endStep ? <button type="button" className="btn primary" onClick={() => setBuild((b) => ({ ...b, i: 0, shut: true }))}>Done</button>
          : build.mode === "steps" ? <>
            <button type="button" className="btn" disabled={!build.i} onClick={() => go(-1)}>Back</button>
            <button type="button" className="btn" onClick={() => go(1)}>{ownStep ? "Finish" : "Skip this one"}</button>
            <button type="button" className="btn primary" disabled={!cur.text.trim()} onClick={() => { if (saveStep()) go(1); }}>{ownStep ? "Add it and finish" : guideNow.some((q) => q.step === st.id) ? "Save and go on" : "Add and go on"}</button>
          </> : <>
            <button type="button" className="btn" onClick={closeBuild}>Cancel</button>
            <button type="button" className="btn primary" disabled={!cur.text.trim()} onClick={() => { if (saveStep()) closeBuild(); }}>{build.mode === "own" ? "Add the question" : "Save"}</button>
          </>}>
        {build && (endStep ? (
          <div className="iv-step">
            <p>{plural(guideNow.length, "question")} for {roleOf(build.role).name.toLowerCase()}, about {guideNow.length * MIN_PER_Q} minutes with follow-ups.{guideNow.length * MIN_PER_Q > 60 ? " That's more than an hour, so cut the ones you can live without." : " That fits one interview."}</p>
            <p className="tk-help">You can edit, move or remove any question in the list, or come back and go through the steps again.</p>
          </div>
        ) : (
          <div className="iv-step">
            <Coach q={{ step: st?.id || (build.mode === "edit" ? guideNow.find((x) => x.id === build.qid)?.step : "own") }} />
            {fr.by && <p className="iv-cite">From {credit(fr)}</p>}
            <Field wide label="The question" hint={st ? "Change it to fit. The starter uses what you're asking about" : "One question"}><Text area rows={3} label="The question" value={cur.text} onChange={(v) => setCur({ text: v })} /></Field>
            <Flags text={cur.text} />
            <Field wide label="One follow-up" hint="To ask if the answer is short"><Text label="One follow-up" value={cur.follow} onChange={(v) => setCur({ follow: v })} /></Field>
            {st && cur.text !== fill(st.q, s.topic) && <button type="button" className="btn iv-reset" onClick={() => setCur({ text: fill(st.q, s.topic), follow: fill(st.follow, s.topic) })}>Use the starter again</button>}
          </div>
        ))}
      </Modal>

      <Modal open={!!lp && !log?.shut} onClose={() => setLog((l) => (l ? { ...l, shut: true } : l))} step={log ? log.pid + log.i : ""}
        kicker={lp ? `${lp.name || "New person"} · ${lq ? `question ${log.i + 1} of ${lguide.length}` : "last step"}` : ""}
        title={lq ? lq.text : "Anything else they said"}
        foot={lp && <>
          <button type="button" className="btn" disabled={!log.i} onClick={() => setLog((l) => ({ ...l, i: l.i - 1 }))}>Back</button>
          {lq ? <button type="button" className="btn primary" onClick={() => setLog((l) => ({ ...l, i: l.i + 1 }))}>{log.i === lguide.length - 1 ? "Last step" : "Next question"}</button>
            : <button type="button" className="btn primary" onClick={() => setLog((l) => ({ ...l, i: 0, shut: true }))}>Done</button>}
        </>}>
        {lp && (
          <div className="iv-step">
            {isSim(lp) && <p className="iv-note slim"><span className="kano-cat" style={{ "--c": SRC.simulated[1] }}>Simulated</span> Written for them, not research.</p>}
            {lq && <details className="iv-coachbox" open><summary>How to ask it and what to listen for</summary><Coach q={lq} during /></details>}
            {lq?.follow && <p className="iv-cite">Follow-up if it's short: {lq.follow}</p>}
            {lq ? <Field wide label="What they said" hint="Their words where you can, and what they did, not what they think they'd do"><Text area rows={5} label="What they said" value={lp.answers?.[lq.id] || ""} onChange={(v) => setAnswer(lq.id, v)} /></Field>
              : <Field wide label="Other notes" hint="Anything that didn't fit a question, or paste a whole transcript"><Text area rows={5} label="Other notes" value={lp.notes || ""} onChange={(v) => up(lp.id, { notes: v })} /></Field>}
            <span className="label" id="log-pts">{lq ? "Points from this answer" : "Points they raised"}</span>
            <div className="iv-chips" role="group" aria-labelledby="log-pts">
              {pts.filter((x) => x.text.trim()).map((x) => <button key={x.id} type="button" className="chip" aria-pressed={lp.points.includes(x.id)} onClick={() => toggle(lp, x.id)}>{x.text}</button>)}
            </div>
            <div className="iv-new">
              <Text label="A new point" placeholder="A new point, in a few words" value={draft.text} onChange={(v) => setDraft({ ...draft, text: v })} />
              <Sel label="Want or pain" value={draft.kind} opts={KIND} onChange={(v) => setDraft({ ...draft, kind: v })} />
              <button type="button" className="btn" onClick={() => addPoint(lp)}>Add point</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

mount(App);
