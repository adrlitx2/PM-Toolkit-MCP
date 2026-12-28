// Jobs to be done: write each job as a job story, place it on the job map, rate how important it is
// and how well today's options serve it, then send the jobs on to opportunity scoring.
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, copy, Text, Sel, Field, Dots, ExportMenu, mount, Tip, useRankDeltas, Moved, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { JKEY, validJ, SAMPLE, STEPS, analyze, story, KINDS, kindName, fillSample } from "./lib/job-model.js";
import { PKEY, validP, SAMPLE as PASAMPLE, rolePhrase } from "./lib/persona-model.js";
import { desc } from "./lib/checks.js";
export { SAMPLE, analyze };

const IMP = ["", "Barely matters", "Nice to have", "Matters", "Matters a lot", "Critical"];
const SAT = ["", "Badly served today", "Poorly served", "Okay", "Well served", "Fully solved today"];
const FREQ = ["", "Once in a while", "A few times a year", "Monthly", "Weekly", "Every day"];
const ZONE_COLOR = { Underserved: "#0c7a6d", Served: "#2456c9", Overserved: "#b8460b", "Low priority": "#5b6168", "Needs data": "#8a8f96" };
const stepName = (id) => (STEPS.find((s) => s[0] === id) || STEPS[4])[1];
const cap = (s) => String(s || "").trim().replace(/^./, (c) => c.toUpperCase());
const whoName = (list, id) => { const p = list.find((x) => x.id === id); return p ? `${p.name || "Unnamed"}, ${p.role ? rolePhrase(p.role) : "no role"}` : ""; };

function JobMap({ rows, pick, onPick }) {
  return (
    <div className="jb-map" role="list" aria-label="Jobs on the job map">
      {STEPS.map(([id, name, line], si) => {
        const here = rows.filter((r) => (r.step || "execute") === id);
        return (
          <div key={id} className={"jb-step" + (here.length ? "" : " empty")} role="listitem">
            <span className="jb-n">{si + 1}</span>
            <b>{name}</b>
            <small>{line}</small>
            <div className="jb-dots">
              {here.map((r) => (
                <motion.button key={r.id} type="button" layout transition={spring} className={"jb-dot" + (r.id === pick ? " on" : "")} style={{ "--c": ZONE_COLOR[r.zone] }}
                  onClick={() => onPick(r.id)} aria-label={`Job ${rows.indexOf(r) + 1}: ${r.motivation || "new job"}, ${r.zone}`}>{rows.indexOf(r) + 1}</motion.button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function markdown(k, rows, people = PASAMPLE().items) {
  return [`# ${k.title}`, "", ...rows.flatMap((r, i) => [
    `## ${i + 1}. ${cap(r.motivation) || "New job"} (${fmt(r.score)}/100, ${r.zone})`, "", `> ${story(r)}`, "",
    `- Job map step: ${stepName(r.step)}`, `- Importance ${r.imp}/5, satisfaction today ${r.sat}/5, how often ${+r.freq || 1}/5`, `- Hired today: ${r.today || "not noted"}`, `- Kind of job: ${kindName(r.kind)}`, ...(whoName(people, r.persona) ? [`- Done by: ${whoName(people, r.persona)}`] : []),
    `- Why they'd switch: ${r.push || "not noted"}`, `- What holds them back: ${r.hold || "not noted"}`,
    ...r.checks.map(([t, ok]) => `- [${ok ? "x" : " "}] ${t}`), ""])].join("\n");
}
function csv(rows, people = PASAMPLE().items) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["step", "situation", "motivation", "outcome", "hired_today", "importance", "satisfaction", "frequency", "opportunity", "score", "zone", "kind", "persona", "why_switch", "holds_back"],
    ...rows.map((r) => [stepName(r.step), q(r.situation), q(r.motivation), q(r.outcome), q(r.today), r.imp, r.sat, r.freq, r.opp, fmt(r.score, 1), r.zone, kindName(r.kind), q(whoName(people, r.persona)), q(r.push), q(r.hold)])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows = k.items.map(analyze).sort(desc("score")), people = PASAMPLE().items) {
  const top = rows[0], under = rows.filter((r) => r.zone === "Underserved");
  const body = stats([["Jobs", String(rows.length)], ["Underserved", String(under.length), "good"], ["Overserved", String(rows.filter((r) => r.zone === "Overserved").length), "warn"], ["Job stories ready", `${rows.filter((r) => r.ready).length} of ${rows.length}`]]) +
    (top ? `<h2>The job to win first</h2><div class="callout"><p><b>${esc(story(top))}</b></p><p>${esc(stepName(top.step))} step. Importance ${top.imp} of 5, satisfaction today ${top.sat} of 5.${top.today ? ` Hired today: ${esc(top.today)}.` : ""}${whoName(people, top.persona) ? ` Done by ${esc(whoName(people, top.persona))}.` : ""}</p>${top.push || top.hold ? `<p>${top.push ? `Why they'd switch: ${esc(top.push)}. ` : ""}${top.hold ? `What holds them back: ${esc(top.hold)}.` : ""}</p>` : ""}</div>` : "") +
    `<h2>Where the gaps are on the job map</h2>` + table(["Step", "Jobs", "Underserved"], STEPS.map(([id, name]) => { const h = rows.filter((r) => (r.step || "execute") === id); return [esc(name), String(h.length), h.filter((r) => r.zone === "Underserved").length ? `<span style="color:${C.good}">${h.filter((r) => r.zone === "Underserved").length}</span>` : "0"]; })) +
    `<h2>Job opportunity</h2>` + bars(rows.map((r, i) => ({ label: `${i + 1}. ${cap(r.motivation) || "New job"}`, sub: `${stepName(r.step)} · ${r.zone}`, value: r.score, parts: [{ v: r.score, c: ZONE_COLOR[r.zone] }] })), { max: 100, label: "Opportunity out of 100" }) +
    legend(Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => [c, z])) +
    `<h2>Kinds of job</h2>` + table(["Kind", "Jobs", "Underserved"], KINDS.map(([id]) => { const h = rows.filter((r) => (r.kind || "functional") === id); return [esc(kindName(id)), String(h.length), String(h.filter((r) => r.zone === "Underserved").length)]; })) +
    `<p><small>Opportunity is importance plus the part of it today's options leave unmet (85%), with how often the job comes up (15%).</small></p>`;
  return reportHTML({ title: k.title, kicker: "Jobs to be done", body,
    summary: top ? `The biggest opening is "${cap(top.motivation)}" at the ${stepName(top.step)} step, ${fmt(top.score)} out of 100. ${under.length} of ${rows.length} jobs are underserved today.` : "Add a job to get started." });
}

function App() {
  const [k, setK] = useSlice(JKEY, SAMPLE, validJ);
  const people = useOther(PKEY, PASAMPLE, validP).items;
  useEffect(() => { const n = fillSample(k); if (n) setK(n); }, []);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => k.items.map(analyze).sort(desc("score")), [k]);
  const deltas = useRankDeltas(rows);
  const cur = rows.find((r) => r.id === open) || rows[0];
  const up = (id, patch) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addOne = () => { const id = uid(); setK((s) => ({ ...s, items: [...s.items, { id, step: "execute", situation: "", motivation: "", outcome: "", today: "", imp: "", sat: "", freq: "", kind: "functional", persona: "", push: "", hold: "" }] })); setOpen(id); };
  const send = () => {
    const go = rows.filter((r) => r.ready && r.zone !== "Low priority");
    if (!go.length) { flash("Finish a job story first"); return; }
    let add = 0, upd = 0;
    updateOther("opportunity", () => ({ title: "Customer needs from jobs to be done", items: [] }), (o) => {
      const items = [...o.items];
      go.forEach((r) => {
        const node = { name: cap(r.motivation), imp: r.imp * 20, sat: r.sat * 20 }, at = items.findIndex((it) => it.jbId === r.id);
        if (at >= 0) { items[at] = { ...items[at], ...node }; upd++; } else { items.push({ id: uid(), jbId: r.id, ...node }); add++; }
      });
      return { ...o, items };
    }, (v) => Array.isArray(v?.items));
    flash(add ? `Sent ${add} job${add > 1 ? "s" : ""} to opportunity scoring${upd ? `, updated ${upd}` : ""}` : `Updated ${upd} job${upd > 1 ? "s" : ""} in opportunity scoring`);
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={send}>Send to opportunity scoring</button>
          <button type="button" className="btn" onClick={addOne}>Add job</button>
          <ExportMenu flash={flash} name="jobs" report={() => report(k, rows, people)} markdown={() => markdown(k, rows, people)} csv={() => csv(rows, people)}
            onReset={() => { if (confirm("Replace your jobs with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="panel jb-panel">
        <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">The job <span className="tip-wrap">map<Tip term="job map">Every job, from moving house to filing taxes, runs through the same eight steps. Placing each job on a step shows where customers struggle most. Tap a number to open that job.</Tip></span></span></h2>
        <JobMap rows={rows} pick={cur?.id} onPick={(id) => setOpen(id)} />
        <ul className="ps-key">{Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => <li key={z}><i style={{ background: c }} />{z}</li>)}</ul>
      </div>

      {cur && (
        <div className="panel jb-story">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">The job <span className="tip-wrap">story<Tip term="job story">When a situation comes up, what the customer wants to do and the result they're after. It describes the job without naming any product, so it stays true whatever you build.</Tip></span></span></h2>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={cur.id} className="jb-grid" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              <div>
                <span className="label">Job {rows.indexOf(cur) + 1} · {stepName(cur.step)} step · {kindName(cur.kind)}</span>
                <p className="ps-st">{story(cur)}</p>
                <p className="jb-today"><span>Hired today</span>{cur.today || "Not noted yet"}</p>
                {whoName(people, cur.persona) && <p className="jb-today"><span>Done by</span>{whoName(people, cur.persona)}</p>}
                <dl className="jm-dl jb-forces">
                  <dt>Why they'd switch</dt><dd>{cur.push || "Not noted yet"}</dd>
                  <dt>What holds them back</dt><dd>{cur.hold || "Not noted yet"}</dd>
                </dl>
                <div className="ps-acts">
                  <button type="button" className="btn primary" onClick={() => copy(story(cur), flash, "Copied the job story")}>Copy the job story</button>
                  <a className="btn" href="/toolkit/opportunity">Open opportunity scoring</a>
                </div>
              </div>
              <div>
                <div className="jb-stats">
                  <span><small>Importance</small><b>{cur.imp}<i>/5</i></b></span>
                  <span><small>Served today</small><b>{cur.sat}<i>/5</i></b></span>
                  <span><small>Opportunity</small><b style={{ color: ZONE_COLOR[cur.zone] }}>{fmt(cur.score)}</b></span>
                </div>
                <Checks list={cur.checks} />
                <p className="tk-help">{cur.ready ? "This job goes to opportunity scoring when you send." : "Jobs that pass every check go to opportunity scoring when you send."}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Your <span className="tip-wrap">jobs<Tip term="opportunity">Importance plus the part of it today's options leave unmet (85%), with how often the job comes up (15%), on 0 to 100.</Tip></span></span></h2>
      <p className="tk-help">Open a job to edit it. The story above follows the one you open.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, n) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head ps" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{cap(r.motivation) || "New job"}<small>{stepName(r.step)} · {r.passed} of 4 checks</small></span>
                <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: ZONE_COLOR[r.zone] }} animate={{ width: (+r.score || 0) + "%" }} transition={spring} /></span>
                <span className="kano-bw"><small>Opportunity</small><b>{fmt(r.score)}</b></span>
                <span className="kano-cat" style={{ "--c": ZONE_COLOR[r.zone] }}>{r.zone}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field label="When…" hint="The situation, like: the move is a week away"><Text label="Situation" value={r.situation} onChange={(v) => up(r.id, { situation: v })} /></Field>
                  <Field label="I want to…" hint="What they want to do, not a feature"><Text label="Motivation" value={r.motivation} onChange={(v) => up(r.id, { motivation: v })} /></Field>
                  <Field label="So I can…" hint="The result they're after"><Text label="Outcome" value={r.outcome} onChange={(v) => up(r.id, { outcome: v })} /></Field>
                  <Field label="What they use today" hint="The product, workaround or person they hire now"><Text label="What they use today" value={r.today} onChange={(v) => up(r.id, { today: v })} /></Field>
                  <Field label="Why they'd switch" hint="What's pushing them away from what they use today"><Text label="Why they'd switch" value={r.push || ""} onChange={(v) => up(r.id, { push: v })} /></Field>
                  <Field label="What holds them back" hint="Habit, or a worry about trying something new"><Text label="What holds them back" value={r.hold || ""} onChange={(v) => up(r.id, { hold: v })} /></Field>
                  <Field label="Kind of job"><Sel label="Kind of job" value={r.kind || "functional"} onChange={(v) => up(r.id, { kind: v })} opts={KINDS} /></Field>
                  <Field label="Who does the job"><Sel label="Who does the job" value={r.persona || ""} onChange={(v) => up(r.id, { persona: v })} opts={[["", "No persona"], ...people.map((p) => [p.id, whoName(people, p.id)])]} /></Field>
                  <Field label="Step on the job map"><Sel label="Step on the job map" value={r.step || "execute"} onChange={(v) => up(r.id, { step: v })} opts={STEPS.map(([id, name, line]) => [id, `${name}: ${line}`])} /></Field>
                  <Field label="How often it comes up" hint={r.freq === "" ? "Not rated yet" : FREQ[+r.freq || 1]}><Dots label="How often" value={r.freq === "" ? 0 : +r.freq || 1} onChange={(v) => up(r.id, { freq: v })} /></Field>
                  <Field label="How important it is" hint={IMP[r.imp]}><Dots label="How important" value={r.imp} onChange={(v) => up(r.id, { imp: v })} /></Field>
                  <Field label="How well it's served today" hint={SAT[r.sat]}><Dots label="How well served today" value={r.sat} onChange={(v) => up(r.id, { sat: v })} /></Field>
                  <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this job</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the tool works</summary>
        <p>People don't buy products, they hire them to get a job done. A job story says when the job comes up, what the person wants to do and the result they're after, without naming any product.</p>
        <p>Each job sits on one of eight steps that every job passes through, from defining what's needed to wrapping up. Opportunity scores how important the job is and how much of that today's options leave unmet. Underserved jobs are where a new product can win.</p>
        <p>Jobs can be functional, like getting a price, or emotional and social, like feeling sure nothing gets broken. For each job, note why they'd switch from what they use today and what holds them back. A strong push with little holding them back is the easiest job to win.</p>
      </details>
    </div>
  );
}

mount(App);
