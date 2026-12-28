// AARRR funnel: five stages, the count at each, step conversion, change from last period and the
// step that loses the most. "What if" shows how many more customers reach the end if one step improves.
export const FKEY = "funnel";
export const validF = (v) => Array.isArray(v?.stages) && v.stages.length === 5;
export const STAGES = [
  ["Acquisition", "People who find you"],
  ["Activation", "People who get a first taste of the value"],
  ["Retention", "People who come back"],
  ["Revenue", "People who pay"],
  ["Referral", "People who tell others"],
];

export const SAMPLE = () => ({
  title: "Sample: a local mover's monthly funnel (made-up numbers)",
  period: "This month", prev: "Last month",
  stages: [
    { def: "Visitors who reach the quote page", now: 12000, last: 11000, target: null, levers: [] },
    { def: "Quote requests sent", now: 840, last: 760, target: 8, levers: ["n:s1"] },
    { def: "Requesters who reply after the first answer", now: 520, last: 500, target: 70, levers: [] },
    { def: "Moves booked and paid", now: 196, last: 180, target: 45, levers: ["n:s2"] },
    { def: "Customers who review or refer someone", now: 41, last: 30, target: 25, levers: ["o:o3", "n:s5"] },
  ],
});

export function analyze(f) {
  const st = f.stages.map((s, i) => {
    const prev = i ? f.stages[i - 1] : null;
    const conv = prev && +prev.now > 0 ? (+s.now || 0) / +prev.now : null;
    const convLast = prev && +prev.last > 0 ? (+s.last || 0) / +prev.last : null;
    const lost = prev ? Math.max(0, (+prev.now || 0) - (+s.now || 0)) : 0;
    const gap = conv != null && s.target ? +s.target / 100 - conv : null;
    const change = +s.last > 0 ? (+s.now - +s.last) / +s.last : null;
    return { ...s, i, name: STAGES[i][0], line: STAGES[i][1], conv, convLast, lost, gap, change };
  });
  const overall = +st[0].now > 0 ? (+st[4].now || 0) / +st[0].now : 0;
  // The step to fix: the biggest shortfall against its target; with no targets, the lowest conversion after the first.
  const steps = st.slice(1).filter((s) => s.conv != null);
  const withGap = steps.filter((s) => s.gap != null);
  const worst = withGap.length ? withGap.reduce((a, s) => (s.gap > a.gap ? s : a)) : steps.length ? steps.reduce((a, s) => (s.conv < a.conv ? s : a)) : null;
  const order = st.every((s, i) => !i || +s.now <= +st[i - 1].now);
  const checks = [
    ["Every stage is defined", st.every((s) => String(s.def || "").trim()), st.filter((s) => !String(s.def || "").trim()).map((s) => s.name).join(", ") + " " + (st.filter((s) => !String(s.def || "").trim()).length > 1 ? "need" : "needs") + " a plain definition of who counts"],
    ["Each stage is a subset of the one before", order, order ? "Counts shrink down the funnel, so each step reads as a conversion" : "A stage is bigger than the one before it. Check both count the same people"],
    ["Every step has a target", st.slice(1).every((s) => +s.target > 0), "Set a conversion target for each step after Acquisition"],
    ["The leakiest step has work behind it", !!worst && (worst.levers || []).length > 0, worst ? `${worst.name} is the step to fix${(worst.levers || []).length ? `, and ${worst.levers.length} item${worst.levers.length > 1 ? "s are" : " is"} linked to it` : ". Link an OKR or roadmap item to it"}` : "Add counts to find it"],
    ["Last period is filled in", st.every((s) => +s.last > 0), st.some((s) => !(+s.last > 0)) ? "Add last period's numbers, so you can see what moved" : "Every stage can be compared with last period"],
  ];
  checks[0][2] = checks[0][1] ? "Each stage says who counts" : checks[0][2];
  checks[2][2] = checks[2][1] ? "Each step after Acquisition has a conversion target" : checks[2][2];
  return { st, overall, worst, checks };
}

// How many more reach the end if one step converts `pts` percentage points better, everything else the same.
export function whatIf(st, i, pts, end = st.length - 1) {
  if (i < 1 || i > end || st[i].conv == null) return 0;
  let n = +st[i - 1].now * Math.min(1, st[i].conv + pts / 100);
  for (let j = i + 1; j <= end; j++) n *= st[j].conv ?? 0;
  return Math.max(0, n - (+st[end].now || 0));
}
