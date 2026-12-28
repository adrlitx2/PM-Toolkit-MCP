// Story point estimator, planning poker style: each person picks a card for each item, wide splits
// and question marks get talked through, and the agreed sizes go back to the backlog and stories.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { uid, useSlice, useOther, updateOther } from "./lib/store.js";
import { spring, useToast, Text, Sel, Field, ExportMenu, mount, Tip, useChartW, Checks } from "./lib/ui.jsx";
import { reportHTML, legend, stats, table, esc, C } from "./lib/report.js";
import { STKEY, validST, SAMPLE as STSAMPLE } from "./lib/story-model.js";
import { BKEY, validB, SAMPLE as BSAMPLE, live } from "./lib/backlog-model.js";
import { EKEY, validE, SAMPLE, CARDS, MAX_SPRINT, analyze, cardLabel } from "./lib/estimate-model.js";
export { SAMPLE, analyze };

const TONE = { Agreed: "var(--accent)", "Talk it through": "var(--orange)", "Questions first": "var(--blue)", "Needs votes": "var(--muted)" };
const HEX = { Agreed: C.a, "Talk it through": C.o, "Questions first": C.b, "Needs votes": C.mute };
const VOTE_OPTS = [["", "No vote"], ...CARDS.map((c) => [String(c), cardLabel(c)]), ["?", "? Not sure"]];
const FINAL_OPTS = [["", "Not set"], ...CARDS.map((c) => [String(c), `${cardLabel(c)} ${+c === 1 ? "point" : "points"}`])];
const nm = (e, id) => e.people.find((p) => p.id === id)?.name || "Someone";

// One row per item on the card scale: a dot for each vote, a ring on the agreed size.
export function spreadSvg(a, e, P, W = 640) {
  const L = W < 500 ? 130 : 210, R = 16, rowH = 34, H = 34 + a.items.length * rowH;
  const x = (c) => L + (CARDS.indexOf(c) / (CARDS.length - 1)) * (W - L - R);
  const head = CARDS.map((c) => `<text x="${x(c)}" y="16" text-anchor="middle" style="font:600 11px sans-serif;fill:${P.text}">${cardLabel(c)}</text><line x1="${x(c)}" x2="${x(c)}" y1="24" y2="${H - 4}" style="stroke:${P.grid}"/>`).join("");
  const rows = a.items.map((it, i) => {
    const cy = 34 + i * rowH + rowH / 2, seen = {}, count = {};
    it.vals.forEach((v) => { count[v] = (count[v] || 0) + 1; });
    const dots = it.vals.map((v) => { const k = (seen[v] = (seen[v] || 0) + 1) - 1; return `<circle cx="${x(v) + (k - (count[v] - 1) / 2) * 9}" cy="${cy}" r="5" style="fill:${P[it.status] || P.text};opacity:.85"/>`; }).join("");
    const span = it.vals.length > 1 ? `<line x1="${x(it.lo)}" x2="${x(it.hi)}" y1="${cy}" y2="${cy}" style="stroke:${P[it.status] || P.text};stroke-width:3;opacity:.35"/>` : "";
    const ring = it.points !== "" ? `<circle cx="${x(it.points)}" cy="${cy}" r="10" style="fill:none;stroke:${P.ink};stroke-width:2"/>` : "";
    const t = String(it.title || "Untitled item");
    const k = W < 500 ? 17 : 30;
    return `<text x="0" y="${cy + 4}" style="font:12px sans-serif;fill:${P.ink}">${esc(t.length > k ? t.slice(0, k - 1).replace(/\s+\S*$/, "") + "…" : t)}</text>${span}${dots}${ring}`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Each item's votes on the card scale">${head}${rows}</svg>`;
}
const SITE = { text: "var(--muted)", grid: "var(--border)", ink: "var(--text)", ...TONE };
const PRINT = { text: C.mute, grid: C.line, ink: C.ink, ...HEX };

function markdown(e, a) {
  return [`# ${e.title}`, "", `Team: ${e.people.map((p) => p.name).join(", ")}. ${a.sized} of ${a.items.length} items sized, ${a.total} points in all.`, "",
    `| # | Item | ${e.people.map((p) => p.name).join(" | ")} | Size | Status |`, `|---|---|${e.people.map(() => "---").join("|")}|---|---|`,
    ...a.items.map((it, i) => `| ${i + 1} | ${it.title} | ${e.people.map((p) => it.votes[p.id] ?? "").join(" | ")} | ${it.points === "" ? "-" : it.points} | ${it.status}${it.big ? ", split it" : ""} |`), "",
    ...a.items.filter((it) => it.note).map((it) => `- **${it.title}:** ${it.note}`), ...(a.items.some((it) => it.note) ? [""] : []),
    ...a.checks.map(([n, ok, t]) => `- [${ok ? "x" : " "}] ${n}: ${t}`)].join("\n");
}
function csv(e, a) {
  const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  return [["item", ...e.people.map((p) => q(p.name)), "lowest", "highest", "suggested", "agreed", "size", "status", "note"],
    ...a.items.map((it) => [q(it.title), ...e.people.map((p) => q(it.votes[p.id] ?? "")), it.lo ?? "", it.hi ?? "", it.suggest, it.final, it.points, q(it.status), q(it.note)])].map((x) => x.join(",")).join("\n");
}
export function report(e, a = analyze(e)) {
  const n = (s) => a.items.filter((i) => i.status === s).length;
  const body = stats([["Items", String(a.items.length)], ["Sized", `${a.sized} of ${a.items.length}`, a.sized === a.items.length ? "good" : "warn"], ["Points", String(a.total)], ["To talk through", String(n("Talk it through") + n("Questions first")), n("Talk it through") + n("Questions first") ? "warn" : "good"]]) +
    `<h2>Where the votes landed</h2>${spreadSvg(a, e, PRINT)}` + legend([[C.a, "Agreed"], [C.o, "Talk it through"], [C.b, "Questions first"], [C.ink, "Ring: the size used"]]) +
    `<h2>Health checks</h2><ul>${a.checks.map(([nm2, ok, t]) => `<li><b style="color:${ok ? C.good : C.warn}">${ok ? "Pass" : "Fix"}</b> ${esc(nm2)}. ${esc(t)}.</li>`).join("")}</ul>` +
    `<h2>Every item</h2>` + table(["#", "Item", ...e.people.map((p) => p.name), "Size", "Status"], a.items.map((it, i) => [String(i + 1), esc(it.title), ...e.people.map((p) => esc(it.votes[p.id] ?? "")), it.points === "" ? "-" : String(it.points), `<span style="color:${HEX[it.status]}">${esc(it.status)}</span>${it.big ? ` <span style="color:${C.warn}">· split it</span>` : ""}`])) +
    (a.items.some((it) => it.note) ? `<h2>Notes from the discussion</h2><ul>${a.items.filter((it) => it.note).map((it) => `<li><b>${esc(it.title)}:</b> ${esc(it.note)}</li>`).join("")}</ul>` : "");
  const open = a.items.filter((i) => i.status !== "Agreed");
  return reportHTML({ title: e.title, kicker: "Story point estimates", body,
    summary: `${a.sized} of ${a.items.length} items have a size, ${a.total} points in all.${open.length ? ` ${open.length} still need${open.length === 1 ? "s" : ""} a conversation, starting with "${open[0].title}".` : " Every item is agreed."}` });
}

function Votes({ e, it, onVote }) {
  return <div className="es-votes">{e.people.map((p) => (
    <label key={p.id}><small>{p.name || "Someone"}</small><Sel label={`${p.name || "Someone"}'s vote on ${it.title || "this item"}`} value={it.votes[p.id] == null ? "" : String(it.votes[p.id])} opts={VOTE_OPTS} onChange={(v) => onVote(p.id, v === "" ? "" : v === "?" ? "?" : +v)} /></label>))}</div>;
}

function App() {
  const [e, setE] = useSlice(EKEY, SAMPLE, validE);
  const bl = useOther(BKEY, BSAMPLE, validB), st = useOther(STKEY, STSAMPLE, validST);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const a = useMemo(() => analyze(e), [e]);
  const cw = useChartW();
  const up = (id, patch) => setE((x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const vote = (id, pid, v) => setE((x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, votes: { ...i.votes, [pid]: v } } : i)) }));
  const addItem = () => { const id = uid(); setE((x) => ({ ...x, items: [...x.items, { id, title: "", votes: {}, final: "", note: "" }] })); setOpen(id); };
  const addPerson = () => setE((x) => ({ ...x, people: [...x.people, { id: uid(), name: `Person ${x.people.length + 1}` }] }));
  const dropPerson = (id) => setE((x) => ({ ...x, people: x.people.filter((p) => p.id !== id), items: x.items.map((i) => { const v = { ...i.votes }; delete v[id]; return { ...i, votes: v }; }) }));
  const pull = () => {
    const have = new Set(e.items.map((i) => i.blId).filter(Boolean));
    const add = live(bl, st).filter((r) => !have.has(r.id)).map((r) => ({ id: uid(), blId: r.id, title: r.title, votes: {}, final: "", note: "" }));
    setE((x) => ({ ...x, items: [...x.items, ...add] }));
    flash(add.length ? `Added ${add.length} backlog item${add.length > 1 ? "s" : ""} to size` : "Every backlog item is already here");
  };
  const send = () => {
    const sized = a.items.filter((i) => i.blId && i.points !== "");
    const byBl = new Map(bl.items.map((b) => [b.id, b]));
    const toStory = new Map(), toBl = new Map();
    for (const it of sized) { const b = byBl.get(it.blId); if (!b) continue; if (b.stId && st.items.some((s) => s.id === b.stId)) toStory.set(b.stId, it.points); else toBl.set(b.id, it.points); }
    if (toBl.size) updateOther(BKEY, BSAMPLE, (b) => ({ ...b, items: b.items.map((x) => (toBl.has(x.id) ? { ...x, pts: toBl.get(x.id) } : x)) }), validB);
    if (toStory.size) updateOther(STKEY, STSAMPLE, (s) => ({ ...s, items: s.items.map((x) => (toStory.has(x.id) ? { ...x, pts: toStory.get(x.id) } : x)) }), validST);
    const n = toBl.size + toStory.size;
    flash(n ? `Sent ${n} size${n > 1 ? "s" : ""} to the backlog${toStory.size ? " and its linked stories" : ""}` : "Nothing agreed is linked to the backlog yet");
  };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Title" value={e.title} onChange={(ev) => setE({ ...e, title: ev.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={pull}>Pull from the backlog</button>
          <button type="button" className="btn" onClick={addItem}>Add item</button>
          <ExportMenu flash={flash} name="story-points" report={() => report(e, a)} markdown={() => markdown(e, a)} csv={() => csv(e, a)}
            onReset={() => { if (confirm("Replace your estimates with the sample?")) setE(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where the votes <span className="tip-wrap">landed<Tip term="planning poker">Everyone picks a card for an item at the same time, so nobody anchors on the first number said out loud. Votes far apart usually mean people pictured different work, which is worth a two-minute talk.</Tip></span></span></h2>
          <div className="au-head">
            <div><b className="kpi-big">{a.total}</b><small>points sized, {a.sized} of {a.items.length} items</small></div>
            <div><b className="kpi-big" style={{ color: a.items.some((i) => i.status !== "Agreed") ? "var(--orange)" : "var(--accent)" }}>{a.items.filter((i) => i.status !== "Agreed").length}</b><small>to talk through</small></div>
          </div>
          <div className="vl-chart" dangerouslySetInnerHTML={{ __html: spreadSvg(a, e, SITE, cw) }} />
          <p className="tk-help au-keys">{Object.entries(TONE).slice(0, 3).map(([k, c]) => <span key={k}><i style={{ background: c }} />{k}</span>)}<span><i style={{ background: "transparent", border: "2px solid var(--text)" }} />Size used</span></p>
        </div>
        <div className="panel sc-side ps-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht"><span className="tip-wrap">Checks<Tip term="story points">A relative size: how much work, risk and unknowns an item holds next to the others, not hours. The cards skip numbers on purpose, since nobody can tell a 6 from a 7.</Tip></span></span></h2>
          <div className="pa-top"><div><b>{a.passed} of {a.checks.length} checks pass</b></div></div>
          <Checks list={a.checks} />
          <div className="ps-acts"><button type="button" className="btn primary" disabled={!a.items.some((i) => i.blId && i.points !== "")} onClick={send}>Send sizes to the backlog</button></div>
          <p className="tk-help">Agreed sizes update the backlog, and the user stories behind linked items. <a href="/toolkit/backlog">Open the backlog&nbsp;→</a></p>
        </div>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Items and <span className="tip-wrap">votes<Tip term="talk it through">When the lowest and highest votes are two or more cards apart, ask the lowest and highest voters what they pictured, then vote again or agree a size.</Tip></span></span></h2>
        <ol className="kano-list">
          <AnimatePresence initial={false}>
            {a.items.map((it) => (
              <motion.li key={it.id} className="kano-row lc-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
                <button type="button" className="lc-head-btn" aria-expanded={open === it.id} onClick={() => setOpen(open === it.id ? null : it.id)}>
                  <span className="kano-name">{it.title || "Untitled item"}<small>{it.count} vote{it.count === 1 ? "" : "s"}{it.vals.length > 1 ? ` · ${it.lo} to ${it.hi}` : ""}{it.unsure ? ` · ${it.unsure} not sure` : ""}{it.big ? ` · over ${MAX_SPRINT}, split it` : ""}</small></span>
                  <span className="kano-bw"><small>Size</small><b>{it.points === "" ? "–" : it.points}</b></span>
                  <span className="kano-cat" style={{ "--c": TONE[it.status] }}>{it.status}</span>
                </button>
                <AnimatePresence initial={false}>
                  {open === it.id && (
                    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
                      <div className="ex-form">
                        <Field wide label="Item"><Text label="Item" value={it.title} onChange={(x) => up(it.id, { title: x })} /></Field>
                        <div className="tk-field wide"><span>Votes</span><Votes e={e} it={it} onVote={(pid, v) => vote(it.id, pid, v)} /><small>Collect everyone's card first, then enter them all, so nobody anchors on the first number.</small></div>
                        <div className="tk-calc"><span>Lowest <b>{it.lo ?? "–"}</b></span><span>Highest <b>{it.hi ?? "–"}</b></span><span>Middle card <b>{it.suggest === "" ? "–" : it.suggest}</b></span></div>
                        {it.status === "Talk it through" && <p className="tk-help es-ask">Ask {nm(e, Object.keys(it.votes).find((k) => +it.votes[k] === it.lo))} and {nm(e, Object.keys(it.votes).find((k) => +it.votes[k] === it.hi))} what they pictured, then vote again or agree a size.</p>}
                        {it.status === "Questions first" && <p className="tk-help es-ask">{nm(e, Object.keys(it.votes).find((k) => it.votes[k] === "?"))} isn't sure what this involves. Answer that, or plan a short spike, before you size it.</p>}
                        <Field label="Agreed size" hint="Set it once the team agrees. Leave it to use the middle card when votes are close"><Sel label="Agreed size" value={it.final === "" ? "" : String(it.final)} opts={FINAL_OPTS} onChange={(v) => up(it.id, { final: v === "" ? "" : +v })} /></Field>
                        <Field wide label="What the team agreed" hint="Assumptions behind the size, so the next person knows"><Text label="What the team agreed" value={it.note} onChange={(x) => up(it.id, { note: x })} /></Field>
                        <button type="button" className="tk-remove" onClick={() => { setE((x) => ({ ...x, items: x.items.filter((y) => y.id !== it.id) })); setOpen(null); }}>Remove this item</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </div>

      <div className="panel sc-chart ex-edit">
        <h2 className="tk-h"><span className="tk-step">4</span><span className="tk-ht">Who <span className="tip-wrap">votes<Tip term="who votes">The people who'll do the work: engineers, QA and design. The product owner explains the item and answers questions, and usually doesn't vote.</Tip></span></span></h2>
        <ul className="es-people">
          {e.people.map((p) => (
            <li key={p.id}><Text label="Name or role" value={p.name} onChange={(x) => setE((s) => ({ ...s, people: s.people.map((q) => (q.id === p.id ? { ...q, name: x } : q)) }))} />
              <button type="button" className="tk-remove" disabled={e.people.length < 2} onClick={() => dropPerson(p.id)}>Remove</button></li>
          ))}
        </ul>
        <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={addPerson}>Add a person</button></div>
      </div>

      <details className="tk-how">
        <summary>How the numbers work</summary>
        <p>Each person picks a card from the usual planning poker deck: 0 if it's already done, ½ for a tiny change, then 1, 2, 3, 5, 8, 13, 20, 40 or 100 points, or ? when they can't size it yet. The gaps grow as the numbers grow, because bigger work is harder to size exactly, and a 100 means it's too big to size, so split it.</p>
        <p>When everyone's votes sit within one card of each other, the tool uses the card nearest the middle vote, rounding up on a tie. When the lowest and highest votes are two or more cards apart, or anyone votes ?, the item waits for a conversation and an agreed size.</p>
        <p>Anything over 13 points is flagged to split before it goes in a sprint. Sending sizes updates the backlog, and the user story behind each linked item, so the sprint forecast uses the agreed numbers.</p>
      </details>
    </div>
  );
}

mount(App);
