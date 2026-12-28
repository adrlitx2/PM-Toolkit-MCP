// Feedback survey builder: write a short survey, check the wording, then add the answers to get a
// recommend score, averages, themes and a simple sentiment read.
import React, { useMemo, useState } from "react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { PSKEY, SAMPLE as PSSAMPLE, validPS } from "./lib/problem-model.js";
import { fmt, useToast, copy, Num, Text, Sel, Field, ExportMenu, mount, Tip, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { SKEY, validS, SAMPLE, TYPES, AUDIENCE, analyze, surveyText } from "./lib/survey-model.js";
export { SAMPLE, analyze };

const MOOD = { Positive: "var(--accent)", Mixed: "var(--blue)", Neutral: "var(--muted)", Negative: "var(--orange)" };
const MHEX = { Positive: C.good, Mixed: C.b, Neutral: C.mute, Negative: C.warn };
const typeName = Object.fromEntries(TYPES);
const opts = (q) => String(q.options || "").split(",").map((s) => s.trim()).filter(Boolean);

function markdown(s, a) {
  const q = a.questions;
  return [`# ${s.title}`, "", `Audience: ${s.audience}. ${a.n} answers${a.rate != null ? ` of ${a.sent} sent (${Math.round(a.rate * 100)}%)` : ""}.`, "", "## Questions", "", surveyText(s).split("\n").slice(2).join("\n"), "", "## Results", "",
    ...q.flatMap((x) => x.type === "nps" ? [`- **${x.text}** Recommend score ${x.score ?? "–"} (${x.pro} promoters, ${x.pas} passives, ${x.det} detractors)`]
      : x.type === "scale" ? [`- **${x.text}** Average ${x.avg == null ? "–" : fmt(x.avg, 1)} of 5`]
      : x.type === "choice" ? [`- **${x.text}** ${x.counts.map((c) => `${c.name} ${c.n}`).join(", ")}`] : []), "", "## Themes", "",
    ...a.themes.map((t) => `- ${t.name}: ${t.n} comment${t.n === 1 ? "" : "s"} (${t.pos} positive, ${t.neg} negative)`), "", "## Comments", "",
    ...a.comments.map((c) => `- (${c.mood}) ${c.text}`), "", ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(s) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [["who", ...s.questions.map((x) => q(x.text))], ...s.responses.map((r) => [q(r.who), ...s.questions.map((x) => q(r.a?.[x.id] ?? ""))])].map((x) => x.join(",")).join("\n");
}
export function report(s, a = analyze(s)) {
  const nps = a.questions.find((q) => q.type === "nps" && q.score != null);
  const body = stats([["Answers", a.rate != null ? `${a.n} of ${a.sent}` : String(a.n), a.n >= 5 ? "good" : "warn"], ...(nps ? [["Recommend score", String(nps.score), nps.score >= 30 ? "good" : nps.score >= 0 ? undefined : "warn"]] : []), ["Comments", String(a.comments.length)], ["Top theme", a.themes[0]?.n ? a.themes[0].name : "–"]]) +
    (s.goal ? `<p><b>Why we asked:</b> ${esc(s.goal)}</p>` : "") +
    (nps ? `<h2>${esc(nps.text)}</h2>` + bars([{ label: "Promoters, 9 or 10", value: nps.pro, color: C.good }, { label: "Passives, 7 or 8", value: nps.pas, color: C.mute }, { label: "Detractors, 0 to 6", value: nps.det, color: C.warn }], { max: Math.max(1, nps.nums.length), label: "Promoters, passives and detractors" }) + `<p><small>Recommend score: percent promoters minus percent detractors, from -100 to 100.</small></p>` : "") +
    (a.questions.some((q) => q.type === "scale") ? `<h2>Scores out of 5</h2>` + bars(a.questions.filter((q) => q.type === "scale").map((q) => ({ label: q.text, sub: q.top2 != null ? `${Math.round(q.top2 * 100)}% gave a 4 or 5` : "", value: q.avg ?? 0, shown: q.avg == null ? "–" : fmt(q.avg, 1) })), { max: 5, label: "Average scores out of 5" }) : "") +
    a.questions.filter((q) => q.type === "choice").map((q) => `<h2>${esc(q.text)}</h2>` + bars(q.counts.map((c) => ({ label: c.name, value: c.n, color: C.b })), { max: Math.max(1, ...q.counts.map((c) => c.n)), label: q.text })).join("") +
    (a.themes.length ? `<h2>Themes in the comments</h2>` + bars(a.themes.map((t) => ({ label: t.name, sub: `${t.pos} positive · ${t.neg} negative`, value: t.n, parts: [{ v: t.pos, c: C.good }, { v: t.n - t.pos - t.neg, c: C.mute }, { v: t.neg, c: C.warn }] })), { max: Math.max(1, ...a.themes.map((t) => t.n)), label: "Comments by theme" }) + legend([[C.good, "Positive"], [C.mute, "Mixed or neutral"], [C.warn, "Negative"]]) : "") +
    (a.comments.length ? `<h2>Every comment</h2>` + table(["Comment", "Leans", "Themes"], a.comments.map((c) => [esc(c.text), `<span style="color:${MHEX[c.mood]}">${c.mood}</span>`, esc(c.themes.map((id) => s.themes.find((t) => t.id === id)?.name).filter(Boolean).join(", ") || "None")])) + `<p><small>Leans comes from a short word list, not a reading of tone, so treat it as a first sort.</small></p>` : "") +
    `<h2>Survey checks</h2><ul>${a.checks.map(([n, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(n)}. ${esc(t)}.</li>`).join("")}</ul>`;
  const top = a.themes[0];
  return reportHTML({ title: s.title, kicker: `Feedback from ${String(s.audience || "people").toLowerCase()}`, body,
    summary: `${a.n} answer${a.n === 1 ? "" : "s"}${a.rate != null ? ` from ${a.sent} sent` : ""}.${nps ? ` Recommend score ${nps.score}.` : ""}${top?.n ? ` The most common theme is ${top.name.toLowerCase()}, in ${top.n} comment${top.n === 1 ? "" : "s"}.` : ""}` });
}

function Answer({ q, value, onChange, who }) {
  const label = `${who || "This person"}: ${q.text}`;
  if (q.type === "nps") return <Num label={label} min={0} max={10} value={value ?? ""} onChange={onChange} />;
  if (q.type === "scale") return <Num label={label} min={1} max={5} value={value ?? ""} onChange={onChange} />;
  if (q.type === "choice") return <Sel label={label} value={value ?? ""} opts={[["", "No answer"], ...opts(q).map((o) => [o, o])]} onChange={onChange} />;
  return <Text area rows={2} label={label} value={value ?? ""} onChange={onChange} />;
}

function App() {
  const [s, setS] = useSlice(SKEY, SAMPLE, validS);
  const [flash, toast] = useToast();
  const [paste, setPaste] = useState("");
  const [open, setOpen] = useState(null);
  const a = useMemo(() => analyze(s), [s]);
  // Themes with unhappy comments become problem statements, with the comments as evidence. The need is left
  // for a person to write, since a theme names a topic, not what people need.
  const toProblems = () => {
    const hot = a.themes.filter((t) => t.neg > 0);
    if (!hot.length) return flash("No theme has a negative comment yet");
    let added = 0;
    updateOther(PSKEY, PSSAMPLE, (p) => {
      for (const t of hot) {
        const key = `survey:${t.id}`, quote = a.comments.find((c) => c.themes.includes(t.id) && c.mood === "Negative")?.text || a.comments.find((c) => c.themes.includes(t.id))?.text || "";
        const v = { who: s.audience || "People who answered the survey", today: quote ? `they told us: "${quote.replace(/"/g, "'").slice(0, 160)}"` : "", source: `Feedback survey, ${t.n} comment${t.n === 1 ? "" : "s"} on ${t.name.toLowerCase()} (${t.neg} negative)`, ev: t.n >= 5 ? 4 : t.n >= 2 ? 3 : 2 };
        const i = p.items.findIndex((x) => x.svKey === key);
        if (i >= 0) p.items[i] = { ...p.items[i], ...v };
        else { p.items.push({ id: uid(), svKey: key, need: "", when: "", why: "", status: "Researching", metric: "", idea: "", size: "", sev: t.neg >= 2 ? 4 : 3, fit: "", ...v }); added++; }
      }
      return p;
    }, validPS);
    flash(added ? `Sent ${added} theme${added > 1 ? "s" : ""} to problem statements. Write what people need for each` : "Updated them in problem statements");
  };
  const upQ = (id, patch) => setS((x) => ({ ...x, questions: x.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));
  const upR = (id, patch) => setS((x) => ({ ...x, responses: x.responses.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const upT = (id, patch) => setS((x) => ({ ...x, themes: x.themes.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const addRows = () => {
    const rows = paste.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(l.includes("\t") ? "\t" : "|").map((c) => c.trim()));
    const add = rows.map((cells) => {
      const withWho = cells.length > s.questions.length;
      const vals = withWho ? cells.slice(1) : cells;
      return { id: uid(), who: withWho ? cells[0] : "", a: Object.fromEntries(s.questions.map((q, i) => [q.id, q.type === "nps" || q.type === "scale" ? (vals[i] === "" || vals[i] == null || !Number.isFinite(+vals[i]) ? "" : +vals[i]) : vals[i] ?? ""])) };
    });
    setS((x) => ({ ...x, responses: [...x.responses, ...add] })); setPaste("");
    flash(add.length ? `Added ${add.length} answer${add.length > 1 ? "s" : ""}` : "Nothing to add");
  };
  const nps = a.questions.find((q) => q.type === "nps");

  return (
    <div className="tk tk-grow">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => copy(surveyText(s), flash, "Copied the survey")}>Copy the survey</button>
          <ExportMenu flash={flash} name="feedback-survey" report={() => report(s, a)} markdown={() => markdown(s, a)} csv={() => csv(s)}
            onReset={() => { if (confirm("Replace your survey and answers with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">What people <span className="tip-wrap">said<Tip term="recommend score">From the 0 to 10 question: the percent who gave 9 or 10, minus the percent who gave 0 to 6. It runs from -100 to 100. Many teams call it NPS.</Tip></span></span></h2>
          <div className="au-head">
            <div><b className="kpi-big">{a.rate != null ? `${a.n}/${a.sent}` : a.n}</b><small>answered{a.rate != null ? `, ${Math.round(a.rate * 100)}%` : ""}</small></div>
            {nps && <div><b className="kpi-big" style={{ color: nps.score == null ? undefined : nps.score >= 30 ? "var(--accent)" : nps.score < 0 ? "var(--orange)" : undefined }}>{nps.score ?? "–"}</b><small>recommend score</small></div>}
          </div>
          {nps && nps.nums.length > 0 && <div className="sv-split" role="img" aria-label={`${nps.pro} promoters, ${nps.pas} passives, ${nps.det} detractors`}><i style={{ flex: nps.pro, background: "var(--accent)" }} /><i style={{ flex: nps.pas, background: "var(--border)" }} /><i style={{ flex: nps.det, background: "var(--orange)" }} /></div>}
          {nps && <p className="tk-help sv-keys">{nps.pro} promoters · {nps.pas} passives · {nps.det} detractors</p>}
          <ul className="sv-res">
            {a.questions.filter((q) => q.type === "scale").map((q) => (
              <li key={q.id}><span>{q.text}<small>{q.top2 != null ? `${Math.round(q.top2 * 100)}% gave a 4 or 5` : "No answers yet"}</small></span><span className="sc-meter"><i style={{ width: `${((q.avg ?? 0) / 5) * 100}%` }} /></span><b>{q.avg == null ? "–" : fmt(q.avg, 1)}</b></li>))}
            {a.questions.filter((q) => q.type === "choice").map((q) => q.counts.map((c, i) => (
              <li key={q.id + c.name}><span>{i === 0 ? <><small className="sv-q">{q.text}</small></> : null}{c.name}</span><span className="sc-meter"><i style={{ width: `${(c.n / Math.max(1, ...q.counts.map((x) => x.n))) * 100}%`, background: "var(--blue)" }} /></span><b>{c.n}</b></li>)))}
          </ul>
          <h3 className="tk-sub">Themes in the <span className="tip-wrap">comments<Tip term="theme">A group of comments about the same thing. A comment joins a theme when it uses one of that theme's words. Edit the words below to sort them your way.</Tip></span></h3>
          <ul className="sv-res">
            {a.themes.map((t) => (
              <li key={t.id}><span>{t.name}<small>{t.pos} positive · {t.neg} negative</small></span><span className="sv-split sm"><i style={{ flex: t.pos, background: "var(--accent)" }} /><i style={{ flex: Math.max(0, t.n - t.pos - t.neg), background: "var(--border)" }} /><i style={{ flex: t.neg, background: "var(--orange)" }} /><i style={{ flex: Math.max(0, Math.max(1, ...a.themes.map((x) => x.n)) - t.n) }} /></span><b>{t.n}</b></li>))}
          </ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Survey <span className="tip-wrap">checks<Tip term="leading question">A question that hints at the answer you want, like "How much do you love the new plan?". It gets polite answers instead of honest ones.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{a.passed} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts"><button type="button" className="btn primary" onClick={() => copy(surveyText(s), flash, "Copied the survey")}>Copy the survey</button></div>
          <p className="tk-help">Plain text to paste into a form tool or an email.</p>
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Questions</span></h2>
        <div className="ex-form">
          <Field label="Who it's for"><Sel label="Who it's for" value={s.audience} opts={AUDIENCE} onChange={(v) => setS({ ...s, audience: v })} /></Field>
          <Field label="How many you sent it to" hint="For the response rate. Optional"><Num label="How many you sent it to" min={0} max={100000} value={s.sent} onChange={(v) => setS({ ...s, sent: v })} /></Field>
          <Field wide label="What you want to learn" hint="One line. Every question should help answer it"><Text label="What you want to learn" value={s.goal} onChange={(v) => setS({ ...s, goal: v })} /></Field>
        </div>
        <ol className="sv-qs">
          {a.questions.map((q) => (
            <li key={q.id}>
              <Text label="Question" value={q.text} onChange={(v) => upQ(q.id, { text: v })} />
              <Sel label="Question type" value={q.type} opts={TYPES} onChange={(v) => upQ(q.id, { type: v })} />
              {q.type === "choice" && <Text label="Choices" placeholder="Choices, separated by commas" value={q.options || ""} onChange={(v) => upQ(q.id, { options: v })} />}
              {(q.flags.leading || q.flags.double || q.flags.noOptions) && <small className="sv-flag">{q.flags.leading ? "Sounds like it suggests the answer. " : ""}{q.flags.double ? "May ask two things at once. " : ""}{q.flags.noOptions ? "Add two or more choices." : ""}</small>}
              <button type="button" className="tk-remove" onClick={() => setS((x) => ({ ...x, questions: x.questions.filter((y) => y.id !== q.id) }))}>Remove</button>
            </li>))}
        </ol>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => setS((x) => ({ ...x, questions: [...x.questions, { id: uid(), type: "scale", text: "" }] }))}>Add a question</button></div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht"><span className="tip-wrap">Answers<Tip term="paste answers">Copy rows from your form tool's spreadsheet: one row per person, answers in question order, separated by tabs or the | character. Put a name or role first if you like.</Tip></span></span></h2>
        <ol className="kano-list">
          {s.responses.map((r, i) => (
            <li key={r.id} className="kano-row lc-row">
              <button type="button" className="lc-head-btn" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="kano-name">{r.who || `Answer ${i + 1}`}<small>{s.questions.filter((q) => r.a?.[q.id] !== "" && r.a?.[q.id] != null).length} of {s.questions.length} answered</small></span>
              </button>
              {open === r.id && (
                <div className="tk-edit"><div className="ex-form">
                  <Field label="Name or role" hint="Optional"><Text label="Name or role" value={r.who} onChange={(v) => upR(r.id, { who: v })} /></Field>
                  {s.questions.map((q) => <Field key={q.id} wide={q.type === "open"} label={q.text || "Untitled question"}><Answer q={q} who={r.who} value={r.a?.[q.id]} onChange={(v) => upR(r.id, { a: { ...r.a, [q.id]: v } })} /></Field>)}
                  <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, responses: x.responses.filter((y) => y.id !== r.id) })); setOpen(null); }}>Remove these answers</button>
                </div></div>)}
            </li>))}
        </ol>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => { const id = uid(); setS((x) => ({ ...x, responses: [...x.responses, { id, who: "", a: {} }] })); setOpen(id); }}>Add answers by hand</button></div>
        <details className="tk-more"><summary>Paste answers from a sheet</summary>
        <Field wide label="Paste answers" hint="One row per person, answers in question order, separated by tabs or |"><Text area rows={3} label="Paste answers" placeholder={"Advisor | 9 | 4 | 5 | Introductions | Put the numbers first"} value={paste} onChange={setPaste} /></Field>
        <div className="dl-adds"><button type="button" className="btn dl-btn" disabled={!paste.trim()} onClick={addRows}>Add these answers</button></div>
        </details>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">5</span><span className="tk-ht">Themes and comments</span></h2>
        <details className="tk-more"><summary>Edit themes <small>{s.themes.length} themes, sorted by the words you set</small></summary>
        <ul className="sv-themes">
          {s.themes.map((t) => (
            <li key={t.id}><Text label="Theme" value={t.name} onChange={(v) => upT(t.id, { name: v })} /><Text label={`Words for ${t.name}`} placeholder="Words that put a comment in this theme, separated by commas" value={t.words} onChange={(v) => upT(t.id, { words: v })} />
              <button type="button" className="tk-remove" onClick={() => setS((x) => ({ ...x, themes: x.themes.filter((y) => y.id !== t.id) }))}>Remove</button></li>))}
        </ul>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={() => setS((x) => ({ ...x, themes: [...x.themes, { id: uid(), name: "New theme", words: "" }] }))}>Add a theme</button>
</div>
        </details>
        <div className="dl-adds">          <button type="button" className="btn ghost dl-btn" onClick={toProblems}>Send unhappy themes to problem statements</button></div>
        <ul className="sv-comments">{a.comments.map((c, i) => <li key={i}><span className="kano-cat" style={{ "--c": MOOD[c.mood] }}>{c.mood}</span><span>{c.text}<small>{c.themes.map((id) => s.themes.find((t) => t.id === id)?.name).filter(Boolean).join(", ") || "No theme yet"}</small></span></li>)}</ul>
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>The recommend score comes from the 0 to 10 question: the percent of people who answered 9 or 10, minus the percent who answered 0 to 6. Scale questions show the average out of 5 and the share who gave a 4 or 5. Choice questions count each answer.</p>
        <p>A comment joins a theme when it contains one of that theme's words, so you control the sorting. Each comment also gets a lean, positive, negative, mixed or neutral, from a short list of words. It's a first sort to help you read, not a judgment of tone, so read the comments themselves before you act.</p>
        <p>The checks flag a survey that's too long to finish, questions that suggest an answer or ask two things at once, a survey with no open question, and too few answers to read much into.</p>
      </details>
    </div>
  );
}

mount(App);
