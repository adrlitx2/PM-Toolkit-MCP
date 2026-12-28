// Competitor matrix: weight what customers care about, score each rival 1 to 5, and see where you
// lead, where you trail, and which gaps are worth closing. Sends gaps to opportunity scoring.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Text, Sel, Field, Dots, Slider, ExportMenu, mount, Tip, useRankDeltas, Moved } from "./lib/ui.jsx";
import { reportHTML, bars, legend, stats, table, esc, C } from "./lib/report.js";
import { CKEY, validC, SAMPLE, rank, gaps, toNeed } from "./lib/competitor-model.js";
export { SAMPLE, rank, gaps };

const S_WORDS = ["", "Far behind", "Behind", "Average", "Strong", "Best in class"];
const VS_COLOR = { "You": "#2456c9", "Ahead of you": "#b8460b", "Behind you": "#0c7a6d", "Level": "#5b6168", "Rival": "#5b6168", "Needs data": "#5b6168" };
const KIND_COLOR = { Gap: "#b8460b", Strength: "#0c7a6d", Even: "#5b6168", "Needs data": "#5b6168" };

function CMap({ k }) {
  const W = 420, H = 330, P = 42, x = (v) => P + ((v - 1) / 4) * (W - 2 * P), y = (v) => H - P - ((v - 1) / 4) * (H - 2 * P);
  const cx = k.criteria.find((c) => c.id === k.x) || k.criteria[0], cy = k.criteria.find((c) => c.id === k.y) || k.criteria[1] || k.criteria[0];
  if (!cx || !cy) return <p className="tk-help">Add two criteria to see the map.</p>;
  const seen = {}; let rn = 0;
  const pts = k.players.map((p) => {
    const label = p.us ? "Us" : String(++rn);
    const a = +p.s?.[cx.id] || 1, b = +p.s?.[cy.id] || 1, key = a + "-" + b, n = (seen[key] = (seen[key] || 0) + 1) - 1;
    return { p, label, px: x(a) + n * 16, py: y(b) - n * 4 };
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tk-plot cm-map" role="img" aria-label={`${cy.name} against ${cx.name}`}>
      <rect className="q-win" x={x(3)} y={P} width={x(5) - x(3)} height={y(3) - P} rx="4" />
      <rect className="frame" x={P} y={P} width={W - 2 * P} height={H - 2 * P} />
      <line className="ax" x1={x(3)} y1={P} x2={x(3)} y2={H - P} /><line className="ax" x1={P} y1={y(3)} x2={W - P} y2={y(3)} />
      <text className="ql" x={W - P - 8} y={P + 18} textAnchor="end">Leads on both</text>
      <text className="al" x={W / 2} y={H - 10} textAnchor="middle">{cx.name} →</text>
      <text className="al" x="14" y={H / 2} textAnchor="middle" transform={`rotate(-90 14 ${H / 2})`}>{cy.name} →</text>
      {pts.map(({ p, label, px, py }) => (
        <motion.g key={p.id} initial={false} animate={{ x: px, y: py }} transition={spring}>
          <circle r={p.us ? 13 : 11} className={"cm-dot" + (p.us ? " us" : "")} />
          <text className="pn" textAnchor="middle" dy="4">{label}</text>
        </motion.g>
      ))}
    </svg>
  );
}

function markdown(k, rows, gs) {
  return [`# ${k.title}`, "", "| Rank | Company | Score out of 100 | Versus you |", "|---|---|---|---|",
    ...rows.map((r, i) => `| ${i + 1} | ${r.name} | ${fmt(r.score)} | ${r.vs} |`), "",
    "| Criterion | Weight | Us | Best rival | Gap |", "|---|---|---|---|---|",
    ...gs.map((g) => `| ${g.name} | ${fmt(g.share * 100)}% | ${g.mine} | ${g.best} (${g.top}) | ${g.kind} |`), "",
    "Each company is scored 1 to 5 on each criterion. The weighted average maps to 0 to 100."].join("\n");
}
function csv(k) {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  return [["company", ...k.criteria.map((c) => q(c.name))], ["weight", ...k.criteria.map((c) => c.w)],
    ...k.players.map((p) => [q(p.name), ...k.criteria.map((c) => p.s?.[c.id] || 1)])].map((x) => x.join(",")).join("\n");
}
export function report(k, rows = rank(k), gs = gaps(k)) {
  const us = rows.find((r) => r.us), pos = rows.findIndex((r) => r.us) + 1;
  const ahead = rows.filter((r) => r.vs === "Ahead of you"), top = gs.filter((g) => g.kind === "Gap"), str = gs.filter((g) => g.kind === "Strength");
  const grid = table(["Criterion", "Weight", ...k.players.map((p) => p.name)], k.criteria.map((c) => {
    const best = Math.max(...k.players.map((p) => +p.s?.[c.id] || 1));
    return [esc(c.name), `${fmt(((+c.w || 0) / (k.criteria.reduce((a, x) => a + (+x.w || 0), 0) || 1)) * 100)}%`,
      ...k.players.map((p) => { const v = +p.s?.[c.id] || 1; return v === best ? `<b style="color:${C.a}">${v}</b>` : String(v); })];
  }));
  const body = stats([["Your rank", us ? `${pos} of ${rows.length}` : "–", pos === 1 ? "good" : ""], ["Your score", us ? fmt(us.score) : "–"], ["Rivals ahead", String(ahead.length), ahead.length ? "warn" : "good"], ["Gaps to close", String(top.length), top.length ? "warn" : "good"]]) +
    `<h2>Weighted score</h2>` + bars(rows.map((r) => ({ label: r.name, sub: r.vs, value: r.score, parts: [{ v: r.score, c: r.us ? C.b : C.a3 }] })), { max: 100, label: "Weighted score out of 100" }) +
    legend([[C.b, "You"], [C.a3, "Rivals"]]) +
    `<h2>Gaps worth closing</h2>` + (top.length ? bars(top.map((g) => ({ label: g.name, sub: `You ${g.mine}, ${g.best} ${g.top}`, value: g.worth, parts: [{ v: g.worth, c: C.o }] })), { label: "Points of score at stake" }) +
    `<p><small>Points at stake is how much your overall score would rise if you matched the best rival on that criterion.</small></p>` : `<p>You match or beat the best rival on every criterion.</p>`) +
    `<h2>Every score</h2>${grid}<p><small>Scores run from 1 (far behind) to 5 (best in class). The best score on each row is highlighted.</small></p>`;
  return reportHTML({ title: k.title, kicker: "Competitor matrix", body,
    summary: !us ? "Mark one company as yours to compare against the rest." :
      `You rank ${pos} of ${rows.length} at ${fmt(us.score)} out of 100.` + (top.length ? ` The biggest gap is "${top[0].name}", where ${top[0].best} leads. Matching them there is worth ${fmt(top[0].worth, 1)} points.` : "") + (str.length ? ` Your clearest strength is "${str.sort((a, b) => a.gap - b.gap)[0].name}".` : "") });
}

function App() {
  const [k, setK] = useSlice(CKEY, SAMPLE, validC);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const rows = useMemo(() => rank(k), [k]);
  const gs = useMemo(() => gaps(k), [k]);
  const deltas = useRankDeltas(rows);
  const tw = k.criteria.reduce((a, c) => a + (+c.w || 0), 0) || 1;
  const upP = (id, patch) => setK((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const upC = (id, patch) => setK((s) => ({ ...s, criteria: s.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const setScore = (pid, cid, v) => setK((s) => ({ ...s, players: s.players.map((p) => (p.id === pid ? { ...p, s: { ...p.s, [cid]: v } } : p)) }));
  const axisOpts = k.criteria.map((c) => [c.id, c.name]);
  const top = gs.filter((g) => g.kind === "Gap");
  const send = () => {
    const maxW = Math.max(...k.criteria.map((c) => +c.w || 0));
    let add = 0, upd = 0;
    updateOther("opportunity", () => ({ title: "Customer needs from the competitor matrix", items: [] }), (o) => {
      const items = [...o.items];
      top.forEach((g) => {
        const need = toNeed(g, maxW), at = items.findIndex((it) => it.cmId === g.id);
        if (at >= 0) { items[at] = { ...items[at], ...need }; upd++; } else { items.push({ id: uid(), cmId: g.id, name: g.name, ...need }); add++; }
      });
      return { ...o, items };
    }, (v) => Array.isArray(v?.items));
    flash(add + upd ? `Sent ${add + upd} gap${add + upd > 1 ? "s" : ""} to opportunity scoring` : "No gaps to send");
  };
  const addRival = () => { const id = uid(); setK((s) => ({ ...s, players: [...s.players, { id, name: "New rival", note: "", s: Object.fromEntries(s.criteria.map((c) => [c.id, ""])) }] })); setOpen(id); };
  const addCrit = () => { const id = uid(); setK((s) => ({ ...s, criteria: [...s.criteria, { id, name: "New criterion", w: "" }], players: s.players.map((p) => ({ ...p, s: { ...p.s, [id]: "" } })) })); };

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Matrix title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={addRival}>Add rival</button>
          <button type="button" className="btn" onClick={addCrit}>Add criterion</button>
          <ExportMenu flash={flash} name="competitors" report={() => report(k, rows, gs)} markdown={() => markdown(k, rows, gs)} csv={() => csv(k)}
            onReset={() => { if (confirm("Replace your matrix with the sample?")) setK(SAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="sc-top">
        <div className="panel sc-chart">
          <h2 className="tk-h"><span className="tk-step">1</span><span className="tk-ht">Where everyone <span className="tip-wrap">sits<Tip term="map">Pick any two criteria. Each dot is a company placed by its 1 to 5 scores. The shaded corner is where a company leads on both.</Tip></span></span></h2>
          <div className="cm-axes">
            <Field label="Across"><Sel label="Across" value={k.x} onChange={(v) => setK({ ...k, x: v })} opts={axisOpts} /></Field>
            <Field label="Up"><Sel label="Up" value={k.y} onChange={(v) => setK({ ...k, y: v })} opts={axisOpts} /></Field>
          </div>
          <CMap k={k} />
          <ol className="cm-key">{k.players.filter((p) => !p.us).map((p, i) => <li key={p.id}><b>{i + 1}</b>{p.name}</li>)}</ol>
        </div>
        <div className="panel sc-side">
          <h2 className="tk-h"><span className="tk-step">2</span><span className="tk-ht">What customers <span className="tip-wrap">weigh<Tip term="weights">How much each criterion matters when a customer picks a company. Weights are shares of 100, so raising one lowers the rest's share.</Tip></span></span></h2>
          {k.criteria.map((c) => (
            <div key={c.id} className="cm-crit">
              <Slider label={c.name} value={+c.w || 0} onChange={(v) => upC(c.id, { w: v })} show={(v) => `${fmt((v / tw) * 100)}%`} />
            </div>
          ))}
          <details className="cm-edit-crit"><summary>Rename or remove criteria</summary>
            {k.criteria.map((c) => (
              <div key={c.id} className="cm-crit-row">
                <Text label="Criterion name" value={c.name} onChange={(v) => upC(c.id, { name: v })} />
                <button type="button" className="tk-remove" disabled={k.criteria.length < 3} onClick={() => setK((s) => ({ ...s, criteria: s.criteria.filter((x) => x.id !== c.id), x: s.x === c.id ? s.criteria.find((x) => x.id !== c.id)?.id : s.x, y: s.y === c.id ? s.criteria.find((x) => x.id !== c.id && x.id !== s.x)?.id : s.y }))}>Remove</button>
              </div>
            ))}
          </details>
        </div>
      </div>

      <h2 className="tk-h"><span className="tk-step">3</span><span className="tk-ht">Overall <span className="tip-wrap">standing<Tip term="weighted score">Each company's 1 to 5 scores, averaged by your weights and shown on 0 to 100. 100 means best in class on everything.</Tip></span></span></h2>
      <p className="tk-help">Open a company to score it on each criterion.</p>
      <LayoutGroup>
        <ol className="kano-list">
          {rows.map((r, n) => (
            <motion.li key={r.id} layout transition={spring} className={"kano-row" + (open === r.id ? " open" : "") + (r.us ? " cm-us" : "")}>
              <button type="button" className="kano-head sc-head cm" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="tk-idx">{n + 1}<Moved d={deltas[r.id]} t={deltas._t} /></span>
                <span className="kano-name">{r.name}<small>{r.note || (r.us ? "Your company" : "Rival")}</small></span>
                <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: r.us ? "var(--grad)" : "color-mix(in srgb, var(--accent) 45%, var(--surface-2))" }} animate={{ width: r.score + "%" }} transition={spring} /></span>
                <span className="kano-bw"><small>Score</small><b>{fmt(r.score)}</b></span>
                <span className="kano-cat" style={{ "--c": VS_COLOR[r.vs] }}>{r.vs}</span>
              </button>
              <AnimatePresence initial={false}>{open === r.id && (
                <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Field label="Company"><Text label="Company" value={r.name} onChange={(v) => upP(r.id, { name: v })} /></Field>
                  <Field label="One line on them"><Text label="One line on them" value={r.note} onChange={(v) => upP(r.id, { note: v })} /></Field>
                  {k.criteria.map((c) => (
                    <Field key={c.id} label={c.name} hint={S_WORDS[+r.s?.[c.id] || 1]}><Dots label={c.name} value={+r.s?.[c.id] || 1} onChange={(v) => setScore(r.id, c.id, v)} /></Field>
                  ))}
                  {!r.us && <button type="button" className="tk-remove" onClick={() => { setK((s) => ({ ...s, players: s.players.filter((x) => x.id !== r.id) })); setOpen(null); }}>Remove this rival</button>}
                </motion.div>)}
              </AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <h2 className="tk-h cm-gaps-h"><span className="tk-step">4</span><span className="tk-ht">Gaps worth <span className="tip-wrap">closing<Tip term="points at stake">How much your overall score would rise if you matched the best rival on that criterion. Bigger weight and bigger gap mean more points.</Tip></span></span></h2>
      <div className="panel cm-gaps">
        <ul>
          {gs.map((g) => (
            <li key={g.id}>
              <span className="cm-g-name">{g.name}<small>{g.kind === "Gap" ? `You ${g.mine}, ${g.best} ${g.top}` : g.kind === "Strength" ? `You ${g.mine}, best rival ${g.top}` : `Level at ${g.mine}`}</small></span>
              <span className="sc-meter" aria-hidden="true"><motion.i style={{ background: KIND_COLOR[g.kind] }} animate={{ width: Math.min(100, g.worth * 8) + "%" }} transition={spring} /></span>
              <span className="kano-bw"><small>At stake</small><b>{g.kind === "Gap" ? "+" + fmt(g.worth, 1) : "–"}</b></span>
              <span className="kano-cat" style={{ "--c": KIND_COLOR[g.kind] }}>{g.kind}</span>
            </li>
          ))}
        </ul>
        <div className="cm-send">
          <button type="button" className="btn primary" disabled={!top.length} onClick={send}>Send gaps to opportunity scoring</button>
          <p className="tk-help">Adds each gap as a customer need with a rough starting score, so you can check it with real customers. <a href="/toolkit/opportunity">Open opportunity scoring&nbsp;→</a></p>
        </div>
      </div>

      <details className="tk-how">
        <summary>How the matrix works</summary>
        <p>List what customers weigh when they choose, and give each a weight. Score every company, yours included, from 1 (far behind) to 5 (best in class) on each one. The weighted average becomes a score from 0 to 100.</p>
        <p>Sending a gap to opportunity scoring turns its weight into importance and your score into satisfaction. Treat those as a first guess and replace them with survey results when you have them.</p>
      </details>
    </div>
  );
}

mount(App);
