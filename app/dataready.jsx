// Data readiness and edge cases: is the data there, current and allowed, and how many examples will it take.
import React from "react";
import { uid, useOther, updateOther } from "./lib/store.js";
import { mountGuided, reportOf } from "./lib/guided.jsx";
import * as D from "./lib/dataready-model.js";
import { AKEY, SAMPLE as ASAMPLE, validA } from "./lib/aiuse-model.js";
export const SAMPLE = D.SAMPLE, analyze = D.analyze;
const M = { ...D, KEY: D.DKEY, valid: D.validD, NAME: "Data readiness", STEP1: "How ready each data source", STEP1_TIP: ["is", "Coverage, freshness, sensitivity and odd cases, scored 0 to 100. Cold-start risk follows coverage."] };
export const report = (s, a = D.analyze(s)) => reportOf(M, s, a);
function Picker({ s, setS, a, flash }) {
  const ai = useOther(AKEY, ASAMPLE, validA);
  const pull = () => {
    const have = new Set(s.items.map((x) => x.aiId).filter(Boolean));
    const add = ai.items.filter((i) => !have.has(i.id)).map((i) => ({ id: uid(), aiId: i.id, name: `Data for: ${i.name}`, data_coverage: "", data_freshness: "", privacy_sensitivity: "", edge_case_frequency: "" }));
    setS((v) => ({ ...v, items: [...v.items, ...add] }));
    flash(add.length ? `Added ${add.length} from the AI use-case picker` : "Every use case from the picker is already here");
  };
  const send = () => {
    const by = Object.fromEntries(a.rows.filter((r) => r.aiId && r.ready).map((r) => [r.aiId, D.toPickerRating(r.score)]));
    let n = 0;
    updateOther(AKEY, ASAMPLE, (v) => ({ ...v, items: v.items.map((i) => (by[i.id] ? (n++, { ...i, data: by[i.id] }) : i)) }), validA);
    flash(n ? `Set "Data is ready" on ${n} use case${n > 1 ? "s" : ""} in the picker` : "Pull use cases from the picker and answer the questions first");
  };
  return <><button type="button" className="btn" onClick={pull}>Pull from the AI use-case picker</button><button type="button" className="btn" onClick={send}>Send readiness to the picker</button></>;
}
mountGuided(M, { top: (c) => <Picker {...c} /> });
