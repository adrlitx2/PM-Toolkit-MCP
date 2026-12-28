// Persona builder: describe who you design for, rate how much each persona matters and how well it
// rests on research, then send each persona's goals on as problem statements.
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, copy, mdCredit, Text, Field, Dots, ExportMenu, mount, Tip, useRankDeltas, Moved, Checks } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { PKEY, validP, SAMPLE, analyze, lines, PROFILE, profile, fillProfile, rolePhrase } from "./lib/persona-model.js";
import { article as aOrAn } from "./lib/story-model.js";
import { PSKEY, validPS, SAMPLE as PSAMPLE } from "./lib/problem-model.js";
import { desc } from "./lib/checks.js";
export { SAMPLE, analyze };

const SHARE = ["", "A sliver of users", "Some users", "A good share", "A big share", "Most users"];
const VALUE = ["", "Low value", "Below average", "Average", "High value", "Highest value"];
const REACH = ["", "Very hard to reach", "Hard to reach", "Reachable", "Easy to reach", "Already talking to us"];
const EV = ["", "A guess", "One or two chats", "Several interviews", "Interviews and data", "Measured and repeated"];
const ZONE_COLOR = { "Design for": "#0c7a6d", "Serve well": "#2456c9", "Keep happy": "#b8460b", "Not now": "#5b6168", "Needs data": "#8a8f96" };
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
const initials = (s) => String(s || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const article = (s) => (aOrAn(s) === "an" ? "An" : "A");
const who = (p) => `${article(p.role)} ${rolePhrase(p.role)}`;

function Plot({ rows, pick }) {
  const S = 340, P = 40, I = 22, x = (v) => P + I + ((v - 1) / 4) * (S - 2 * P - 2 * I), y = (v) => S - P - I - ((v - 1) / 4) * (S - 2 * P - 2 * I);
  const seen = {};
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="tk-plot ps-plot" role="img" aria-label="Personas by share of users and value">
      <rect className="q-win" x={x(2.5)} y={P} width={S - P - x(2.5)} height={y(2.5) - P} rx="4" />
      <rect className="frame" x={P} y={P} width={S - 2 * P} height={S - 2 * P} />
      <line className="ax" x1={x(2.5)} y1={P} x2={x(2.5)} y2={S - P} /><line className="ax" x1={P} y1={y(2.5)} x2={S - P} y2={y(2.5)} />
      <text className="ql" x={S - P - 8} y={P + 18} textAnchor="end">Design for</text>
      <text className="ql" x={P + 8} y={y(2.5) - 10}>Serve well</text>
      <text className="ql" x={S - P - 8} y={S - P - 10} textAnchor="end">Keep happy</text>
      <text className="al" x={S / 2} y={S - 10} textAnchor="middle">Share of users →</text>
      <text className="al" x="14" y={S / 2} textAnchor="middle" transform={`rotate(-90 14 ${S / 2})`}>Value →</text>
      {rows.map((r, i) => {
        if (r.share === "" || r.value === "") return null;
        const key = (+r.share || 1) + "-" + (+r.value || 1), k = (seen[key] = (seen[key] || 0) + 1) - 1;
        return (
          <motion.g key={r.id} initial={false} animate={{ x: x(+r.share || 1) + k * 18, y: y(+r.value || 1) }} transition={spring}>
            <circle r={r.id === pick ? 13 : 11} className={"ps-dot" + (r.id === pick ? " on" : "")} style={{ "--c": ZONE_COLOR[r.zone] }} />
            <text className="pn" textAnchor="middle" dy="4">{i + 1}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

function markdown(k, rows) {
  return [`# ${k.title}`, "", ...rows.flatMap((r, i) => [
    `## ${i + 1}. ${r.name || "Unnamed"}, ${r.role} (${fmt(r.priority)}/100, ${r.zone})`, "",
    ...(profile(r).length ? [profile(r).map(([l, v]) => `**${l}:** ${v}`).join(" · "), ""] : []),
    ...(r.quote ? [`> ${r.quote}`, ""] : []),
    "**Goals**", ...lines(r.goals).map((g) => `- ${g}`), "", "**Pains**", ...lines(r.pains).map((g) => `- ${g}`), "",
    ...(r.context ? [`**Context:** ${r.context}`, ""] : []),
    ...r.checks.map(([t, ok]) => `- [${ok ? "x" : " "}] ${t}`), ""])].join("\n");
}
function csv(rows) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["name", "role", ...PROFILE.map(([k]) => k), "quote", "goals", "pains", "context", "share", "value", "reach", "evidence", "priority", "checks_passed", "zone"],
    ...rows.map((r) => [q(r.name), q(r.role), ...PROFILE.map(([k]) => q(r[k])), q(r.quote), q(lines(r.goals).join("; ")), q(lines(r.pains).join("; ")), q(r.context), r.share, r.value, r.reach, r.ev, fmt(r.priority, 1), r.passed, r.zone])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows = k.items.map(analyze).sort(desc("priority"))) {
  const top = rows[0], ok = rows.filter((r) => r.grounded);
  const ul = (s) => `<ul>${lines(s).map((x) => `<li>${esc(cap(x))}</li>`).join("")}</ul>`;
  const body = stats([["Personas", String(rows.length)], ["Grounded in research", `${ok.length} of ${rows.length}`, ok.length === rows.length ? "good" : "warn"], ["Design for", String(rows.filter((r) => r.zone === "Design for").length), "good"]]) +
    (top ? `<h2>Primary persona</h2><div class="callout"><p><b>${esc(top.name)}</b>, ${esc(top.role)}</p>${profile(top).length ? `<p><small>${profile(top).map(([l, v]) => `${l}: ${esc(v)}`).join(" · ")}</small></p>` : ""}${top.quote ? `<p><i>"${esc(top.quote)}"</i></p>` : ""}<p><b>Goals</b></p>${ul(top.goals)}<p><b>Pains</b></p>${ul(top.pains)}${top.context ? `<p><small>${esc(top.context)}</small></p>` : ""}</div>` : "") +
    `<h2>Who to design for</h2>` + bars(rows.map((r, i) => ({ label: `${i + 1}. ${r.name || "Unnamed"}`, sub: `${r.role} · ${r.zone}`, value: r.priority, parts: [{ v: r.priority, c: ZONE_COLOR[r.zone] }] })), { max: 100, label: "Priority out of 100" }) +
    legend(Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => [c, z])) +
    `<p><small>Priority weighs share of users (35%), value (35%), how easy they are to reach (15%) and how much research backs the persona (15%).</small></p>` +
    `<h2>Research checks</h2>` + table(["#", "Persona", ...rows[0]?.checks.map((c) => c[0]) || []], rows.map((r, i) => [String(i + 1), esc(r.name || "Unnamed"), ...r.checks.map(([, y]) => y ? `<span style="color:${C.good}">Yes</span>` : `<span style="color:${C.warn}">Not yet</span>`)]));
  return reportHTML({ title: k.title, kicker: "Personas", body,
    summary: top ? `Design first for ${top.name}, ${rolePhrase(top.role)}, at ${fmt(top.priority)} out of 100. ${ok.length} of ${rows.length} personas rest on research and real quotes.` : "Add a persona to get started." });
}

function Card({ p, n }) {
  return (
    <div className="pa-card">
      <div className="pa-top">
        <span className="pa-av" aria-hidden="true">{initials(p.name)}</span>
        <div><b>{p.name || "Unnamed"}</b><small>{p.role || "Add a role"}</small></div>
        <span className="kano-cat" style={{ "--c": ZONE_COLOR[p.zone] }}>{p.zone}</span>
      </div>
      {profile(p).length > 0 && <dl className="pa-facts">{profile(p).map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
      {p.quote ? <blockquote className="pa-q">"{p.quote.replace(/^"|"$/g, "")}"</blockquote> : <p className="pa-empty">No quote yet. Add one from an interview.</p>}
      <div className="pa-cols">
        <div><span className="label">Goals</span>{lines(p.goals).length ? <ul className="pa-list">{lines(p.goals).map((g) => <li key={g}>{cap(g)}</li>)}</ul> : <p className="pa-empty">None yet</p>}</div>
        <div><span className="label">Pains</span>{lines(p.pains).length ? <ul className="pa-list pain">{lines(p.pains).map((g) => <li key={g}>{cap(g)}</li>)}</ul> : <p className="pa-empty">None yet</p>}</div>
      </div>
      {p.context && <p className="pa-ctx">{p.context}</p>}
      <Checks list={p.checks} />
    </div>
  );
}

function App() {
  const [k, setK] = useSlice(PKEY, SAMPLE, validP);
  useEffect(() => { const n = fillProfile(k); if (n !== k) setK(n); }, []);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => k.items.map(analyze).sort(desc("priority")), [k]);
  const deltas = useRankDeltas(rows);
  const cur = rows.find((r) => r.id === open) || rows[0];
  const up = (id, patch) => setK((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addOne = () => { const id = uid(); setK((s) => ({ ...s, items: [...s.items, { id, name: "", role: "", age: "", gender: "", occupation: "", location: "", devices: "", quote: "", goals: "", pains: "", context: "", share: "", value: "", reach: "", ev: "" }] })); setOpen(id); };
  const send = (p) => {
    const goals = lines(p.goals), pains = lines(p.pains);
    let added = 0;
    updateOther(PSKEY, PSAMPLE, (s) => {
      const items = [...s.items];
      goals.forEach((g, i) => {
        const key = `${p.id}:${i}`, at = items.findIndex((x) => x.paKey === key);
        const node = { who: who(p), need: g, why: pains[i] || pains[0] || "", size: +p.share || 3, ev: +p.ev || 2 };
        if (at >= 0) items[at] = { ...items[at], ...node };
        else { items.push({ id: uid(), paKey: key, metric: "", idea: "", sev: "", fit: "", ...node }); added++; }
      });
      return { ...s, items };
    }, validPS);
    flash(added ? `Added ${added} goal${added > 1 ? "s" : ""} as problem statements` : "Updated them in problem statements");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={addOne}>Add persona</button>
          <ExportMenu flash={flash} name="personas" report={() => report(k, rows)} markdown={() => markdown(k, rows)} csv={() => csv(rows)}
            onReset={() => { if (confirm("Replace your personas with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Who to design <span className="tip-wrap">for<Tip term="share and value">Across: how many of your users are like this. Up: how much they're worth to the business. Design first for the persona that is both common and valuable.</Tip></span></span></h2>
          <Plot rows={rows} pick={cur?.id} />
          <ul className="ps-key">{Object.entries(ZONE_COLOR).filter(([z]) => z !== "Needs data" || rows.some((r) => r.zone === z)).map(([z, c]) => <li key={z}><i style={{ background: c }} />{z}</li>)}</ul>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">The <span className="tip-wrap">persona<Tip term="grounded">A persona is only useful if it comes from research. The checks flag personas built on guesses, like ones with no real quote.</Tip></span></span></h2>
          {cur && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                <Card p={cur} />
                <div className="ps-acts">
                  <button type="button" className="btn primary" disabled={!cur.grounded} onClick={() => send(cur)}>Send goals to problem statements</button>
                  <button type="button" className="btn" onClick={() => copy(mdCredit(markdown({ title: cur.name || "Persona" }, [cur])), flash, "Copied the persona")}>Copy</button>
                </div>
                <p className="tk-help">{cur.grounded ? "Each goal becomes a problem statement, with the pain on the same line as its reason." : "Pass every check above to send it on."} <a href="/toolkit/problems">Open problem statements&nbsp;→</a></p>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Your <span className="tip-wrap">personas<Tip term="priority">Share of users (35%), value (35%), how easy they are to reach (15%) and how much research backs them (15%), on 0 to 100.</Tip></span></span></h2>
      <p className="tk-help">Open a persona to edit it. The card above follows the one you open.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, n) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head ps" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{r.name || "New persona"}<small>{r.role || "What's their role?"} · {r.passed} of {r.checks.length} checks</small></span>
                <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: ZONE_COLOR[r.zone] }} animate={{ width: (+r.priority || 0) + "%" }} transition={spring} /></span>
                <span className="kano-bw"><small>Priority</small><b>{fmt(r.priority)}</b></span>
                <span className="kano-cat" style={{ "--c": ZONE_COLOR[r.zone] }}>{r.zone}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field label="Name" hint="A first name makes them easy to talk about"><Text label="Name" value={r.name} onChange={(v) => up(r.id, { name: v })} /></Field>
                  <Field label="Role" hint="Who they are, like a first-time renter"><Text label="Role" value={r.role} onChange={(v) => up(r.id, { role: v })} /></Field>
                  <Field label="Age" hint="A number or a range, like 25 to 34"><Text label="Age" value={r.age || ""} onChange={(v) => up(r.id, { age: v })} /></Field>
                  <Field label="Gender" hint="Only if research shows it shapes the need"><Text label="Gender" value={r.gender || ""} onChange={(v) => up(r.id, { gender: v })} /></Field>
                  <Field label="Occupation" hint="What they do for work"><Text label="Occupation" value={r.occupation || ""} onChange={(v) => up(r.id, { occupation: v })} /></Field>
                  <Field label="Location" hint="City or region, like Glendale, CA"><Text label="Location" value={r.location || ""} onChange={(v) => up(r.id, { location: v })} /></Field>
                  <Field wide label="Devices and channels" hint="What they use to find and reach you"><Text label="Devices and channels" value={r.devices || ""} onChange={(v) => up(r.id, { devices: v })} /></Field>
                  <Field wide label="A quote from research" hint="Their words, from an interview or a review"><Text label="A quote from research" value={r.quote} onChange={(v) => up(r.id, { quote: v })} /></Field>
                  <Field label="Goals" hint="One per line, as what they want to do"><Text area rows={3} label="Goals" value={r.goals} onChange={(v) => up(r.id, { goals: v })} /></Field>
                  <Field label="Pains" hint="One per line, as what gets in the way"><Text area rows={3} label="Pains" value={r.pains} onChange={(v) => up(r.id, { pains: v })} /></Field>
                  <Field wide label="Context" hint="When, where and how they use the product"><Text area rows={2} label="Context" value={r.context} onChange={(v) => up(r.id, { context: v })} /></Field>
                  <Field label="Share of users" hint={r.share === "" ? "Not rated yet" : SHARE[+r.share || 1]}><Dots label="Share of users" value={r.share === "" ? 0 : +r.share || 1} onChange={(v) => up(r.id, { share: v })} /></Field>
                  <Field label="Value to the business" hint={r.value === "" ? "Not rated yet" : VALUE[+r.value || 1]}><Dots label="Value to the business" value={r.value === "" ? 0 : +r.value || 1} onChange={(v) => up(r.id, { value: v })} /></Field>
                  <Field label="How easy to reach" hint={r.reach === "" ? "Not rated yet" : REACH[+r.reach || 1]}><Dots label="How easy to reach" value={r.reach === "" ? 0 : +r.reach || 1} onChange={(v) => up(r.id, { reach: v })} /></Field>
                  <Field label="Research behind it" hint={r.ev === "" ? "Not rated yet" : EV[+r.ev || 1]}><Dots label="Research behind it" value={r.ev === "" ? 0 : +r.ev || 1} onChange={(v) => up(r.id, { ev: v })} /></Field>
                  <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, items: s.items.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this persona</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <details className="tk-how">
        <summary>How the builder works</summary>
        <p>A persona sums up a group of real users: who they are, what they want to do, what gets in the way and a line in their own words. It keeps a team designing for people instead of for itself.</p>
        <p>Priority ranks personas by how many users they stand for, how much they're worth, how easy they are to reach and how much research backs them. Six checks flag personas that rest on a guess or leave out the basics, like age, occupation and location.</p>
      </details>
    </div>
  );
}

mount(App);
