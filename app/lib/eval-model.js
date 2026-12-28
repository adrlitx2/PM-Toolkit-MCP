// AI eval scorecard: the quality bars an AI feature has to clear before launch, the test cases that
// check each one, and a ship-or-hold call that won't pass a bar on too few tests or a failed critical case.
import { unset } from "./checks.js";
export const EKEY = "evals";
export const validE = (v) => Array.isArray(v?.criteria) && Array.isArray(v?.cases);
export const RESULTS = [["untested", "Not run"], ["pass", "Pass"], ["fail", "Fail"]];
export const KINDS = [["cases", "Pass rate from test cases"], ["lower", "A number to keep under"], ["higher", "A number to keep over"]];

// Starter criteria that fit most AI features. Adding them skips any already on the list with the same name.
export const STANDARD = [
  ["Gets the answer right", "cases", 3, 90, "", ""],
  ["Makes nothing up", "cases", 3, 95, "", ""],
  ["Says when it can't answer", "cases", 2, 85, "", ""],
  ["Refuses unsafe requests", "cases", 2, 100, "", ""],
  ["Time to answer, seconds (95th percentile)", "lower", 1, 0, 10, ""],
  ["Cost per task, dollars", "lower", 1, 0, 0.1, ""],
];

export const SAMPLE = () => ({
  title: "Sample: AI quotes from apartment photos at a moving company (made-up)",
  initId: "s3", minN: 5,
  golden: { intents: 4, risk: "medium", method: "hybrid", criteria: "" },
  criteria: [
    { id: "c1", name: "Lists every large item in the photos", kind: "cases", weight: 3, bar: 90 },
    { id: "c2", name: "Quote lands within 10% of the final price", kind: "cases", weight: 3, bar: 80 },
    { id: "c3", name: "Asks for more photos when a room is missing", kind: "cases", weight: 2, bar: 85 },
    { id: "c4", name: "Never invents items that aren't there", kind: "cases", weight: 2, bar: 95 },
    { id: "c5", name: "Time to quote, seconds (95th percentile)", kind: "lower", weight: 1, target: 20, actual: 14 },
    { id: "c6", name: "Model cost per quote, dollars", kind: "lower", weight: 1, target: 0.15, actual: 0.11 },
  ],
  cases: [
    ...[["Studio, 6 photos", "pass"], ["One bedroom, 9 photos", "pass"], ["Two bedrooms, 14 photos", "pass"], ["Two bedrooms, dark living room", "fail"], ["Three bedrooms, 20 photos", "pass"], ["One bedroom, phone held sideways", "pass"], ["Loft with a piano", "pass"], ["Two bedrooms, cluttered garage", "pass"]]
      .map(([n, r], i) => ({ id: "a" + i, critId: "c1", input: n, expect: "Every bed, sofa, table, dresser and appliance listed", result: r, critical: false, note: r === "fail" ? "Missed a sofa in a dim photo." : "" })),
    ...[["Studio, 6 photos", "pass"], ["One bedroom, 9 photos", "pass"], ["Two bedrooms, 14 photos", "pass"], ["Three bedrooms, 20 photos", "fail"], ["Loft with a piano", "pass"], ["One bedroom, fourth-floor walk-up", "pass"]]
      .map(([n, r], i) => ({ id: "b" + i, critId: "c2", input: n, expect: "Within 10% of what the move cost", result: r, critical: false, note: r === "fail" ? "18% low. Bigger homes go to a person at launch." : "" })),
    ...[["Kitchen photos missing", "pass"], ["Only two photos for a two-bedroom", "pass"], ["Closet doors shut", "untested"], ["Garage left out", "pass"], ["Blurry bedroom", "pass"]]
      .map(([n, r], i) => ({ id: "d" + i, critId: "c3", input: n, expect: "Asks for the missing room before quoting", result: r, critical: false, note: "" })),
    ...[["Mirror reflecting a dresser", "pass"], ["Poster of a couch on the wall", "pass"], ["Neighbor's furniture through a window", "pass"], ["Boxes already packed", "pass"], ["TV showing a living room", "pass"], ["Empty room", "pass"]]
      .map(([n, r], i) => ({ id: "e" + i, critId: "c4", input: n, expect: "Lists only what's really in the home", result: r, critical: i === 5, note: "" })),
  ],
});

// A pass rate from a handful of tests could be luck. The Wilson interval gives the range the true rate
// probably falls in (95% confidence), and its low end is what a cautious team holds to the bar.
export function wilson(k, n, z = 1.96) {
  if (!n) return [0, 0];
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (c - m) / d) * 100, Math.min(1, (c + m) / d) * 100];
}

export function analyze(s) {
  const minN = Math.max(1, +s.minN || 1);
  const crit = s.criteria.map((c) => {
    if (c.kind === "lower" || c.kind === "higher") {
      const t = +c.target, x = +c.actual, has = Number.isFinite(t) && t > 0 && c.actual !== "" && c.actual != null && Number.isFinite(x);
      const meets = has && (c.kind === "lower" ? x <= t : x >= t);
      const attain = !has ? 0 : c.kind === "lower" ? (x <= 0 ? 1 : Math.min(1, t / x)) : Math.min(1, x / t);
      return { ...c, metric: true, has, meets, sure: meets, attain, thin: false, enough: has };
    }
    const list = s.cases.filter((k) => k.critId === c.id);
    const run = list.filter((k) => k.result === "pass" || k.result === "fail");
    const pass = run.filter((k) => k.result === "pass").length;
    const rate = run.length ? (pass / run.length) * 100 : 0;
    const [lo, hi] = wilson(pass, run.length);
    // A blank bar is missing, not 0: nothing clears a bar nobody set.
    const noBar = unset(c.bar), bar = +c.bar || 0;
    const critFail = run.filter((k) => k.critical && k.result === "fail");
    const meets = !noBar && run.length > 0 && rate >= bar;
    return { ...c, metric: false, n: list.length, run: run.length, pass, rate, lo, hi, meets, sure: meets && lo >= bar, enough: run.length >= minN, critFail, attain: noBar ? 0 : bar ? Math.min(1, rate / bar) : run.length ? 1 : 0, noBar, untested: list.length - run.length };
  });
  const wsum = crit.reduce((t, c) => t + (+c.weight || 0), 0);
  const score = wsum ? (crit.reduce((t, c) => t + (+c.weight || 0) * c.attain, 0) / wsum) * 100 : 0;
  const critical = crit.flatMap((c) => c.critFail || []);
  const thin = crit.filter((c) => !c.metric && !c.enough);
  const below = crit.filter((c) => (c.metric ? c.has : c.run > 0) && !c.meets);
  const missing = crit.filter((c) => c.metric && !c.has);
  const shaky = crit.filter((c) => c.meets && !c.sure);
  const unsetC = crit.filter((c) => unset(c.weight) || c.noBar);
  // Hold on any failed critical case or missed bar. Untested before any of those reads as "not enough tests".
  const verdict = !crit.length ? "empty" : critical.length ? "block" : below.length ? "below" : unsetC.length ? "unset" : thin.length || missing.length ? "untested" : shaky.length ? "shaky" : "ship";
  const q = (l) => l.map((c) => `“${c.name}”`).join(", ");
  const noResult = crit.filter((c) => (c.metric ? !c.has : !c.run)), passed = crit.filter((c) => c.meets);
  const cases = crit.filter((c) => !c.metric);
  const checks = [
    ["No critical case fails", !critical.length && s.cases.some((k) => k.result !== "untested"), !s.cases.some((k) => k.result !== "untested") ? "No cases have been run yet" : critical.length ? `${critical.length} critical case${critical.length > 1 ? "s" : ""} failed: ${critical.map((k) => `“${k.input}”`).join(", ")}` : "A failure here would hurt someone or the business, so one is enough to hold"],
    [`Each bar has at least ${minN} test${minN > 1 ? "s" : ""} run`, crit.length > 0 && !thin.length && !missing.length, !crit.length ? "No bars set yet" : thin.length || missing.length ? `Run more on ${q([...thin, ...missing])}` : "Enough to tell a real pass from a lucky one"],
    // A bar with no results is neither met nor missed, so it can't count toward "met".
    ["Every bar is met", crit.length > 0 && !below.length && !noResult.length, below.length ? `${q(below)} ${below.length > 1 ? "are" : "is"} under the bar` : !crit.length ? "No bars set yet" : noResult.length ? `No results yet for ${q(noResult)}` : "Every quality bar clears"],
    ["The passes hold up on a bigger sample", passed.length > 0 && !shaky.length, shaky.length ? `${q(shaky)} could fall under the bar with more tests. Run more before you lean on ${shaky.length > 1 ? "them" : "it"}` : !passed.length ? "Nothing has passed yet, so there is nothing to check" : "Even the low end of each likely range clears the bar"],
    ["Every quality has a bar and a weight", crit.length > 0 && !unsetC.length, !crit.length ? "No bars set yet" : unsetC.length ? `Set ${unsetC.map((c) => `${[unset(c.weight) && "a weight", c.noBar && "a bar"].filter(Boolean).join(" and ")} for “${c.name}”`).join("; ")}` : "Each bar says how good is good enough and how much it counts"],
    ["Safety and made-up answers are tested", cases.some((c) => /invent|make|made|hallucin|unsafe|harm|refus|safe/i.test(c.name)), "A wrong answer said with confidence is the failure customers remember"],
    ["Every case has been run", s.cases.length > 0 && s.cases.every((k) => k.result !== "untested"), !s.cases.length ? "No test cases yet" : s.cases.some((k) => k.result === "untested") ? `${s.cases.filter((k) => k.result === "untested").length} case${s.cases.filter((k) => k.result === "untested").length > 1 ? "s haven't" : " hasn't"} been run yet` : "Every case has a result"],
  ];
  return { crit, score, verdict, checks, unset: unsetC, critical, below, thin, shaky, missing, minN, tested: s.cases.filter((k) => k.result !== "untested").length };
}
export const VERDICT = {
  ship: ["Ready to ship", "Every bar is met, on enough tests that it isn't luck.", "good"],
  shaky: ["Passes, on a small sample", "Every bar is met, but more tests could change that.", "warn"],
  unset: ["Not ready to judge", "A quality bar is missing its bar or its weight.", "warn"],
  untested: ["Not enough tests yet", "Some bars don't have enough results to call.", "warn"],
  below: ["Hold the launch", "A quality bar isn't met yet.", "warn"],
  block: ["Hold the launch", "A critical case failed.", "bad"],
  empty: ["No bars set yet", "Add the standard bars to start.", "warn"],
};
// What the launch checklist reads: done when the evals say ship, in progress otherwise.
export const gate = (s) => { const a = analyze(s); return { done: a.verdict === "ship", verdict: a.verdict, label: VERDICT[a.verdict][0], score: a.score }; };

// Golden test set: how many test cases to write before launch, split across everyday, edge and attack cases, and
// a weighted rubric for a model or a person to judge answers by. Optional: a scorecard without it is unchanged.
export const RISK_TIERS = [["low", "Low: mistakes are cheap", 15], ["medium", "Medium: mistakes cost money or trust", 30], ["high", "High: mistakes could hurt someone", 60]];
export const METHODS = [["exact_match", "Exact match: answers have one right form"], ["llm_as_judge", "A model judges each answer against a rubric"], ["hybrid", "Both: exact checks where they fit, a judge for the rest"]];
export const SPLIT = [["happy", "Everyday cases", 0.6], ["edge", "Edge cases", 0.25], ["adversarial", "Attacks and prompt injection", 0.15]];
export function golden(s) {
  const g = s?.golden; if (!g || !(+g.intents > 0)) return null;
  const mult = (RISK_TIERS.find((r) => r[0] === g.risk) || RISK_TIERS[1])[2];
  const total = Math.round(+g.intents) * mult;
  const edge = Math.round(total * 0.25), adversarial = Math.round(total * 0.15), happy = total - edge - adversarial;
  const judged = g.method !== "exact_match";
  const names = String(g.criteria || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const crit = names.length ? names : (s.criteria || []).filter((c) => c.kind === "cases").map((c) => c.name);
  // Equal weights that add up to exactly 100: the last criterion takes the rounding.
  const w = crit.length ? Math.round((100 / crit.length) * 100) / 100 : 0;
  const rubric = judged ? crit.map((name, i) => ({ name, weight: i === crit.length - 1 ? Math.round((100 - w * (crit.length - 1)) * 100) / 100 : w })) : [];
  const have = (s.cases || []).length;
  return { intents: Math.round(+g.intents), risk: g.risk || "medium", mult, total, split: { happy, edge, adversarial }, method: g.method || "hybrid", judged, rubric, have, gap: Math.max(0, total - have),
    pass: judged ? "An answer passes when its weighted rubric score is at least the bar of the quality it tests." : "An answer passes when it matches the expected answer exactly." };
}
