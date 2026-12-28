// AI capability and fit: which approach a problem needs, from rules in code up to an agent.
import React from "react";
import { uid, useOther } from "./lib/store.js";
import { mountGuided, reportOf } from "./lib/guided.jsx";
import * as F from "./lib/aifit-model.js";
import { AKEY, SAMPLE as ASAMPLE, validA } from "./lib/aiuse-model.js";
export const SAMPLE = F.SAMPLE, analyze = F.analyze;
const M = { ...F, KEY: F.FKEY, valid: F.validF, NAME: "AI capability and fit", STEP1: "Which approach each problem", STEP1_TIP: ["needs", "The simplest thing that fits: rules in code when the task is clear, classic machine learning when there are enough marked examples, generative AI for judgment on text, and an agent only for open-ended work across tools."] };
export const report = (s, a = F.analyze(s)) => reportOf(M, s, a);
function Pull({ s, setS, flash }) {
  const ai = useOther(AKEY, ASAMPLE, validA);
  const pull = () => {
    const have = new Set(s.items.map((x) => x.aiId).filter(Boolean));
    const add = ai.items.filter((i) => !have.has(i.id)).map((i) => ({ id: uid(), aiId: i.id, name: i.name, ambiguity: "", error_tolerance: +i.safe || "", context_complexity: "", action_autonomy: "", data_volume: "", planned: "" }));
    setS((v) => ({ ...v, items: [...v.items, ...add] }));
    flash(add.length ? `Added ${add.length} from the AI use-case picker, with room for error from its "Mistakes are cheap" rating` : "Every use case from the picker is already here");
  };
  return <button type="button" className="btn" onClick={pull}>Pull from the AI use-case picker</button>;
}
mountGuided(M, { top: (c) => <Pull {...c} /> });
