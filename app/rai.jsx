// Responsible AI audit: five controls and a pass bar that rises with what the product touches. It can stand as a
// gate on the launch checklist.
import React from "react";
import { mountGuided, reportOf } from "./lib/guided.jsx";
import * as G from "./lib/rai-model.js";
export const SAMPLE = G.SAMPLE, analyze = G.analyze;
const M = { ...G, KEY: G.RKEY, valid: G.validRA, NAME: "Responsible AI audit", STEP1: "Which features can", STEP1_TIP: ["launch", "Each control counts 0, 1 or 2. The bar is 70 for general use, 90 for finance, health or legal, and 100 for children or critical systems, and every AI feature needs some prompt injection defense. If there's no AI in it, nothing is blocked."],
  headline: (a) => { const d = a.rows.filter((r) => r.ready); return d.length ? [["Blocked", String(d.filter((r) => !r.pass).length), d.some((r) => !r.pass) ? "bad" : "good"]] : []; } };
export const report = (s, a = G.analyze(s)) => reportOf(M, s, a);
mountGuided(M, { after: () => <p className="tk-help">To hold a launch until every feature here passes, add the responsible AI gate in the <a href="/toolkit/launch">launch checklist</a>. These bars are starting points, not legal advice.</p> });
