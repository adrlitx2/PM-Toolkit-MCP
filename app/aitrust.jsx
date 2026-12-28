// AI UX trust audit: six patterns that help people trust an AI screen the right amount.
import React from "react";
import { uid, updateOther } from "./lib/store.js";
import { mountGuided, reportOf } from "./lib/guided.jsx";
import * as T from "./lib/aitrust-model.js";
import { BKEY, SAMPLE as BSAMPLE, validB } from "./lib/backlog-model.js";
export const SAMPLE = T.SAMPLE, analyze = T.analyze;
const M = { ...T, KEY: T.TKEY, valid: T.validT, NAME: "AI UX trust audit", STEP1: "How well each screen earns", STEP1_TIP: ["trust", "Six patterns, each there or not: says it's AI, a way out, edit or undo, sources, how sure it is, and a way to give feedback."] };
export const report = (s, a = T.analyze(s)) => reportOf(M, s, a);
function ToBacklog({ a, flash }) {
  const send = () => {
    let n = 0;
    updateOther(BKEY, BSAMPLE, (v) => {
      const have = new Set(v.items.map((i) => i.trustKey).filter(Boolean)), add = [];
      for (const r of a.rows.filter((x) => x.ready)) for (const p of T.PATTERNS.filter((p) => +r[p.id] !== 1)) {
        const key = `${r.id}:${p.id}`; if (have.has(key)) continue;
        add.push({ id: uid(), trustKey: key, type: "Improvement", title: `${p.fix.replace(/\.$/, "")} (${r.name})`, pts: "", pri: "Should", value: "", ready: false }); n++;
      }
      return { ...v, items: [...v.items, ...add] };
    }, validB);
    flash(n ? `Added ${n} gap${n > 1 ? "s" : ""} to the backlog` : "Every gap is already in the backlog");
  };
  return <button type="button" className="btn" onClick={send}>Send the gaps to the backlog</button>;
}
mountGuided(M, { top: (c) => <ToBacklog {...c} /> });
