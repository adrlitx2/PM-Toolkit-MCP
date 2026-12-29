// Offer fit check: one customer's needs, ranked, with your answer beside each one. The needs share 100 points,
// so every gap shows what closing it would add, and points only count as backed once an answer has evidence.
import React, { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, useToast, Text, Sel, Dots, Field, ExportMenu, mount, Tip, Count, Checks } from "./lib/ui.jsx";
import { Chev, useKeepFocus } from "./lib/rows.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { PKEY as PERKEY, validP as validPer, SAMPLE as PERSAMPLE, lines, rolePhrase } from "./lib/persona-model.js";
import { BMKEY, validBM, SAMPLE as BMSAMPLE } from "./lib/bmc-model.js";
import { VKEY, validV, SAMPLE, KINDS, EV, analyze, upgrade } from "./lib/vpc-model.js";
export { SAMPLE };

const KIND = Object.fromEntries(KINDS), EVN = Object.fromEntries(EV);
const evName = (v) => EVN[v] || "Evidence not set";
const STATE = { gap: "No answer", guess: "On a guess", backed: "Has evidence" };
const GROUPS = [["gap", "Gaps", "Nothing you offer answers these yet"], ["guess", "Answered on a guess", "You have an answer, and nothing shows it works yet"], ["backed", "Answered with evidence", "Something shows these answers work"]];
const pt = (v) => Math.round(v);
const pts = (v) => `${pt(v)} point${pt(v) === 1 ? "" : "s"}`;
const cap = (t) => t[0].toUpperCase() + t.slice(1);

function markdown(m, a) {
  return [`# ${m.title}`, "", m.promise ? `> ${m.promise}` : "", "", `Fit: ${pt(a.fit * 100)} of 100 points answered, ${pt(a.backed * 100)} with evidence behind them.`, "",
    ...(lines(m.goal).length ? [`What they're trying to get done: ${lines(m.goal).join("; ")}`, ""] : []), ...(lines(m.offer).length ? [`What you offer: ${lines(m.offer).join("; ")}`, ""] : []),
    ...GROUPS.flatMap(([k, t]) => { const l = a.rows.filter((x) => x.state === k); return l.length ? [`## ${t}`, "", ...l.map((x) => `- ${x.text} (${KIND[x.kind].toLowerCase()}, ${x.rated ? `matters ${x.v} of 5, ${pts(x.points)}` : "not rated yet"})${x.by.length ? ` → ${x.by.map((y) => `${y.text} (${evName(y.ev).toLowerCase()})`).join("; ")}` : ""}`), ""] : []; }),
    ...(a.loose.length ? ["## Answers no need asked for", "", ...a.loose.map((x) => `- ${x.text}`), ""] : []),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["need", "type", "how_much_it_matters", "points", "status", "answer", "evidence"], ...a.rows.map((x) => [q(x.text), KIND[x.kind], x.v ?? "", x.points.toFixed(1), STATE[x.state], q(x.by.map((y) => y.text).join("; ")), q(x.by.map((y) => evName(y.ev)).join("; "))]),
    ...a.loose.map((x) => ["", "", "", 0, "Answers no need", q(x.text), evName(x.ev)])].map((r) => r.join(",")).join("\n");
}
const RC = { gap: C.o, guess: C.b, backed: C.a };
export function report(raw, a = analyze(raw)) {
  const m = upgrade(raw);
  const live = a.rows.filter((x) => x.points > 0), order = ["backed", "guess", "gap"];
  let x0 = 0;
  const W = 720, bar = `<svg viewBox="0 0 ${W} 74" width="100%" role="img" aria-label="${pt(a.backed * 100)} points with evidence, ${pt((a.fit - a.backed) * 100)} on a guess, ${pt((1 - a.fit) * 100)} with no answer">` +
    order.flatMap((s) => live.filter((r) => r.state === s)).map((r) => { const w = (r.points / 100) * W, o = `<rect x="${x0 + 1}" y="6" width="${Math.max(1, w - 2)}" height="30" rx="4" fill="${RC[r.state]}"/>${w > 26 ? `<text x="${x0 + w / 2}" y="26" text-anchor="middle" class="dot">${pt(r.points)}</text>` : ""}`; x0 += w; return o; }).join("") +
    `<text x="0" y="60" class="s">0</text><text x="${W}" y="60" class="s" text-anchor="end">100 points</text></svg>`;
  const rows = (k) => a.rows.filter((r) => r.state === k);
  const list = (k) => table(["Need", "Type", "Matters", "Points", k === "gap" ? "Your answer" : "Your answer, and what backs it"], rows(k).map((r) => [`<b>${esc(r.text)}</b>`, KIND[r.kind], r.rated ? `${r.v} of 5` : "Not rated", `<b style="color:${RC[k]}">${pt(r.points)}</b>`, r.by.length ? r.by.map((y) => `${esc(y.text)} <span style="color:${C.mute}">(${esc(evName(y.ev).toLowerCase())})</span>`).join("<br>") : `<span style="color:${C.warn}">None yet</span>`]));
  const body = stats([["Fit", `${pt(a.fit * 100)}%`, a.fit >= 0.7 ? "good" : "warn"], ["Backed by evidence", `${pt(a.backed * 100)}%`, a.backed >= 0.5 ? "good" : "warn"], ["Gaps", String(a.gaps.length), a.gaps.length ? "warn" : "good"], ["Checks", `${a.checks.filter((c) => c[1]).length} of ${a.checks.length}`]]) +
    `<h2>Where the 100 points stand</h2>${bar}` + legend([[C.a, "Answered with evidence"], [C.b, "Answered on a guess"], [C.o, "No answer"]]) +
    `<p><small>${a.split.problem && a.split.wish ? `Problems share ${a.split.problem} of the 100 points and wishes share ${a.split.wish}, split` : "The needs share 100 points, split"} by how much each one matters.</small></p>` +
    GROUPS.filter(([k]) => rows(k).length).map(([k, t, s]) => `<h2>${t}</h2><p><small>${s}.</small></p>${list(k)}`).join("") +
    (a.loose.length ? `<h2>Answers no need asked for</h2><ul>${a.loose.map((x) => `<li>${esc(x.text)}</li>`).join("")}</ul>` : "") +
    `<h2>Checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  const g = a.gaps.find((x) => x.points > 0);
  return reportHTML({ title: m.title, kicker: "Offer fit check", body,
    summary: `${m.promise ? `“${m.promise}”. ` : ""}The offer answers ${pt(a.fit * 100)} of 100 points, and ${pt(a.backed * 100)} have evidence behind them.${g ? ` The biggest gap is “${g.text}”, worth ${pts(g.points)}.` : ""}` });
}


function App() {
  const [raw, setM] = useSlice(VKEY, SAMPLE, validV);
  const m = useMemo(() => upgrade(raw), [raw]);
  useEffect(() => { if (raw !== m) setM(m); }, [raw, m]);
  const personas = useOther(PERKEY, PERSAMPLE, validPer);
  const a = useMemo(() => analyze(m), [m]);
  const [open, setOpen] = useState(null);
  const [hot, setHot] = useState(null);
  const [flash, toast] = useToast(), keep = useKeepFocus();
  const put = (k, fn) => setM((s) => { s = upgrade(s); return { ...s, [k]: fn(s[k]) }; });
  const upNeed = (id, patch) => put("needs", (l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const upAns = (id, patch) => put("answers", (l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const tie = (ans, need) => upAns(ans.id, { links: (ans.links || []).includes(need) ? ans.links.filter((y) => y !== need) : [...(ans.links || []), need] });
  const persona = personas.items.find((p) => p.id === m.personaId);
  const pull = (pid) => {
    const p = personas.items.find((x) => x.id === pid); if (!p) return setM({ ...m, personaId: "" });
    if (a.needs.length && !confirm(`Replace the problems with ${p.name}'s? Your wishes and answers stay, but answers tied to the old problems lose those ties.`)) return setM({ ...m, personaId: pid });
    const probs = lines(p.pains).map((t) => ({ id: uid(), kind: "problem", text: cap(t), v: "" })), gone = new Set(m.needs.filter((x) => x.kind === "problem").map((x) => x.id));
    setM({ ...m, personaId: pid, title: `${p.name}: ${p.role}`, goal: lines(p.goals).map(cap).join("\n"), needs: [...probs, ...m.needs.filter((x) => x.kind !== "problem")], answers: m.answers.map((x) => ({ ...x, links: (x.links || []).filter((l) => !gone.has(l)) })) });
    flash(`Pulled ${probs.length} problem${probs.length === 1 ? "" : "s"} from ${p.name}. Rate them next.`);
  };
  const send = () => {
    const text = String(m.promise || "").trim();
    if (!text) return flash("Write the promise first");
    const evs = a.answers.map((x) => +x.ev).filter(Boolean);
    const ev = evs.length ? Math.round(evs.reduce((s, v) => s + v, 0) / evs.length) : "";
    let made = false;
    updateOther(BMKEY, BMSAMPLE, (b) => {
      const segs = b.blocks.segments || (b.blocks.segments = []);
      let seg = persona && segs.find((g) => g.personaId === persona.id);
      if (persona && !seg) { seg = { id: uid(), text: persona.role || persona.name, ev: persona.ev === "" ? "" : +persona.ev >= 4 ? 3 : +persona.ev >= 3 ? 2 : 1, imp: "", personaId: persona.id }; segs.push(seg); made = true; }
      const vp = b.blocks.vp || (b.blocks.vp = []);
      const old = vp.find((x) => x.fromVpc) || vp.find((x) => x.text.trim().toLowerCase() === text.toLowerCase());
      const entry = { text, ev, seg: seg ? [...new Set([...(old?.seg || []), seg.id])] : old?.seg || [], fromVpc: true };
      if (old) Object.assign(old, entry); else vp.push({ id: uid(), imp: "", ...entry });
      return b;
    }, validBM);
    flash(`Sent to Business bets${made ? ", with a new customer" : ""}`);
  };
  const addNeed = (kind) => { const id = uid(); put("needs", (l) => [...l, { id, kind, text: "", v: "" }]); setOpen(id); };
  const addAns = (links = []) => put("answers", (l) => [...l, { id: uid(), text: "", ev: "", links }]);
  const drop = (id) => setM({ ...m, needs: m.needs.filter((x) => x.id !== id), answers: m.answers.map((x) => ({ ...x, links: (x.links || []).filter((l) => l !== id) })) });
  // A need still being typed has no text yet, so it isn't scored; it waits at the top, open.
  const drafts = m.needs.filter((x) => !String(x.text || "").trim()).map((x) => ({ ...x, by: m.answers.filter((y) => (y.links || []).includes(x.id)), points: 0, state: "gap", rated: false }));
  const pass = a.checks.filter((c) => c[1]).length, top = a.gaps.find((x) => x.points > 0);
  const n = Object.fromEntries(a.rows.map((x, i) => [x.id, i + 1]));
  const seg = ["backed", "guess", "gap"].flatMap((s) => a.rows.filter((r) => r.state === s && r.points > 0));

  const row = (x) => (
    <motion.li key={x.id} layout="position" transition={spring} className={"rr-item st-" + x.state + (open === x.id ? " open" : "") + (hot === x.id ? " hot" : "")} onMouseEnter={() => setHot(x.id)} onMouseLeave={() => setHot(null)}>
      <button type="button" className="rr-head" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)}>
        <span className="rr-n">{n[x.id] || "–"}</span>
        <span className="rr-main">
          <b>{x.text || "New need"}</b>
          <small>{KIND[x.kind]} · {x.rated ? `matters ${x.v} of 5` : "not rated yet"}</small>
          <span className="of-ans">{x.by.length ? x.by.map((y) => <span key={y.id}><i aria-hidden="true">→</i>{y.text || "Untitled answer"}</span>) : <span className="none"><i aria-hidden="true">→</i>No answer yet</span>}</span>
        </span>
        <span className="rr-val"><b>{x.state === "gap" && x.points > 0 ? "+" : ""}{x.rated ? pt(x.points) : "–"}</b><small>points</small></span>
        <Chev />
      </button>
      <AnimatePresence initial={false}>{open === x.id && (
        <motion.div className="rr-edit" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring}><div className="bm-row">
          <Field wide label="What they need"><Text label="What they need" value={x.text} onChange={(v) => upNeed(x.id, { text: v })} /></Field>
          <div className="tk-field"><span>Type</span><div className="sc-seg of-kind" role="group" aria-label="Type">{KINDS.map(([k, t]) => <button key={k} type="button" aria-pressed={x.kind === k} onClick={() => upNeed(x.id, { kind: k })}>{t}</button>)}</div></div>
          <div className="tk-field"><span>How much it matters</span><Dots label="How much it matters" value={+x.v || 0} onChange={(v) => upNeed(x.id, { v })} /></div>
          <div className="dp-pick"><span className="label">Which of your answers covers it</span><div>
            {a.answers.map((y) => { const on = (y.links || []).includes(x.id); return <label key={y.id} className={on ? "on" : ""}><input type="checkbox" checked={on} onChange={() => tie(y, x.id)} />{y.text}</label>; })}
            <button type="button" className="btn ghost" onClick={() => { addAns([x.id]); flash("Added a blank answer under Your answers. Write it there."); }}>New answer</button></div></div>
          <button type="button" className="tk-remove" onClick={() => drop(x.id)}>Remove</button>
        </div></motion.div>)}</AnimatePresence>
    </motion.li>);

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} />
        <div className="tk-actions">
          <ExportMenu flash={flash} name="offer-fit" report={() => report(m, a)} markdown={() => markdown(m, a)} csv={() => csv(a)}
            onReset={() => { if (confirm("Replace your fit check with the sample?")) setM(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="panel rr-board">
        <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where your 100 points <span className="tip-wrap">stand<Tip term="the 100 points">Problems share 60 points and wishes share 40, split by how much each need matters. A need's points count toward fit once an answer covers it, and count as backed once that answer has some evidence.</Tip></span></span></h2>
        <div className="of-top">
          <div className="us-big">
            <span><small>Fit</small><b><Count value={a.fit * 100} /><i>%</i></b></span>
            <span><small>Backed by evidence</small><b><Count value={a.backed * 100} /><i>%</i></b></span>
          </div>
          <p className="of-say">{top ? <>Biggest gap: <b>{top.text}</b>. Answer it and fit goes up {pts(top.points)}.</> : a.rows.length ? "Every rated need has an answer. Back the guesses next." : "Add what this customer needs to see where you stand."}</p>
        </div>
        <div className="of-bar" role="img" aria-label={`${pt(a.backed * 100)} points answered with evidence, ${pt((a.fit - a.backed) * 100)} answered on a guess, ${pt(a.gaps.reduce((s, x) => s + x.points, 0))} with no answer`}>
          {seg.map((x) => <motion.i key={x.id} layout transition={spring} className={"st-" + x.state + (hot === x.id ? " hot" : "")} style={{ flexGrow: x.points }}>{x.points >= 6 ? n[x.id] : ""}</motion.i>)}
        </div>
        <ul className="ps-key of-key"><li><i className="st-backed" />Answered with evidence</li><li><i className="st-guess" />Answered on a guess</li><li><i className="st-gap" />No answer</li></ul>
      </div>

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">What they need, and your <span className="tip-wrap">answer<Tip term="the order">Gaps come first, then answers that rest on a guess, then the ones with evidence. Inside each group, the need worth the most points leads.</Tip></span></span></h2>
          <p className="tk-help">Tap a need to change it or pick the answer that covers it. It moves as its points move.</p>
          <LayoutGroup>
            <ol className="rr-list of-list" {...keep}>
              {[...drafts.map(row), ...GROUPS.flatMap(([k, t, s]) => { const l = a.rows.filter((x) => x.state === k); return l.length ? [<motion.li key={k} layout="position" transition={spring} className={"rr-group st-" + k}><h3>{t} <span>{l.length}</span></h3><p>{s}.</p></motion.li>, ...l.map(row)] : []; })]}
            </ol>
          </LayoutGroup>
          <div className="rr-add"><button type="button" className="btn" onClick={() => addNeed("problem")}>Add a problem</button><button type="button" className="btn" onClick={() => addNeed("wish")}>Add a wish</button></div>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Who it's for, and the <span className="tip-wrap">promise<Tip term="the promise">One line that says why this customer should pick you. Sending it to Business bets lists it as a reason to buy, with the average evidence of your answers.</Tip></span></span></h2>
          <div className="of-fields">
            <Field label="Customer"><Sel label="Customer" value={m.personaId || ""} onChange={pull} opts={[["", "No persona"], ...personas.items.map((p) => [p.id, `${p.name || "Unnamed"}, ${p.role ? rolePhrase(p.role) : "no role"}`])]} /></Field>
            <Field label="What they're trying to get done"><Text area rows={3} label="What they're trying to get done" value={m.goal || ""} onChange={(v) => setM({ ...m, goal: v })} /></Field>
            <Field label="What you offer"><Text area rows={2} label="What you offer" value={m.offer || ""} onChange={(v) => setM({ ...m, offer: v })} /></Field>
            <Field label="Your promise, in one line"><Text area rows={2} label="Your promise" value={m.promise || ""} onChange={(v) => setM({ ...m, promise: v })} /></Field>
          </div>
          <div className="pa-top"><div><b>{pass} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts"><button type="button" className="btn primary" onClick={send}>Send to Business bets</button><a className="btn" href="/toolkit/bmc">Open Business bets</a></div>
        </div>
      </div>

      <div className="panel sc-chart">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Your <span className="tip-wrap">answers<Tip term="evidence">A guess is what you believe. Some evidence means interviews, a small test or early numbers. Proven means it holds up in real sales or behavior.</Tip></span></span></h2>
        <p className="tk-help">Each answer shows the points it carries. One that carries none is something no customer need asked for.</p>
        <ol className="bm-list of-answers">
          <AnimatePresence initial={false} mode="popLayout">
            {m.answers.map((x) => { const c = a.carried[x.id] || 0, k = (x.links || []).filter((id) => a.needs.some((y) => y.id === id)).length; return (
              <motion.li key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring}>
                <div className="of-arow">
                  <Field label="Answer"><Text label="Answer" value={x.text} onChange={(v) => upAns(x.id, { text: v })} /></Field>
                  <Field label="Evidence it works"><Sel label="Evidence" numeric value={x.ev ?? ""} onChange={(v) => upAns(x.id, { ev: v })} opts={EV} /></Field>
                  <p className={"of-carry" + (k ? "" : " none")}><b>{k ? pts(c) : "No need asked for it"}</b><small>{k ? `Covers ${k} need${k > 1 ? "s" : ""}` : "Tie it to a need or cut it"}</small></p>
                  <button type="button" className="tk-remove" aria-label={`Remove ${x.text || "this answer"}`} onClick={() => put("answers", (l) => l.filter((y) => y.id !== x.id))}>Remove</button>
                </div>
              </motion.li>); })}
          </AnimatePresence>
        </ol>
        <button type="button" className="btn" onClick={() => addAns()}>Add an answer</button>
      </div>
    </div>
  );
}

mount(App);
