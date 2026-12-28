// AI unit economics: cost per run in tokens and human review, the monthly bill and what's left of the value.
import React, { useState } from "react";
import { useOther, updateOther } from "./lib/store.js";
import { Sel } from "./lib/ui.jsx";
import { mountGuided, reportOf } from "./lib/guided.jsx";
import * as U from "./lib/aicost-model.js";
import { ROIKEY, SAMPLE as RSAMPLE, validROI } from "./lib/roi-model.js";
export const SAMPLE = U.SAMPLE, analyze = U.analyze;
const M = { ...U, KEY: U.CKEY, valid: U.validC, NAME: "AI unit economics", STEP1: "What each feature costs to", STEP1_TIP: ["run", "Tokens in and out, less any cache discount, plus human reviews, at your volume. The bar shows how much of the value is left after the AI cost."],
  headline: (a) => { const d = a.rows.filter((r) => r.ready); return d.length ? [["AI cost a month", "$" + Math.round(d.reduce((x, r) => x + r.cogs, 0)).toLocaleString("en-US")], ["Net a month", "$" + Math.round(d.reduce((x, r) => x + r.net, 0)).toLocaleString("en-US"), d.some((r) => r.net < 0) ? "warn" : "good"]] : []; } };
export const report = (s, a = U.analyze(s)) => reportOf(M, s, a);
function ToRoi({ r, flash }) {
  const roi = useOther(ROIKEY, RSAMPLE, validROI);
  const [pick, setPick] = useState(roi.items.find((i) => i.name === r.name)?.id || roi.items[0]?.id || "");
  if (!r.ready) return null;
  const send = () => { let name = ""; updateOther(ROIKEY, RSAMPLE, (v) => ({ ...v, items: v.items.map((i) => (i.id === pick ? ((name = i.name), { ...i, run: Math.round(r.cogs) }) : i)) }), validROI); flash(name ? `Set ${name}'s running cost to $${Math.round(r.cogs).toLocaleString("en-US")} a month in Feature ROI` : "Pick a feature first"); };
  return <div className="gd-send"><Sel label="Feature in Feature ROI" value={pick} opts={roi.items.map((i) => [i.id, i.name])} onChange={setPick} /><button type="button" className="btn" onClick={send}>Send the monthly AI cost to Feature ROI</button></div>;
}
mountGuided(M, { row: (c, r) => <ToRoi r={r} flash={c.flash} /> });
