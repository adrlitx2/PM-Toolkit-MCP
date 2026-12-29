// The page for the toolkit's AI checks: a list of items, each answered one question at a time in a pop-up, a
// result for each from the shared math, and the weights and cutoffs open to change. Every tool that uses it
// passes its model (fields, settings, run, summary) and any hand-offs to other tools.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice } from "./store.js";
import { spring, useToast, Text, Num, Field, ExportMenu, mount, Tip, Checks } from "./ui.jsx";
import { reportHTML, bars, stats, table, esc, C } from "./report.js";
import { Modal } from "./modal.jsx";
import { settingsOf, num } from "./guided-model.js";

const TONE = { good: "#0f7a3d", warn: "#b8460b", bad: "#b42318", info: "#1d5fd1", none: "#6b7280" };
const plural = (n, w) => `${n} ${n === 1 ? w[0] : w[1]}`;

// How an answer reads in a list, and how it is shown back to the person.
export function shown(f, v) {
  if (f.type === "enum" || f.type === "level3") { const o = (f.opts || []).find(([k]) => String(k) === String(v)); return o ? o[1] : "Not answered"; }
  if (v === "" || v == null) return "Not answered";
  if (f.type === "scale") return `${v} · ${f.labels?.[+v - 1] || ""}`;
  if (f.type === "bool") return +v === 1 ? "Yes" : "No";
  if (f.type === "pct") return `${Math.round(+v * 1000) / 10}%`;
  if (f.type === "money") return "$" + (+v).toLocaleString("en-US", { maximumFractionDigits: 4 });
  return (+v).toLocaleString("en-US");
}

// A question the result says doesn't apply reads that way, not as an answer someone forgot.
export const said = (r, f) => (r.skip?.includes(f.id) ? "Doesn't apply" : shown(f, r[f.id]));

export function markdownOf(M, s, a) {
  const L = [`# ${s.title}`, "", a.summary, ""];
  a.rows.forEach((r, i) => {
    L.push(`## ${i + 1}. ${r.name || "Untitled"}: ${r.verdict}`, "");
    if (r.ready) { if (r.why) L.push(r.why, ""); L.push(...r.facts.map(([k, v]) => `- **${k}:** ${v}`), ""); }
    L.push(...M.FIELDS.map((f) => `- ${f.ask} ${said(r, f)}`), "");
    if (r.flags.length) L.push("**To do**", ...r.flags.map((x) => `- ${x}`), "");
  });
  L.push("## How it's worked out", "", ...M.MATH.map((x) => `- ${x}`), "", "The weights and cutoffs are starting points, not standards.");
  if ((M.SETTINGS || []).some((x) => a.settings[x.id] !== x.def)) L.push("", "Changed from the starting points: " + M.SETTINGS.filter((x) => a.settings[x.id] !== x.def).map((x) => `${x.label} ${a.settings[x.id]} (was ${x.def})`).join("; ") + ".");
  return L.join("\n");
}
export function csvOf(M, a) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["name", "result", "score", ...M.FIELDS.map((f) => f.id)], ...a.rows.map((r) => [q(r.name), q(r.verdict), r.score ?? "", ...M.FIELDS.map((f) => q(r[f.id] ?? ""))])].map((x) => x.join(",")).join("\n");
}
export function reportOf(M, s, a) {
  const done = a.rows.filter((r) => r.ready && r.score != null);
  const body = stats([[M.ITEM[1][0].toUpperCase() + M.ITEM[1].slice(1), String(a.rows.length)], ["Answered", `${a.done} of ${a.rows.length}`, a.done === a.rows.length ? "good" : "warn"],
    ...(M.headline ? M.headline(a) : [])]) +
    (done.length ? `<h2>${esc(done[0].scoreLabel)} for each ${esc(M.ITEM[0])}</h2>` + bars(done.map((r) => ({ label: r.name, sub: r.verdict, value: Math.max(0, r.score), color: TONE[r.tone] || C.a })), { max: 100, label: done[0].scoreLabel }) : "") +
    a.rows.map((r, i) => `<h2>${i + 1}. ${esc(r.name || "Untitled")}</h2><p><b style="color:${TONE[r.tone] || C.a}">${esc(r.verdict)}</b>${r.why ? ` ${esc(r.why)}` : ""}</p>` +
      (r.ready ? table(["", ""], r.facts.map(([k, v]) => [esc(k), esc(v)])) : "") +
      (r.flags.length ? `<ul>${r.flags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "") +
      `<details><summary>The answers</summary>` + table(["Question", "Answer"], M.FIELDS.map((f) => [esc(f.ask), esc(said(r, f))])) + `</details>`).join("") +
    `<h2>How it's worked out</h2><ul>${M.MATH.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p><small>The weights and cutoffs are starting points, not standards.${(M.SETTINGS || []).some((x) => a.settings[x.id] !== x.def) ? " Changed here: " + esc(M.SETTINGS.filter((x) => a.settings[x.id] !== x.def).map((x) => `${x.label} ${a.settings[x.id]} (was ${x.def})`).join("; ")) + "." : ""}</small></p>`;
  return reportHTML({ title: s.title, kicker: M.NAME, body, summary: a.summary });
}

// One question's control: a row of choices for ratings, yes or no and lists of options, or a number box.
export function Answer({ f, value, set }) {
  if (["scale", "enum", "level3", "bool"].includes(f.type)) {
    const opts = f.type === "scale" ? f.labels.map((l, i) => [i + 1, `${i + 1} · ${l}`]) : f.type === "bool" ? [[1, "Yes"], [0, "No"]] : f.opts.filter(([k]) => k !== "" || f.optional);
    return (
      <div className="gd-opts" role="group" aria-label={f.ask}>
        {opts.map(([k, l]) => {
          const on = value !== "" && value != null && String(value) === String(k);
          return <button key={k} type="button" aria-pressed={on} className={"gd-opt" + (on ? " on" : "")} onClick={() => set(f.type === "enum" ? k : +k)}>{l}</button>;
        })}
      </div>
    );
  }
  if (f.type === "text" || f.type === "list") return <Text area rows={f.type === "list" ? 5 : 3} label={f.ask} placeholder={f.type === "list" ? "One a line" : ""} value={value || ""} onChange={set} />;
  const pct = f.type === "pct";
  return (
    <div className="gd-num">
      {f.type === "money" && <span aria-hidden="true">$</span>}
      <Num label={f.ask} value={value == null || value === "" ? "" : pct ? Math.round(+value * 1000) / 10 : value} min={0} max={pct ? 100 : undefined} step={pct ? 1 : f.type === "num" ? 0.5 : 1}
        onChange={(v) => set(v === "" || v == null ? "" : pct ? Math.round(+v * 10) / 1000 : +v)} />
      {pct && <span aria-hidden="true">%</span>}
    </div>
  );
}

export function guidedApp(M, extras = {}) {
  return function App() {
    const [s, setS] = useSlice(M.KEY, M.SAMPLE, M.valid);
    const [open, setOpen] = useState(null);
    const [ask, setAsk] = useState(null); // { id, i }
    const [flash, toast] = useToast();
    const a = useMemo(() => M.analyze(s), [s]);
    const set = settingsOf(M.SETTINGS || [], s);
    const up = (id, patch) => setS((v) => ({ ...v, items: v.items.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
    const blank = () => Object.fromEntries(M.FIELDS.map((f) => [f.id, f.def ?? ""]));
    const add = () => { const id = uid(); setS((v) => ({ ...v, items: [...v.items, { id, name: "", ...blank() }] })); setOpen(id); setAsk({ id, i: 0 }); };
    const ai = ask && s.items.find((x) => x.id === ask.id);
    const af = ai && M.FIELDS[ask.i];
    const arow = ai && a.rows.find((r) => r.id === ai.id);
    const ctx = { s, setS, a, flash, up };
    const done = a.rows.filter((r) => r.ready && r.score != null);
    return (
      <div className="tk">
        <div className="tk-bar">
          <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
          <div className="tk-actions">
            {extras.top && extras.top(ctx)}
            <button type="button" className="btn" onClick={add}>Add {M.ITEM[0].replace(/^AI /, "an AI ").replace(/^(?!an )/, "a ")}</button>
            <ExportMenu flash={flash} name={M.KEY} report={() => reportOf(M, s, a)} markdown={() => markdownOf(M, s, a)} csv={() => csvOf(M, a)}
              onReset={() => { if (confirm("Replace yours with the sample?")) setS(M.SAMPLE()); }} />
          </div>
        </div>
        {toast}
        <p className="gd-sum" role="status">{a.summary}</p>

        <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">{M.STEP1} <span className="tip-wrap">{M.STEP1_TIP[0]}<Tip term={M.STEP1_TIP[0]}>{M.STEP1_TIP[1]}</Tip></span></span></h2>
        {done.length > 0 && (
          <ol className="gd-bars" aria-label={`${done[0].scoreLabel} for each ${M.ITEM[0]}`}>
            {done.map((r) => (
              <li key={r.id}>
                <span className="gd-bn">{r.name || "Untitled"}<small><i className="gd-dot" aria-hidden="true" style={{ "--c": TONE[r.tone] }} />{r.verdict}</small></span>
                <span className="iv-bar" aria-hidden="true"><motion.i initial={false} animate={{ width: Math.max(0, Math.min(100, r.score)) + "%" }} transition={spring} style={{ background: TONE[r.tone] }} /></span>
                <b className="gd-bv">{Math.round(r.score)}</b>
              </li>
            ))}
          </ol>
        )}
        <ol className="kano-list">
          {a.rows.map((r, n) => (
            <li key={r.id} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head iv-head" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}</span>
                <span className="kano-name">{r.name || `New ${M.ITEM[0]}`}<small>{r.ready ? r.why || r.facts[0]?.join(": ") : r.flags[0]}</small></span>
                <span className="kano-cat" style={{ "--c": TONE[r.tone] }}>{r.ready ? r.verdict : "To answer"}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field wide label="Name"><Text label="Name" value={r.name} onChange={(v) => up(r.id, { name: v })} /></Field>
                  <div className="iv-wide iv-logrow">
                    <button type="button" className="btn primary" onClick={() => setAsk({ id: r.id, i: Math.max(0, M.FIELDS.findIndex((f) => r.missing.includes(f.id))) })}>{r.ready ? "Go through the questions" : `Answer ${r.missing.length === M.FIELDS.length ? "the questions" : "what's left"}, one at a time`}</button>
                  </div>
                  {r.ready && <dl className="gd-facts iv-wide">{r.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
                  {r.flags.length > 0 && <ul className="ps-checks iv-wide">{r.flags.map((x) => <li key={x}><i aria-hidden="true">!</i><span>{x}</span></li>)}</ul>}
                  {extras.row && <div className="iv-wide">{extras.row(ctx, r)}</div>}
                  <ul className="gd-answers iv-wide">
                    {M.FIELDS.map((f, i) => (
                      <li key={f.id}><span>{f.label}</span><b>{said(r, f)}</b><button type="button" className="btn gd-chg" aria-label={`Change: ${f.label}`} onClick={() => setAsk({ id: r.id, i, one: true })}>Change</button></li>
                    ))}
                  </ul>
                  <button type="button" className="tk-remove" onClick={() => { setS((v) => ({ ...v, items: v.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this {M.ITEM[0]}</button>
                </motion.div>)}
              </AnimatePresence>
            </li>
          ))}
        </ol>
        {!a.rows.length && <p className="tk-help">Nothing here yet. Add {M.ITEM[0].replace(/^AI /, "an AI ").replace(/^(?!an )/, "a ")} to start.</p>}
        {extras.after && extras.after(ctx)}

        {(M.SETTINGS || []).length > 0 && (
          <details className="tk-how gd-set">
            <summary>Change the weights and cutoffs</summary>
            <p className="tk-help">These are starting points, not standards. Change them to fit your team; the results above update as you type.</p>
            <div className="gd-setgrid">
              {M.SETTINGS.map((x) => <Field key={x.id} label={x.label} hint={`Starting point ${x.def}`}><Num label={x.label} value={s.settings?.[x.id] ?? x.def} min={x.min} max={x.max} step={x.step} onChange={(v) => setS((st) => ({ ...st, settings: { ...(st.settings || {}), [x.id]: v } }))} /></Field>)}
            </div>
            <button type="button" className="btn" onClick={() => setS((st) => ({ ...st, settings: {} }))}>Use the starting points again</button>
          </details>
        )}

        <Modal open={!!af && !ask?.shut} onClose={() => setAsk((q) => (q ? { ...q, shut: true } : q))} step={ask ? ask.id + ask.i : ""}
          kicker={ai ? `${ai.name || `New ${M.ITEM[0]}`} · ${ask.one ? af.label : `question ${ask.i + 1} of ${M.FIELDS.length}`}` : ""}
          title={af ? af.ask : ""}
          foot={af && (ask.one ? <button type="button" className="btn primary" onClick={() => setAsk((q) => ({ ...q, shut: true }))}>Done</button> : <>
            <button type="button" className="btn" disabled={!ask.i} onClick={() => setAsk((q) => ({ ...q, i: q.i - 1 }))}>Back</button>
            {ask.i < M.FIELDS.length - 1 && !arow?.skip?.includes(M.FIELDS[ask.i + 1].id) ? <button type="button" className="btn primary" onClick={() => setAsk((q) => ({ ...q, i: q.i + 1 }))}>Next</button>
              : <button type="button" className="btn primary" onClick={() => setAsk((q) => ({ ...q, shut: true }))}>See the result</button>}
          </>)}>
          {af && (
            <div className="iv-step">
              {!ai.name && ask.i === 0 && <Field wide label={`Name this ${M.ITEM[0]}`}><Text label={`Name this ${M.ITEM[0]}`} value={ai.name} onChange={(v) => up(ai.id, { name: v })} /></Field>}
              <dl className="iv-coach">
                <div><dt>What it means</dt><dd>{af.help}</dd></div>
                {af.why && <div><dt>How it's used</dt><dd>{af.why}</dd></div>}
              </dl>
              <Answer f={af} value={ai[af.id]} set={(v) => up(ai.id, { [af.id]: v })} />
              <p className="gd-live" role="status">{arow?.ready ? `${arow.score == null && arow.skip ? "" : `${arow.scoreLabel}: ${arow.score == null ? "–" : Math.round(arow.score)} · `}${arow.verdict}${arow.skip ? `. ${arow.why}` : ""}` : `${arow?.missing.length || 0} question${arow?.missing.length === 1 ? "" : "s"} left`}</p>
            </div>
          )}
        </Modal>
      </div>
    );
  };
}

export const mountGuided = (M, extras) => mount(guidedApp(M, extras));
export { num };
