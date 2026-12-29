// KPI dashboard: each metric has a baseline, a target and a time window. Status comes from pace,
// not just distance to target, so a metric halfway there with half the time gone reads as on track.
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { uid, useSlice, updateOther } from "./lib/store.js";
import { spring, fmt, useToast, Num, Sel, Text, Field, Dots, ExportMenu, mount, Tip, Count, Gauge } from "./lib/ui.jsx";
import { reportHTML, ring, spark, meter, stats, esc, C } from "./lib/report.js";
import { KKEY, KSAMPLE, validK, status, overall, USAMPLE, USAGE_DEF, parseUsage, usageOf } from "./lib/kpi-model.js";
import { RKEY, validRT, SAMPLE as RSAMPLE, FORMATS } from "./lib/retro-model.js";
const TREND = { Growing: "good", Steady: "muted", Falling: "warn", New: "good", None: "bad" };
const pct = (v) => (v == null ? "new" : `${v >= 0 ? "+" : ""}${fmt(v)}%`);
function usageMd(k) {
  const u = usageOf(k.usage); if (!u.features.length) return [];
  return ["", "## Feature usage", "", `Last ${u.per} days to ${u.last}: ${u.total.toLocaleString("en-US")} uses, ${pct(u.prevTotal ? ((u.total - u.prevTotal) / u.prevTotal) * 100 : null)} on the ${u.per} days before.`, "",
    "| Feature | Uses | Share | Change | Trend |", "|---|---|---|---|---|", ...u.features.map((f) => `| ${f.name}${f.barely ? " (barely used)" : ""} | ${f.now} | ${fmt(f.share, 1)}% | ${pct(f.change)} | ${f.trend} |`),
    ...(u.barely.length ? ["", `Barely used (under ${u.floor}% of uses): ${u.barely.map((f) => f.name).join(", ")}. Improve, explain or cut each one.`] : [])];
}
function usageHtml(k) {
  const u = usageOf(k.usage); if (!u.features.length) return "";
  const col = { Growing: C.good, Steady: C.mute, Falling: C.warn, New: C.good, None: C.bad };
  return `<h2>Feature usage</h2><p><small>Last ${u.per} days to ${esc(u.last)}: <b>${u.total.toLocaleString("en-US")}</b> uses, ${esc(pct(u.prevTotal ? ((u.total - u.prevTotal) / u.prevTotal) * 100 : null))} on the ${u.per} days before. Share is each feature's part of all uses.</small></p>` +
    u.features.map((f) => `<div class="row"><div><b>${esc(f.name)}</b> <span class="tag" style="color:${f.barely ? C.bad : col[f.trend]}">${f.barely ? "Barely used" : esc(f.trend)}</span><br><small>${f.now.toLocaleString("en-US")} uses · ${fmt(f.share, 1)}% of all · ${esc(pct(f.change))}</small><br>${meter(f.share, { color: f.barely ? C.bad : C.b })}</div>${spark(f.spark, { color: f.barely ? C.bad : col[f.trend] })}</div>`).join("") +
    (u.barely.length ? `<p><small>Under ${u.floor}% of uses: ${esc(u.barely.map((f) => f.name).join(", "))}. Each one is worth a call: improve it, explain it better, or cut it.</small></p>` : "");
}

const TONE = { "Hit": "good", "On track": "good", "At risk": "warn", "Off track": "bad", "No dates": "muted", "Not started": "muted", "Needs data": "muted" };

function Spark({ m }) {
  const pts = [...(m.history || []).filter((x) => x !== "" && Number.isFinite(+x)).map(Number)];
  if (pts.length < 2) return <svg className="kpi-spark" viewBox="0 0 120 36" aria-hidden="true" />;
  const all = [...pts, +m.target, +m.baseline];
  const lo = Math.min(...all), hi = Math.max(...all), r = hi - lo || 1;
  const x = (i) => 4 + (i / (pts.length - 1)) * 112, y = (v) => 32 - ((v - lo) / r) * 28;
  return (
    <svg className="kpi-spark" viewBox="0 0 120 36" role="img" aria-label={`${m.name}: last ${pts.length} readings, target ${m.target}`}>
      <line x1="4" x2="116" y1={y(+m.target)} y2={y(+m.target)} className="tgt" />
      <motion.polyline fill="none" initial={false} animate={{ points: pts.map((v, i) => `${x(i)},${y(v)}`).join(" ") }} transition={spring} className="ln" />
      <circle cx={x(pts.length - 1)} cy={y(pts[pts.length - 1])} r="3" className="end" />
    </svg>
  );
}

function markdown(k) {
  const rows = k.metrics.map((m) => { const s = status(m); return `| ${m.north ? "★ " : ""}${m.name} | ${m.baseline} | ${m.current} | ${m.target} | ${fmt(s.progress * 100)}% | ${s.state} | ${m.owner || ""} |`; });
  return [`# ${k.title}`, "", `Overall health: ${fmt(overall(k.metrics))} of 100 (weighted).`, "",
    "| Metric | Baseline | Now | Target | Progress | Status | Owner |", "|---|---|---|---|---|---|---|", ...rows, ...usageMd(k)].join("\n");
}
export function report(k) {
  const col = { "Hit": C.good, "On track": C.good, "At risk": C.warn, "Off track": C.bad, "No dates": C.mute, "Not started": C.mute, "Needs data": C.mute };
  const rows = k.metrics.map((m) => ({ m, s: status(m) })).sort((a, b) => (Number.isNaN(b.s.health) - Number.isNaN(a.s.health)) || a.s.health - b.s.health);
  const ns = k.metrics.find((m) => m.north);
  const h = overall(k.metrics);
  const judged = rows.some((r) => !Number.isNaN(r.s.health));
  // Same rule as the page: only metrics with a pace count, and the rest are named, with why.
  const counted = rows.filter((r) => !Number.isNaN(r.s.health)).length;
  const leftOut = rows.filter((r) => Number.isNaN(r.s.health)).map((r) => `${esc(r.m.name || "an unnamed metric")} (${r.s.state.toLowerCase()})`).join(", ");
  const count = (st) => rows.filter((r) => r.s.state === st).length;
  const nsb = ns ? (() => { const s = status(ns); return `<div class="col"><small>North Star</small><h3 style="font-size:20px">${esc(ns.name)}</h3><p style="margin:4px 0"><b style="font:600 30px 'Space Grotesk'">${fmt(ns.current, 1)}</b> <small>now, target ${fmt(ns.target, 1)} ${esc(ns.unit || "")}</small></p>${spark(ns.history || [], { target: +ns.target, w: 300, h: 60 })}<p style="margin:6px 0 0;color:${col[s.state]};font:500 13px 'DM Mono'">${s.state}</p></div>`; })() : "";
  const body = `<div class="split">${judged ? ring(h, { label: "Overall health", color: h >= 80 ? C.good : h >= 60 ? C.warn : C.bad }) : ""}<div>${stats([["Off track", String(count("Off track")), "bad"], ["At risk", String(count("At risk")), "warn"], ["On track or hit", String(count("On track") + count("Hit")), "good"]])}<p><small>Health is the weighted pace across ${counted} metric${counted === 1 ? "" : "s"}${leftOut ? `, not counting ${leftOut}` : ""}. 100 means every metric is at or ahead of where it should be by now.</small></p></div></div>` +
    (nsb ? `<h2>North Star</h2>${nsb}` : "") +
    `<h2>Every metric, worst first</h2><p><small>The bar is progress from baseline to target. The tick is how much of the time window has gone.</small></p>` +
    rows.map(({ m, s }) => `<div class="row"><div><b>${esc(m.name)}</b> <span class="tag" style="color:${col[s.state]}">${s.state}</span><br><small>${fmt(m.baseline, 1)} → <b>${fmt(m.current, 1)}</b> of ${fmt(m.target, 1)} ${esc(m.unit || "")}${m.owner ? ` · ${esc(m.owner)}` : ""}${m.due ? ` · due ${esc(m.due)}` : ""}</small><br>${meter(s.progress * 100, { mark: s.elapsed != null ? s.elapsed * 100 : null, color: col[s.state] })}</div>${spark(m.history || [], { target: +m.target, color: col[s.state] })}</div>`).join("") + usageHtml(k);
  return reportHTML({ title: k.title, kicker: "KPI status report", summary: !rows.length ? "No metrics yet. Add one to see its health." : `${judged ? `Overall health is ${fmt(h)} out of 100.` : "No metric can be judged yet."}${count("Off track") ? ` ${count("Off track")} metric${count("Off track") > 1 ? "s are" : " is"} off track: ${rows.filter((r) => r.s.state === "Off track").map((r) => r.m.name).join(", ")}.` : judged ? count("At risk") ? ` Nothing is off track, and ${count("At risk")} ${count("At risk") > 1 ? "are" : "is"} at risk.` : count("No dates") ? "" : " Nothing is off track." : ""}${count("No dates") ? ` ${count("No dates")} ${count("No dates") > 1 ? "have" : "has"} no dates, so ${count("No dates") > 1 ? "their" : "its"} pace can't be judged.` : ""}${count("Not started") ? ` ${count("Not started")} ${count("Not started") > 1 ? "haven't" : "hasn't"} started yet.` : ""}`, body });
}
function csv(k) {
  const head = ["metric", "unit", "direction", "baseline", "current", "target", "start", "due", "owner", "weight", "progress_pct", "status"];
  return [head, ...k.metrics.map((m) => { const s = status(m); return [`"${m.name.replace(/"/g, '""')}"`, m.unit, m.dir, m.baseline, m.current, m.target, m.start, m.due, `"${(m.owner || "").replace(/"/g, '""')}"`, m.weight, fmt(s.progress * 100, 1), s.state]; })]
    .map((r) => r.join(",")).join("\n");
}

function Editor({ m, up, remove }) {
  const [hist, setHist] = useState((m.history || []).join(", "));
  return (
    <motion.div className="tk-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
      <Field wide label="Name"><Text value={m.name} onChange={(v) => up({ name: v })} label="Name" /></Field>
      <Field label="Baseline"><Num label="Baseline" value={m.baseline} onChange={(v) => up({ baseline: v })} /></Field>
      <Field label="Target"><Num label="Target" value={m.target} onChange={(v) => up({ target: v, dir: +v >= +m.baseline ? "up" : "down" })} /></Field>
      <Field label="Now" hint="Updating this also adds it to the history"><Num label="Current" value={m.current} onChange={(v) => up({ current: v })} /></Field>
      <Field label="Unit"><Text value={m.unit} onChange={(v) => up({ unit: v })} label="Unit" /></Field>
      <Field label="Start"><input className="tk-text" type="date" value={m.start || ""} onChange={(e) => up({ start: e.target.value })} /></Field>
      <Field label="Due"><input className="tk-text" type="date" value={m.due || ""} onChange={(e) => up({ due: e.target.value })} /></Field>
      <Field label="Owner"><Text value={m.owner} onChange={(v) => up({ owner: v })} label="Owner" /></Field>
      <div className="tk-field"><span>Weight in overall health</span><Dots label="Weight" value={m.weight === "" ? 0 : +m.weight || 1} onChange={(v) => up({ weight: v })} /></div>
      <Field wide label="History, oldest first" hint="Comma separated readings, used for the trend line">
        <input className="tk-text" value={hist} onChange={(e) => setHist(e.target.value)} onBlur={() => up({ history: hist.split(/[,\s]+/).filter(Boolean).map(Number).filter(Number.isFinite) })} />
      </Field>
      <label className="tk-check wide"><input type="checkbox" checked={!!m.north} onChange={(e) => up({ north: e.target.checked })} /> This is the North Star metric</label>
      <button type="button" className="tk-remove" onClick={remove}>Remove this metric</button>
    </motion.div>
  );
}

function Bars({ v, bad }) {
  const hi = Math.max(1, ...v);
  return <svg className="ku-spark" viewBox={`0 0 ${v.length * 6} 28`} preserveAspectRatio="none" aria-hidden="true">{v.map((x, i) => <rect key={i} x={i * 6 + 1} width="4" y={28 - Math.max(1, (x / hi) * 26)} height={Math.max(1, (x / hi) * 26)} className={bad ? "bad" : ""} />)}</svg>;
}
function Usage({ k, setK, flash }) {
  const raw = k.usage || USAMPLE();
  const u = useMemo(() => usageOf(raw), [raw]);
  const [paste, setPaste] = useState("");
  const setU = (patch) => setK((s) => ({ ...s, usage: { ...USAGE_DEF(), ...(s.usage || USAMPLE()), ...patch } }));
  const load = (replace) => { const p = parseUsage(paste); if (!p.rows.length) return flash("No rows found. Use one line per feature and day: date, feature, count");
    setU({ rows: replace ? p.rows : [...(raw.rows || []), ...p.rows] }); setPaste(""); flash(`Added ${p.rows.length} row${p.rows.length > 1 ? "s" : ""}${p.bad.length ? `, skipped ${p.bad.length} line${p.bad.length > 1 ? "s" : ""} it couldn't read` : ""}`); };
  const toRetro = () => {
    let n = 0;
    updateOther(RKEY, RSAMPLE, (r) => { const col = (FORMATS[r.format] || FORMATS.wwi).fix[0];
      for (const f of u.barely) { const from = "usage:" + f.name; if (r.notes.some((x) => x.from === from)) continue;
        r.notes.push({ id: uid(), col, text: `${f.name} is barely used (${fmt(f.share, 1)}% of uses in the last ${u.per} days). Improve it, explain it, or cut it?`, votes: 0, from }); n++; }
      return r; }, validRT);
    flash(n ? `Sent ${n} barely used feature${n > 1 ? "s" : ""} to the retro` : "The retro already has these");
  };
  const change = u.prevTotal ? ((u.total - u.prevTotal) / u.prevTotal) * 100 : null;
  return (
    <div className="panel ku">
      <h2 className="tk-h"><span className="tk-ht">Feature <span className="tip-wrap">usage<Tip term="feature usage">How often each feature gets used, from your product's own counts. It shows what people rely on, what's growing, and what almost nobody touches, so you can improve it, explain it better or cut it.</Tip></span></span></h2>
      {u.features.length ? <>
        <p className="ku-sum"><b>{u.total.toLocaleString("en-US")}</b> uses in the last {u.per} days{u.last ? ` to ${u.last}` : ""}, <span className={change == null ? "" : change >= 0 ? "good" : "warn"}>{pct(change)}</span> on the {u.per} days before. {u.barely.length ? `${u.barely.length} barely used.` : "Nothing is barely used."}</p>
        <ol className="ku-list">{u.features.map((f) => (
          <li key={f.name} className={f.barely ? "barely" : ""}>
            <span className="ku-name">{f.name}<small>{f.now.toLocaleString("en-US")} uses · {fmt(f.share, 1)}% of all</small></span>
            <Bars v={f.spark} bad={f.barely} />
            <span className="ku-chg">{pct(f.change)}</span>
            <span className={"kpi-state " + (f.barely ? "bad" : TREND[f.trend])}>{f.barely ? "Barely used" : f.trend}</span>
          </li>))}</ol>
        {u.barely.length > 0 && <div className="dl-adds"><button type="button" className="btn ghost dl-btn" onClick={toRetro}>Send barely used features to the retro</button></div>}
      </> : <p className="tk-help">No usage yet. Paste your counts below.</p>}
      <div className="ku-set">
        <Field label="Days per period" hint="Compared with the period before"><Num label="Days per period" value={raw.period ?? 7} min={1} max={90} onChange={(v) => setU({ period: v })} /></Field>
        <Field label="Barely used below" hint="Percent of all uses"><Num label="Barely used below" value={raw.floor ?? 3} min={0} max={50} onChange={(v) => setU({ floor: v })} /></Field>
        <Field wide label="Paste usage counts" hint="One line per feature and day: date (YYYY-MM-DD), feature, count. A CSV export or rows copied from a spreadsheet both work">
          <Text area rows={4} label="Paste usage counts" placeholder={"2026-12-21, Instant quote, 152\n2026-12-21, Photo quote, 71"} value={paste} onChange={setPaste} />
        </Field>
        <div className="dl-adds">
          <button type="button" className="btn dl-btn" onClick={() => load(true)} disabled={!paste.trim()}>Replace with pasted counts</button>
          <button type="button" className="btn ghost dl-btn" onClick={() => load(false)} disabled={!paste.trim()}>Add to current counts</button>
          <button type="button" className="tk-remove" onClick={() => { if (confirm("Clear all usage counts?")) setU({ rows: [] }); }}>Clear counts</button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [k, setK] = useSlice(KKEY, KSAMPLE, validK);
  const [open, setOpen] = useState(null);
  const [flash, toast] = useToast();
  const up = (id, patch) => setK((s) => ({ ...s, metrics: s.metrics.map((m) => {
    if (m.id !== id) return m;
    const n = { ...m, ...patch };
    if ("current" in patch && patch.current !== "" && Number.isFinite(+patch.current)) {
      const h = [...(m.history || [])]; if (h.length && h[h.length - 1] === m.current) h[h.length - 1] = +patch.current; else h.push(+patch.current); n.history = h.slice(-24);
    }
    return n;
  }).map((m) => (patch.north && m.id !== id ? { ...m, north: false } : m)) }));
  const rows = useMemo(() => k.metrics.map((m) => ({ ...m, s: status(m) })), [k]);
  const order = { "Needs data": 0, "Off track": 1, "At risk": 2, "No dates": 3, "Not started": 3.5, "On track": 4, "Hit": 5 };
  const sorted = [...rows].sort((a, b) => (b.north - a.north) || (order[a.s.state] - order[b.s.state]));
  const north = rows.find((m) => m.north);
  const health = overall(k.metrics);
  const counts = rows.reduce((a, m) => ((a[m.s.state] = (a[m.s.state] || 0) + 1), a), {});

  return (
    <div className="tk">
      <div className="tk-bar">
        <input className="tk-scenario" aria-label="Dashboard title" value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} />
        <div className="tk-actions">
          <button type="button" className="btn" onClick={() => { const id = uid(); setK((s) => ({ ...s, metrics: [...s.metrics, { id, name: "New metric", unit: "", dir: "up", baseline: "", target: "", current: "", start: new Date().toISOString().slice(0, 10), due: "", owner: "", history: [], weight: "", north: false, source: "" }] })); setOpen(id); }}>Add metric</button>
          <ExportMenu flash={flash} name="kpis" report={() => report(k)} markdown={() => markdown(k)} csv={() => csv(k)}
            onReset={() => { if (confirm("Replace your metrics with the sample?")) setK(KSAMPLE()); }} />
        </div>
      </div>
      {toast}

      <div className="kpi-top">
        {north && <div className="kpi-north">
          <small>North <span className="tip-wrap">Star<Tip term="North Star">The one metric that best shows customers are getting value.</Tip></span></small>
          <h2>{north.name}</h2>
          <p><Count className="kpi-big" value={north.current} d={1} /><span>{north.unit} now, target {fmt(north.target, 1)}{north.unit ? " " + north.unit : ""}</span></p>
          <Spark m={north} />
          <span className={"kpi-state " + TONE[north.s.state]}>{north.s.state}</span>
        </div>}
        <div className="kpi-health">
          <small>Overall <span className="tip-wrap">health<Tip term="overall health">The weighted average of each metric's pace toward its target by its deadline. 100 means everything is on pace.</Tip></span></small>
          <div className="kpi-gauge"><Gauge value={health} tone={health >= 85 ? "good" : health >= 60 ? "warn" : "bad"} label="Overall health" />{rows.some((m) => !Number.isNaN(m.s.health)) ? <Count className={"kpi-big " + (health >= 85 ? "good" : health >= 60 ? "warn" : "bad")} value={health} /> : <span className="kpi-big">–</span>}</div>
          {(() => { const out = rows.filter((m) => Number.isNaN(m.s.health)), n = rows.length - out.length;
            // Only metrics with a pace count toward health; the ones left out are named, with why.
            return <p className="tk-help">Weighted pace across {n} metric{n === 1 ? "" : "s"}{out.length ? `, not counting ${out.map((m) => `${m.name || "an unnamed metric"} (${m.s.state.toLowerCase()})`).join(", ")}` : ""}. 100 means every metric is at or ahead of where it should be by now.</p>; })()}
          <p className="kpi-counts">{["Off track", "At risk", "On track", "Hit", "No dates", "Not started"].filter((s) => counts[s]).map((s) => <span key={s} className={"kpi-state " + TONE[s]}>{counts[s]} {s.toLowerCase()}</span>)}</p>
        </div>
      </div>

      <h2 className="tk-h kpi-h">Every metric, worst first</h2>
      <LayoutGroup>
        <ol className="kpi-list">
          {sorted.map((m) => (
            <motion.li key={m.id} layout transition={spring} className={"kpi-row" + (open === m.id ? " open" : "")}>
              <button type="button" className="kpi-head" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
                <span className="kpi-name"><span>{m.north && <span className="star" aria-label="North Star">★ </span>}{m.name}</span><small>{m.owner}{m.source ? ` · from ${m.source}` : ""}</small></span>
                <Spark m={m} />
                <span className="kpi-nums"><b>{fmt(m.current, 1)}{m.unit === "%" ? "%" : ""}</b><small>target {fmt(m.target, 1)}{m.unit === "%" ? "%" : m.unit ? " " + m.unit : ""}</small></span>
                <span className="kpi-prog" title={`${fmt(m.s.progress * 100)}% of the way, ${m.s.elapsed == null ? "no dates set" : fmt(m.s.elapsed * 100) + "% of the time gone"}`}>
                  <motion.span initial={{ width: 0 }} animate={{ width: Math.max(0, Math.min(100, (m.s.progress * 100) || 0)) + "%" }} transition={spring} />
                  {m.s.elapsed != null && <i style={{ left: m.s.elapsed * 100 + "%" }} />}
                </span>
                <span className={"kpi-state " + TONE[m.s.state]}>{m.s.state}</span>
              </button>
              <AnimatePresence initial={false}>{open === m.id && <Editor m={m} up={(p) => up(m.id, p)} remove={() => { setK((s) => ({ ...s, metrics: s.metrics.filter((x) => x.id !== m.id) })); setOpen(null); }} />}</AnimatePresence>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>

      <Usage k={k} setK={setK} flash={flash} />

    </div>
  );
}

mount(App);
