// Stakeholder map: influence × interest grid, plus an alignment matrix of where each person stands on
// the studio's top initiatives. Alignment is weighted by influence. Strong pushback from someone with
// influence can be sent to the risk matrix as a risk.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Text, Field, Dots, Sel, ExportMenu, mount, Tip } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C, clip } from "./lib/report.js";
import { PKEY, SAMPLE as PSAMPLE, validP, score } from "./lib/initiatives.js";
import { RKEY, SAMPLE as RSAMPLE, validRisk } from "./lib/risk-model.js";

import { SHKEY as KEY, validSH as valid, SAMPLE, STANCE, quad, avg, alignment, talkFirst, placed, shift } from "./lib/stakeholder-model.js";
import { phrase, who } from "./lib/words.js";
export { SAMPLE, STANCE, quad, alignment, talkFirst, shift };
const fmtDay = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");
const SHIFT_COLOR = { Warming: "var(--accent)", Cooling: "var(--bad)", Holding: "var(--muted)" };
// "Warming since Nov 29": the change since your last check, or nothing when there's no earlier check.
const shiftText = (p) => { const sh = shift(p); return sh.label ? `${sh.label}${p.prevOn ? " since " + fmtDay(p.prevOn) : ""}` : ""; };
const SNAME = Object.fromEntries(STANCE.map(([v, n]) => [v, n])), SCOLOR = Object.fromEntries(STANCE.map(([v, , c]) => [v, c]));
const NEXT = { 0: 1, 1: 2, 2: -2, "-2": -1, "-1": 0 };
const mix = (a) => (a >= 0.75 ? SCOLOR[2] : a >= 0.25 ? SCOLOR[1] : a > -0.25 ? SCOLOR[0] : a > -0.75 ? SCOLOR[-1] : SCOLOR[-2]);

function Map({ people }) {
  const W = 480, H = 360, P = 40, x = (v) => P + ((v - 0.5) / 5) * (W - 2 * P), y = (v) => H - P - ((v - 0.5) / 5) * (H - 2 * P);
  const seen = {};
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot sh-map" role="img" aria-label="Influence against interest for each stakeholder">
      <rect x={x(2.5)} y={P} width={W - P - x(2.5)} height={y(2.5) - P} className="q-win" />
      <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} className="frame" />
      <line x1={x(2.5)} x2={x(2.5)} y1={P} y2={H - P} className="ax" /><line x1={P} x2={W - P} y1={y(2.5)} y2={y(2.5)} className="ax" />
      <text x={P + 8} y={P + 16} className="ql">Keep satisfied</text><text x={W - P - 8} y={P + 16} className="ql" textAnchor="end">Manage closely</text>
      <text x={P + 8} y={H - P - 8} className="ql">Monitor</text><text x={W - P - 8} y={H - P - 8} className="ql" textAnchor="end">Keep informed</text>
      <text x={W / 2} y={H - 10} className="al" textAnchor="middle">Interest →</text>
      <text x={13} y={H / 2} className="al" textAnchor="middle" transform={`rotate(-90 13 ${H / 2})`}>Influence →</text>
      {people.map((p, i) => {
        if (!placed(p)) return null;
        const key = p.inf + "-" + p.int, n = (seen[key] = (seen[key] || 0) + 1) - 1;
        return (
          <motion.g key={p.id} initial={false} animate={{ x: x(p.int) + n * 16, y: y(p.inf) - n * 6 }} transition={spring}>
            <motion.circle r={12} initial={false} animate={{ fill: mix(avg(p)) }} />
            <text className="pn" textAnchor="middle" dy="4">{i + 1}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

function markdown(s, cols) {
  const al = cols.map((c) => alignment(s.people, c.id));
  return [`# ${s.title}`, "", `| Stakeholder | Influence | Interest | Approach | ${cols.map((c) => c.name).join(" | ")} |`, `|---|---|---|---|${cols.map(() => "---").join("|")}|`,
    ...s.people.map((p) => `| ${p.name} (${p.role}) | ${p.inf} | ${p.int} | ${quad(p)} | ${cols.map((c) => (p.st && c.id in p.st ? SNAME[p.st[c.id]] : "–")).join(" | ")} |`),
    `| **Alignment** | | | | ${al.map((a) => (a == null ? "–" : `${fmt(a)}`)).join(" | ")} |`, "", "Alignment = sum of influence × stance ÷ sum of influence × 2, from −100 to +100.",
    "", "## How each person is moving", "", "| Stakeholder | Last check | Then | Now | Change | What moves them |", "|---|---|---|---|---|---|",
    ...s.people.map((p) => `| ${p.name} | ${p.prevOn || "Not set"} | ${p.prev === "" || p.prev == null ? "–" : SNAME[p.prev]} | ${Object.keys(p.st || {}).length ? SNAME[Math.round(avg(p))] : "–"} | ${shift(p).label || "–"} | ${p.moves || "–"} |`)].join("\n");
}
function csv(s, cols) {
  const q = (t) => `"${String(t ?? "").replace(/"/g, '""')}"`;
  return [["stakeholder", "role", "influence", "interest", "approach", ...cols.map((c) => q(c.name)), "last_check", "stance_then", "change", "what_moves_them"], ...s.people.map((p) => [q(p.name), q(p.role), p.inf, p.int, quad(p), ...cols.map((c) => (p.st && c.id in p.st ? p.st[c.id] : "")), p.prevOn || "", p.prev ?? "", shift(p).label, q(p.moves)])].map((x) => x.join(",")).join("\n");
}
export function report(s, cols) {
  const al = cols.map((c) => ({ c, a: alignment(s.people, c.id) }));
  const W = 460, H = 320, P = 36, x = (v) => P + ((v - 0.5) / 5) * (W - 2 * P), y = (v) => H - P - ((v - 0.5) / 5) * (H - 2 * P);
  const seen = {};
  const map = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:520px;display:block;margin:0 auto" role="img" aria-label="Influence against interest">
<rect x="${x(2.5)}" y="${P}" width="${W - P - x(2.5)}" height="${y(2.5) - P}" fill="${C.soft}"/><rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" fill="none" stroke="${C.line}"/>
<line x1="${x(2.5)}" x2="${x(2.5)}" y1="${P}" y2="${H - P}" stroke="${C.line}"/><line x1="${P}" x2="${W - P}" y1="${y(2.5)}" y2="${y(2.5)}" stroke="${C.line}"/>
<text x="${P + 8}" y="${P + 16}" class="q">Keep satisfied</text><text x="${W - P - 8}" y="${P + 16}" class="q" text-anchor="end">Manage closely</text>
<text x="${P + 8}" y="${H - P - 8}" class="q">Monitor</text><text x="${W - P - 8}" y="${H - P - 8}" class="q" text-anchor="end">Keep informed</text>
<text x="${W / 2}" y="${H - 8}" class="s" text-anchor="middle">Interest →</text><text x="13" y="${H / 2}" class="s" text-anchor="middle" transform="rotate(-90 13 ${H / 2})">Influence →</text>
${s.people.map((p, i) => { if (!placed(p)) return ""; const n = (seen[p.inf + "-" + p.int] = (seen[p.inf + "-" + p.int] || 0) + 1) - 1; const cx = x(p.int) + n * 16, cy = y(p.inf) - n * 6; return `<circle cx="${cx}" cy="${cy}" r="12" fill="${mix(avg(p))}"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" class="dot">${i + 1}</text>`; }).join("")}</svg>`;
  const tf = talkFirst(s.people, cols);
  const body = stats(al.slice(0, 4).map(({ c, a }) => [clip(c.name, 28), a == null ? "–" : (a > 0 ? "+" : "") + fmt(a), a == null ? "" : a >= 25 ? "good" : a < 0 ? "bad" : "warn"])) +
    `<h2>Who to manage closely</h2>${map}${table(["#", "Stakeholder", "Approach"], s.people.map((p, i) => [String(i + 1), `${esc(p.name)}<br><small>${esc(p.role)}</small>`, quad(p)]))}` +
    `<h2>Alignment on each initiative</h2>` + bars(al.map(({ c, a }) => ({ label: c.name, sub: a == null ? "No views yet" : a >= 25 ? "Broad support" : a < 0 ? "More pushback than support" : "Mixed", value: Math.abs(a || 0), shown: a == null ? "–" : (a > 0 ? "+" : a < 0 ? "−" : "") + fmt(Math.abs(a)), color: (a || 0) >= 0 ? C.a : C.bad })), { max: 100, label: "Alignment, minus 100 to 100" }) +
    `<p><small>Red bars are net pushback.</small></p>` +
    `<h2>Where each person stands</h2>` + table(["Stakeholder", ...cols.map((c) => c.name)], s.people.map((p) => [esc(p.name), ...cols.map((c) => (p.st && c.id in p.st ? `<span class="tag" style="color:${SCOLOR[p.st[c.id]]}">${SNAME[p.st[c.id]]}</span>` : "–"))])) +
    legend(STANCE.map(([, n, c]) => [c, n])) +
    (s.people.some((p) => p.moves || shift(p).label) ? `<h2>How each person is moving</h2>` + table(["Stakeholder", "Since your last check", "What moves them"], s.people.map((p) => {
      const sh = shift(p); return [esc(p.name), sh.label ? `<b style="color:${sh.label === "Cooling" ? C.bad : sh.label === "Warming" ? C.good : C.mute}">${sh.label}</b>${p.prevOn ? `<br><small>since ${esc(fmtDay(p.prevOn))}</small>` : ""}` : "Not checked yet", esc(p.moves || "–")]; })) : "") +
    (tf.length ? `<h2>Talk to first</h2><ul class="check">${tf.map(({ p, c }) => `<li><b>${esc(p.name)}</b> on ${esc(c.name)}: ${SNAME[p.st[c.id]].toLowerCase()}, influence ${p.inf} of 5</li>`).join("")}</ul>` : "");
  const worst = al.filter((x) => x.a != null).sort((a, b) => a.a - b.a)[0], cooling = s.people.filter((p) => shift(p).label === "Cooling");
  return reportHTML({ title: s.title, kicker: "Stakeholder map", body,
    summary: (worst ? `${al.filter((x) => (x.a ?? 0) >= 25).length} of ${cols.length} top initiatives have broad support. "${worst.c.name}" has the least, at ${fmt(worst.a)}.` : "") + (tf[0] ? ` Talk to ${tf[0].p.name} first, about "${tf[0].c.name}".` : "")  + (cooling.length ? ` ${cooling.map((p) => p.name).join(" and ")} ${cooling.length > 1 ? "have" : "has"} cooled since your last check.` : "")});
}

function App() {
  const [s, setS] = useSlice(KEY, SAMPLE, valid);
  const studio = useOther(PKEY, PSAMPLE, validP);
  const risks = useOther(RKEY, RSAMPLE, validRisk);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const cols = useMemo(() => score(studio).slice(0, 5), [studio]);
  const al = cols.map((c) => alignment(s.people, c.id));
  const tf = talkFirst(s.people, cols);
  const up = (id, patch) => setS((p) => ({ ...p, people: p.people.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const cycle = (p, c) => { const cur = p.st && c in p.st ? p.st[c] : 0; up(p.id, { st: { ...p.st, [c]: NEXT[cur] } }); };
  const pushback = s.people.flatMap((p) => cols.filter((c) => p.inf >= 3 && p.st && p.st[c.id] <= -1).map((c) => ({ p, c, key: p.id + ":" + c.id })));
  const sendRisks = () => {
    const have = new Set(risks.items.map((r) => r.shKey).filter(Boolean));
    const add = pushback.filter((x) => !have.has(x.key)).map(({ p, c, key }) => ({ id: uid(), shKey: key, init: c.id, name: `Pushback from ${who(p.name)} on ${phrase(c.name)}`, l: p.st[c.id] === -2 ? 4 : 3, i: Math.min(5, p.inf), response: "Reduce", plan: `Meet ${who(p.name)} one-on-one before kickoff`, owner: "Product", l2: "", i2: Math.min(5, p.inf) }));
    updateOther(RKEY, RSAMPLE, (r) => { r.items = [...r.items, ...add]; return r; }, validRisk);
    flash(add.length ? `Added ${add.length} risk${add.length > 1 ? "s" : ""} to the risk matrix` : "Those risks are already in the matrix");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => { const id = uid(); setS((p) => ({ ...p, people: [...p.people, { id, name: "New stakeholder", role: "", inf: "", int: "", st: {}, moves: "", prev: "", prevOn: "" }] })); setOpen(id); }}>Add stakeholder</button>
          <ExportMenu flash={flash} name="stakeholders" report={() => report(s, cols)} markdown={() => markdown(s, cols)} csv={() => csv(s, cols)}
            onReset={() => { if (confirm("Replace your stakeholders with the sample?")) setS(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Who needs what from <span className="tip-wrap">you<Tip term="influence and interest">Influence is how much someone can change the outcome. Interest is how much they care. High on both means you manage them closely. Dot color shows their average stance.</Tip></span></span></h2>
          <Map people={s.people} />
          <p className="kano-keys">{STANCE.map(([v, n, c]) => <span key={v}><i style={{ background: c }} />{n}</span>)}</p>
        </div>
        <div className="panel sc-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">Talk to first</span></h2>
          <p className="tk-help">People with influence who aren't on board yet, weighted toward the studio's top initiatives.</p>
          {tf.length ? <ul className="rk-per">{tf.map(({ p, c }) => <li key={p.id + c.id}><span>{p.name}<small> on {c.name}</small></span><b className="rk-chip" style={{ "--c": SCOLOR[p.st[c.id]] }}>{SNAME[p.st[c.id]]}</b></li>)}</ul> : <p className="tk-help">Everyone with a say is on board.</p>}
          <button type="button" className="btn primary" disabled={!pushback.length} onClick={sendRisks}>Add pushback to the risk matrix</button>
          <p className="tk-help">{pushback.length ? `${pushback.length} case${pushback.length > 1 ? "s" : ""} of pushback from someone with influence 3 or more.` : "No strong pushback right now."} <a href="/toolkit/risk">Open the risk matrix →</a></p>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Where each person <span className="tip-wrap">stands<Tip term="alignment">From −100 to +100. Each person's stance counts in proportion to their influence. Above 25 is broad support; below 0 is more pushback than support.</Tip></span></span></h2>
      <p className="tk-help">Columns are the studio's top five. Tap a cell to change someone's stance.</p>
      <div className="sh-wrap">
        <table className="sh-matrix">
          <thead><tr><th scope="col">Stakeholder</th>{cols.map((c) => <th key={c.id} scope="col"><span>#{c.rank}</span>{c.name}</th>)}</tr></thead>
          <tbody>
            {s.people.map((p, i) => (
              <tr key={p.id}>
                <th scope="row"><b>{i + 1}. {p.name}</b><small>{quad(p)}</small></th>
                {cols.map((c) => { const v = p.st && c.id in p.st ? p.st[c.id] : null; return (
                  <td key={c.id}><button type="button" className="sh-cell" style={{ "--c": v == null ? "var(--border)" : SCOLOR[v] }} aria-label={`${p.name} on ${c.name}: ${v == null ? "no view" : SNAME[v]}. Tap to change.`} onClick={() => cycle(p, c.id)}>
                    <AnimatePresence mode="popLayout" initial={false}><motion.span key={String(v)} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.16 }}>{v == null ? "–" : SNAME[v]}</motion.span></AnimatePresence>
                  </button></td>); })}
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Alignment</th>{al.map((a, k) => (
            <td key={cols[k].id}><span className="sh-al"><b style={{ color: a == null ? "var(--muted)" : a < 0 ? "var(--bad)" : a >= 25 ? "var(--accent)" : "var(--text)" }}>{a == null ? "–" : (a > 0 ? "+" : "") + fmt(a)}</b>
              <span className="sh-bar"><motion.i initial={false} animate={{ width: Math.abs(a || 0) / 2 + "%", left: (a || 0) < 0 ? 50 - Math.abs(a) / 2 + "%" : "50%" }} transition={spring} style={{ background: (a || 0) < 0 ? "#b42318" : "var(--accent)" }} /></span></span></td>))}</tr></tfoot>
        </table>
      </div>

      <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">People</span></h2>
      <LayoutGroup>
        <ol className="kano-list">
          {s.people.map((p, i) => (
            <motion.li key={p.id} layout transition={spring} className={"kano-row" + (open === p.id ? " open" : "")}>
              <button type="button" className="kano-head sc-head sh" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                <span className="tk-idx">{i + 1}</span>
                <span className="kano-name">{p.name}<small>{p.role || "No role yet"}{shiftText(p) ? <> · <span style={{ color: SHIFT_COLOR[shift(p).label] }}>{shiftText(p)}</span></> : ""}</small></span>
                <span className="kano-bw"><small>Influence</small><b>{p.inf === "" ? "–" : p.inf}</b></span>
                <span className="kano-bw"><small>Interest</small><b>{p.int === "" ? "–" : p.int}</b></span>
                <span className="kano-cat" style={{ "--c": p.inf >= 3 && p.int >= 3 ? "var(--accent)" : "#8a9199" }}>{quad(p)}</span>
              </button>
              <AnimatePresence initial={false}>{open === p.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field label="Name or group"><Text label="Name" value={p.name} onChange={(v) => up(p.id, { name: v })} /></Field>
                  <Field label="Role"><Text label="Role" value={p.role} onChange={(v) => up(p.id, { role: v })} /></Field>
                  <Field label="Influence" hint="How much they can change the outcome"><Dots label="Influence" value={p.inf} onChange={(v) => up(p.id, { inf: v })} /></Field>
                  <Field label="Interest" hint="How much they care about it"><Dots label="Interest" value={p.int} onChange={(v) => up(p.id, { int: v })} /></Field>
                  <Field wide label="What moves them" hint="What they need to see to come on board"><Text label="What moves them" value={p.moves || ""} onChange={(v) => up(p.id, { moves: v })} /></Field>
                  <Field label="Overall stance at your last check" hint={shiftText(p) || "Compared with where they stand today"}><Sel label="Overall stance at your last check" value={p.prev === "" || p.prev == null ? "" : String(p.prev)} onChange={(v) => up(p.id, { prev: v === "" ? "" : +v })} opts={[["", "Not set"], ...STANCE.map(([v, n]) => [String(v), n])]} /></Field>
                  <Field label="Last checked on"><input type="date" className="tk-num" aria-label="Last checked on" value={p.prevOn || ""} onChange={(e) => up(p.id, { prevOn: e.target.value })} /></Field>
                  <button type="button" className="tk-remove" onClick={() => { setS((x) => ({ ...x, people: x.people.filter((y) => y.id !== p.id) })); setOpen(null); }}>Remove this person</button>
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

    </div>
  );
}

mount(App);
