// Agent controls planner: for a team where people run crews of AI agents, set who directs each crew,
// who approves its work, who sets its limits and who gets its escalations, give each crew guardrails
// and a review gate, and check the whole setup is ready to run.
import { analyze as aiAnalyze, validA } from "./aiuse-model.js";
import { noneYet } from "./checks.js";
export const GKEY = "agents";
export const validG = (v) => Array.isArray(v?.roles) && Array.isArray(v?.crews);

// The four duties every crew needs a person for.
export const DUTIES = [
  { k: "dir", short: "D", label: "Directs", hint: "Gives the crew its work and can stop it" },
  { k: "app", short: "A", label: "Approves", hint: "Signs off on what the crew makes before anyone uses it" },
  { k: "lim", short: "L", label: "Sets limits", hint: "Decides what data, tools and actions the crew can touch" },
  { k: "esc", short: "E", label: "Gets escalations", hint: "Hears from the crew when it's stuck, unsure or out of bounds" },
];
export const AUTONOMY = [["draft", "Drafts only, a person acts"], ["review", "Acts after a person approves each step"], ["act", "Acts on its own inside its limits"]];
export const AUTO_NAME = Object.fromEntries(AUTONOMY);
export const DATA = [["public", "Public"], ["internal", "Internal only"], ["customer", "Customer personal data"], ["restricted", "Restricted (legal, HR, payments)"]];
export const DATA_NAME = Object.fromEntries(DATA);
// Powers a crew can be given. Each one raises how much harm a mistake could do.
export const POWERS = [
  { k: "publish", label: "Publish or send outside the team", w: 2 },
  { k: "prod", label: "Change live systems or data", w: 2 },
  { k: "spend", label: "Spend money or buy services", w: 2 },
  { k: "spawn", label: "Start other agents", w: 1 },
];
// Habits every crew should have.
export const HABITS = [
  { k: "log", label: "Logs its assumptions and sources" },
  { k: "handback", label: "Hands back to a person when unsure" },
  { k: "screen", label: "Removes or masks personal details before anything leaves the team" },
];
// Data that names or identifies people. A crew that holds it and can send outside screens it first.
export const SENSITIVE = ["customer", "restricted"];
export const leaksPII = (c) => SENSITIVE.includes(c.data) && !!c.publish && !c.screen;
export const TIERS = [["Low", "Drafts low-risk work. A named director and approver are enough."], ["Medium", "Acts, or touches sensitive data or powers. Needs a separate approver and a written review gate."], ["High", "Acts with real reach. Also needs limits and escalations owned by someone other than its director."]];
// Review thresholds. An automated judge scores a crew's work, and work above the threshold goes on without a
// person. Accountability can't be automated, so each threshold has a named owner and a date to look at it again,
// some work always reaches a person whatever the score, a share of judge-passed work is still spot-checked to
// measure how often the judge is wrong, and errors are planted to see whether reviewers catch them.
export const STAKES = [
  { k: "customers", label: "Customers", hint: "Anything a customer sees or that uses their data" },
  { k: "money", label: "Money", hint: "Prices, payments, refunds and spend" },
  { k: "safety", label: "Safety", hint: "Live systems and anything that could hurt someone" },
  { k: "trust", label: "Trust", hint: "Anything published or sent outside the team" },
];
// Which of the crew's own risks each high-stakes category covers.
export const STAKES_NEED = (c) => [...(c.data === "customer" || c.data === "restricted" ? ["customers"] : []), ...(c.spend ? ["money"] : []), ...(c.prod ? ["safety"] : []), ...(c.publish ? ["trust"] : [])];
export const MISS_MAX = 5, CATCH_MIN = 80, SPOT_MIN = 10, PLANT_MIN = 5;
export const JUDGE_DEF = () => ({ on: false, what: "", score: 80, owner: "", review: "", spot: 10, spotN: 0, spotMiss: 0, plant: 0, plantCaught: 0, customers: true, money: true, safety: true, trust: true });
export const judgeOf = (c) => ({ ...JUDGE_DEF(), ...(c?.judge || {}) });
const dayStr = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dayStr(d); };
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
// One crew's threshold: its numbers and what still needs a person's attention.
export function judgeCheck(c, has, today = dayStr(new Date())) {
  const j = judgeOf(c);
  if (!j.on) return null;
  const miss = pct(+j.spotMiss || 0, +j.spotN || 0), caught = pct(+j.plantCaught || 0, +j.plant || 0);
  const gaps = STAKES_NEED(c).filter((k) => !j[k]);
  const need = [];
  if (!String(j.what || "").trim()) need.push("Say what its automated judge checks");
  if (!has(j.owner)) need.push("Name who owns its review threshold");
  if (!j.review) need.push("Set a date to look at its threshold again");
  else if (j.review < today) need.push("Look at its threshold again: the review date has passed");
  if (gaps.length) need.push(`Send ${gaps.map((k) => STAKES.find((x) => x.k === k).label.toLowerCase()).join(", ")} work to a person whatever the score`);
  if (!(+j.spot > 0)) need.push("Spot-check some of the work its judge passes");
  else if ((+j.spotN || 0) >= SPOT_MIN && miss > MISS_MAX) need.push(`Its judge was wrong on ${miss}% of spot checks, over ${MISS_MAX}%. Raise the threshold or fix the judge`);
  if (!(+j.plant > 0)) need.push("Plant a few known errors to see whether reviewers catch them");
  else if ((+j.plant || 0) >= PLANT_MIN && caught < CATCH_MIN) need.push(`Reviewers caught ${caught}% of planted errors, under ${CATCH_MIN}%. Give them more time or fewer items`);
  return { ...j, miss, caught, gaps, need };
}
const AW = { draft: 1, review: 2, act: 3 }, DW = { public: 0, internal: 1, customer: 2, restricted: 3 };
export const MAX_LOAD = 3;

export const SAMPLE = () => ({
  title: "Sample: agent crews for a small product team (made-up)",
  roles: [
    { id: "r6", name: "Chief of staff", about: "Runs the coordinator crew, keeps the decision record and shared rules, sorts what needs a person's call and takes it to the right lead" },
    { id: "r1", name: "Product lead", about: "Owns what gets built and in what order" },
    { id: "r2", name: "Engineering lead", about: "Owns how it's built and what agents can touch in the codebase" },
    { id: "r3", name: "Design lead", about: "Owns how it looks and works for people" },
    { id: "r4", name: "Data owner", about: "Decides who and what can use customer data" },
    { id: "r5", name: "Security lead", about: "Sets limits on systems, keys and test environments" },
  ],
  crews: [
    { id: "c0", name: "Coordinator crew", job: "Routes work between the other crews, keeps the decision record and shared rules current, and flags what needs a person's call", auto: "review", data: "internal", dir: "r6", app: "r1", lim: "r2", esc: "r1", publish: false, prod: false, spend: false, spawn: true, log: true, handback: true, gate: "The product lead signs off on any new shared rule, and the chief of staff takes every open call to the lead who owns it", reach: "Reads every crew's output and writes to the decision record and the shared rules" },
    { id: "c1", name: "Research crew", job: "Sorts interview notes and support tickets into themes", auto: "draft", data: "customer", dir: "r1", app: "r3", lim: "r4", esc: "r1", publish: false, prod: false, spend: false, spawn: false, log: true, handback: true, screen: true, gate: "The design lead checks each theme against its source quotes", reach: "Reads the research folder and a ticket export with names removed" },
    { id: "c2", name: "Spec crew", job: "Drafts specs and acceptance criteria from the ranked backlog", auto: "draft", data: "internal", dir: "r1", app: "r2", lim: "r1", esc: "r1", publish: false, prod: false, spend: false, spawn: false, log: true, handback: true, gate: "The engineering lead signs off before a spec goes into a sprint", reach: "Reads the backlog and past specs" },
    { id: "c3", name: "Prototype crew", job: "Builds clickable prototypes from approved specs", auto: "review", data: "internal", dir: "r3", app: "r1", lim: "r2", esc: "r6", publish: false, prod: false, spend: false, spawn: true, log: true, handback: true, gate: "The product lead reviews each prototype against the spec", reach: "Writes to a prototype branch only" },
    { id: "c4", name: "Test crew", job: "Runs test cases on each build and files bugs", auto: "act", data: "internal", dir: "r2", app: "r2", lim: "r5", esc: "r6", publish: false, prod: false, spend: false, spawn: false, log: true, handback: true, gate: "", reach: "Runs tests on staging and writes to the bug tracker",
      judge: { on: true, what: "Whether a failed test is a real bug and not a flaky test", score: 85, owner: "r2", review: inDays(40), spot: 10, spotN: 60, spotMiss: 2, plant: 10, plantCaught: 9, customers: true, money: true, safety: true, trust: true },
      hitl: { on: true, cost: 2, rev: 4, acc: 0.93, sla: 3600, perDay: 300, trackN: 120, trackOk: 115, incidents: 0 } },
    { id: "c5", name: "Release notes crew", job: "Writes release notes and help-center updates", auto: "review", data: "public", dir: "r1", app: "r6", lim: "r1", esc: "r1", publish: true, prod: false, spend: false, spawn: false, log: false, handback: true, gate: "", reach: "Drafts in the help center and posts after approval",
      judge: { on: true, what: "Release notes match the tickets that shipped and promise nothing new", score: 80, owner: "r1", review: inDays(25), spot: 5, spotN: 20, spotMiss: 2, plant: 0, plantCaught: 0, customers: true, money: true, safety: true, trust: true },
      hitl: { on: true, cost: 3, rev: 2, acc: 0.9, sla: 14400, perDay: 12, trackN: 18, trackOk: 17, incidents: 0 } },
  ],
});

// Use cases from the AI use-case picker that are worth doing and set to automate or assist each want a crew.
// Automate becomes a crew that acts inside its limits; assist becomes one that drafts for a person to act on.
export const toCrew = (u) => ({ id: "ai" + u.id, from: "ai:" + u.id, name: u.name, job: u.team ? `${u.name}, for ${u.team}` : u.name, auto: u.mode === "auto" ? "act" : "draft",
  data: DATA.some(([k]) => k === u.sens) ? u.sens : "internal", dir: "", app: "", lim: "", esc: "", publish: false, prod: false, spend: false, spawn: false, log: true, handback: true, gate: "", reach: "" });
export function aiPicks(ai, crews) {
  if (!validA(ai)) return [];
  const have = new Set(crews.map((c) => c.from).filter(Boolean));
  return aiAnalyze(ai).items.filter((u) => (u.mode === "auto" || u.mode === "assist") && (u.zone === "Start here" || u.zone === "Plan for it"))
    .map((u) => ({ id: u.id, name: u.name, team: u.team, sens: u.sens, mode: u.mode, zone: u.zone, hours: u.hours === "" ? "" : Math.round(u.hours), linked: have.has("ai:" + u.id) }));
}

const blank = (v) => !String(v || "").trim();
export function analyze(s, ai) {
  const roleName = Object.fromEntries(s.roles.map((r) => [r.id, r.name || "Unnamed role"]));
  const has = (id) => !!id && id in roleName;
  const crews = s.crews.map((c) => {
    const power = POWERS.reduce((t, p) => t + (c[p.k] ? p.w : 0), 0);
    const exposure = (AW[c.auto] || 1) * 2 + (DW[c.data] ?? 1) * 1.5 + power;
    const tier = exposure >= 9 || (c.auto === "act" && power >= 2) ? "High" : exposure >= 5.5 || power > 0 ? "Medium" : "Low";
    const need = [];
    if (!has(c.dir)) need.push("Name who directs it");
    if (!has(c.app)) need.push("Name who approves its work");
    if (tier !== "Low" && has(c.dir) && c.app === c.dir) need.push("Have someone other than its director approve its work");
    if (tier !== "Low" && blank(c.gate)) need.push("Write its review gate");
    if (tier === "High" && (!has(c.lim) || c.lim === c.dir)) need.push("Have someone other than its director set its limits");
    if (tier === "High" && (!has(c.esc) || c.esc === c.dir)) need.push("Send its escalations to someone other than its director");
    if ((c.data === "customer" || c.data === "restricted") && (!has(c.lim) || c.lim === c.dir)) need.push("Have the data's owner set its limits, not its director");
    if (c.spawn && c.auto === "act") need.push("Stop it starting other agents on its own");
    if (!c.log) need.push("Have it log its assumptions and sources");
    if (!c.handback) need.push("Have it hand back to a person when unsure");
    if (leaksPII(c)) need.push("Have it remove or mask personal details, like names, emails, phone numbers and account numbers, before anything leaves the team");
    if (!has(c.esc)) need.push("Name who gets its escalations");
    const jc = judgeCheck(c, has);
    if (jc) need.push(...jc.need);
    const hx = escalation(c);
    if (hx && hx.mode === "mandatory" && c.auto === "act") need.push("Have a person approve each action first, as its escalation design says");
    return { ...c, power, exposure, tier, jc, hx, need: [...new Set(need)], ready: !need.length };
  });
  const order = { High: 0, Medium: 1, Low: 2 };
  crews.sort((a, b) => (a.ready - b.ready) || order[a.tier] - order[b.tier] || b.exposure - a.exposure);
  const load = s.roles.map((r) => {
    const by = Object.fromEntries(DUTIES.map((d) => [d.k, crews.filter((c) => c[d.k] === r.id)]));
    return { ...r, by, total: DUTIES.reduce((t, d) => t + by[d.k].length, 0), over: by.app.length > MAX_LOAD || by.dir.length > MAX_LOAD };
  });
  const risky = crews.filter((c) => c.tier !== "Low");
  const reachy = crews.filter((c) => c.publish || c.prod || c.spend);
  const sens = crews.filter((c) => c.data === "customer" || c.data === "restricted");
  const list = (xs) => xs.map((c) => `“${c.name || "Untitled crew"}”`).join(", ");
  const bad = {
    dir: crews.filter((c) => !has(c.dir)), app: crews.filter((c) => !has(c.app)),
    sep: risky.filter((c) => has(c.dir) && c.app === c.dir), gate: reachy.filter((c) => blank(c.gate)),
    own: sens.filter((c) => !has(c.lim) || c.lim === c.dir), spawn: crews.filter((c) => c.spawn && c.auto === "act"),
    log: crews.filter((c) => !c.log), esc: crews.filter((c) => !has(c.esc)), over: load.filter((r) => r.over),
  };
  const judged = crews.filter((c) => c.jc), J = (f) => judged.filter((c) => f(c.jc));
  const jb = { owner: J((j) => !has(j.owner)), review: J((j) => !j.review || j.review < dayStr(new Date())), stakes: J((j) => j.gaps.length),
    spot: J((j) => !(+j.spot > 0) || ((+j.spotN || 0) >= SPOT_MIN && j.miss > MISS_MAX)), plant: J((j) => !(+j.plant > 0) || ((+j.plant || 0) >= PLANT_MIN && j.caught < CATCH_MIN)) };
  const none = "No crew uses an automated judge yet. Turn on a review threshold for a crew whose work a judge scores";
  const judgeChecks = [
    ["Every review threshold has an owner", !jb.owner.length, !judged.length ? none : jb.owner.length ? `Name who owns the threshold for ${list(jb.owner)}, so someone is accountable when its judge is wrong` : "A named person answers for each threshold, so no one can say the machine approved it"],
    ["Thresholds get looked at again", !jb.review.length, !judged.length ? none : jb.review.length ? `Set or move the review date for ${list(jb.review)}` : "Each threshold has a date to look at it again, so it doesn't drift once it's set"],
    ["High-stakes work always reaches a person", !jb.stakes.length, !judged.length ? none : jb.stakes.length ? `${list(jb.stakes)} can touch customers, money, safety or trust work that its judge can pass alone` : "Work that touches customers, money, safety or trust goes to a person whatever the judge scores"],
    ["Spot checks measure the judge", !jb.spot.length, !judged.length ? none : jb.spot.length ? `Spot-check ${list(jb.spot)}, or fix a judge that's wrong more than ${MISS_MAX}% of the time` : `A share of judge-passed work still gets a person, and each judge is wrong on ${MISS_MAX}% or less of spot checks`],
    ["Reviewers catch planted errors", !jb.plant.length, !judged.length ? none : jb.plant.length ? `Plant known errors for ${list(jb.plant)}, so you know reviewers aren't just signing off` : `Reviewers catch ${CATCH_MIN}% or more of the errors planted to test them`],
  ];
  const checks = noneYet(crews.length, "Add a crew first.", [
    ["Every crew has a director", !bad.dir.length, bad.dir.length ? `Name who directs ${list(bad.dir)}` : "Each crew has one person who gives it work and can stop it"],
    ["Every crew's work has an approver", !bad.app.length, bad.app.length ? `Name who approves ${list(bad.app)}` : "Nothing a crew makes gets used without a person signing off"],
    ["Approval is separate from direction where it matters", !bad.sep.length, bad.sep.length ? `${list(bad.sep)} ${bad.sep.length > 1 ? "are" : "is"} approved by the same person who directs ${bad.sep.length > 1 ? "them" : "it"}` : "Medium and high risk crews have a second person approving"],
    ["Anything that reaches outside has a review gate", !bad.gate.length, bad.gate.length ? `Write the review gate for ${list(bad.gate)}, since ${bad.gate.length > 1 ? "they" : "it"} can publish, spend or change live systems` : "Every crew that can publish, spend or change live systems has a written gate"],
    ["Sensitive data has its owner setting limits", !bad.own.length, bad.own.length ? `Have the data's owner, not the director, set limits on ${list(bad.own)}` : "Crews that touch customer or restricted data have limits set by someone other than their director"],
    ["No crew starts other agents on its own", !bad.spawn.length, bad.spawn.length ? `${list(bad.spawn)} can act alone and start other agents. Make it ask first` : "Any crew that starts other agents waits for a person first"],
    ["Every crew logs its assumptions", !bad.log.length, bad.log.length ? `Turn on assumption logging for ${list(bad.log)}` : "Each crew writes down what it assumed and where its facts came from"],
    (() => { const out = crews.filter((c) => SENSITIVE.includes(c.data) && c.publish), leak = out.filter(leaksPII);
      return ["Personal data is screened before it leaves", !leak.length, leak.length ? `${list(leak)} can send customer or restricted data outside with no screening. Have ${leak.length > 1 ? "them" : "it"} remove or mask personal details first` : out.length ? `${list(out)} ${out.length > 1 ? "screen" : "screens"} personal details before anything leaves` : "No crew can send customer or restricted data outside the team"]; })(),
    ["Every crew has an escalation path", !bad.esc.length, bad.esc.length ? `Name who hears from ${list(bad.esc)} when it's stuck` : "Each crew knows who to go to when it's stuck or out of bounds"],
    ["No one is a bottleneck", !bad.over.length, bad.over.length ? `${bad.over.map((r) => r.name || "Unnamed role").join(", ")} directs or approves more than ${MAX_LOAD} crews. Share the load` : `No one directs or approves more than ${MAX_LOAD} crews`],
    ...judgeChecks,
    (() => { const hx = crews.filter((c) => c.hx), alone = hx.filter((c) => c.hx.mode === "autonomous" && !c.hx.track.enough);
      return ["Acting alone rests on a track record", !alone.length, !hx.length ? "No crew has an escalation design yet" : alone.length ? `${list(alone)} ${alone.length > 1 ? "act" : "acts"} alone on an estimate. Log at least ${TRACK_MIN} actions a person checked first` : "Every crew that acts alone has at least " + TRACK_MIN + " checked actions behind it"]; })(),
  ]);
  const pass = checks.filter((c) => c[1]).length;
  const readyN = crews.filter((c) => c.ready).length;
  const verdict = !crews.length ? "Add a crew" : pass === checks.length && readyN === crews.length ? "Ready to run" : pass >= checks.length - 2 ? "Close" : "Not ready";
  return { crews, load, checks, pass, readyN, verdict, roleName, judges: judged.map((c) => ({ id: c.id, name: c.name, ...c.jc, ownerName: roleName[c.jc.owner] || "" })), escalations: crews.filter((c) => c.hx).map((c) => ({ id: c.id, name: c.name, ...c.hx })), picks: aiPicks(ai, s.crews), tiers: Object.fromEntries(TIERS.map(([t]) => [t, crews.filter((c) => c.tier === t).length])) };
}

// Escalation design (optional, per crew): how much a mistake costs and how hard it is to undo set the confidence
// the crew needs to act without a person, and from that how much work goes through on its own and how much lands in
// a person's queue. The weights and cut-offs are starting points to adjust, not a standard.
export const HITL = { w_cost: 0.6, w_rev: 0.4, base: 0.65, slope: 0.065, cap: 0.99, band: 0.15, width: 0.2, mandatory_from: 4, gated_from: 2.5, sample: 10, sla_min: 300 };
export const HITL_MODES = { mandatory: "A person approves every action first", gated: "Acts alone above the confidence bar, asks a person below it", autonomous: "Acts alone, and a person checks a sample afterward" };
export const HITL_DEF = () => ({ on: false, cost: 3, rev: 3, acc: 0.9, sla: 3600, perDay: "", trackN: "", trackOk: "", incidents: "" });
// Track record: actions a person checked, how many were right, and serious mistakes in the last 90 days. Once
// there are TRACK_MIN checked actions, the design uses what the record shows instead of the estimate, at the low
// end of its likely range (a Wilson score bound), so a short lucky streak can't buy autonomy. A serious mistake
// keeps the crew from acting alone with only a sample checked afterward.
export const TRACK_MIN = 30;
export function trackOf(h) {
  const n = Math.max(0, Math.round(+h.trackN) || 0), ok = Math.min(n, Math.max(0, Math.round(+h.trackOk) || 0)), inc = Math.max(0, Math.round(+h.incidents) || 0);
  if (!n) return { n: 0, ok: 0, inc, rate: null, low: null, enough: false };
  const z = 1.96, p = ok / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return { n, ok, inc, rate: Math.round(p * 1000) / 1000, low: Math.round(Math.max(0, (c - m) / d) * 1000) / 1000, enough: n >= TRACK_MIN };
}
export const hitlOf = (c) => ({ ...HITL_DEF(), ...(c?.hitl || {}) });
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export function escalation(c) {
  const h = hitlOf(c); if (!h.on) return null;
  const cost = Math.max(1, Math.min(5, Math.round(+h.cost) || 3)), rev = Math.max(1, Math.min(5, Math.round(+h.rev) || 3));
  const est = clamp01(Number.isFinite(+h.acc) ? +h.acc : 0.9), tr = trackOf(h);
  // With enough checked actions, the track record replaces the estimate.
  const acc = tr.enough ? tr.low : est, accFrom = tr.enough ? "track record" : "estimate";
  const risk = Math.round((cost * HITL.w_cost + (6 - rev) * HITL.w_rev) * 100) / 100;
  const threshold = Math.min(HITL.cap, Math.round((HITL.base + risk * HITL.slope) * 100) / 100);
  const byRisk = risk >= HITL.mandatory_from ? "mandatory" : risk >= HITL.gated_from ? "gated" : "autonomous";
  const mode = byRisk === "autonomous" && tr.inc > 0 ? "gated" : byRisk;
  // Only the middle mode uses the confidence bar. A person approves everything in the first, nothing waits in the last.
  const formula = clamp01(Math.round(((acc - (threshold - HITL.band)) / HITL.width) * 100) / 100);
  const auto = mode === "mandatory" ? 0 : mode === "autonomous" ? 1 : formula;
  const j = judgeOf(c), sample = j.on && +j.spot > 0 ? +j.spot : HITL.sample;
  const perDay = +h.perDay > 0 ? Math.round(+h.perDay) : null;
  const queue = perDay == null ? null : Math.round(perDay * (mode === "autonomous" ? sample / 100 : 1 - auto));
  const sla = Math.max(0, Math.round(+h.sla) || 0);
  const flags = [];
  if (mode === "mandatory" && c.auto === "act") flags.push("Its mistakes cost a lot and are hard to undo, but it's set to act on its own. Have a person approve each action first");
  if (mode !== "autonomous" && sla > 0 && sla < HITL.sla_min) flags.push(`A person has to answer within ${sla} seconds. That needs someone watching the queue the whole time, or a longer wait`);
  if (mode === "gated" && auto < 0.2) flags.push("Most of its work will wait for a person at this accuracy. Improve the model or expect a busy queue");
  if (byRisk !== mode) flags.push(`It made ${tr.inc === 1 ? "a serious mistake" : `${tr.inc} serious mistakes`} in the last 90 days, so it asks a person below the confidence bar instead of acting alone`);
  if (tr.enough && est - tr.low > 0.05) flags.push(`Its track record puts it at ${Math.round(tr.low * 100)}% or better (${tr.ok} of ${tr.n} right), below the ${Math.round(est * 100)}% estimate, so the design uses the track record`);
  if (!tr.enough && mode !== "mandatory") flags.push(tr.n ? `Only ${tr.n} checked action${tr.n === 1 ? "" : "s"} so far. The design rests on the ${Math.round(est * 100)}% estimate until there are ${TRACK_MIN}` : `No track record yet. The design rests on the ${Math.round(est * 100)}% estimate until a person has checked ${TRACK_MIN} actions`);
  return { cost, rev, acc, accFrom, estimate: est, track: tr, risk, threshold, mode, byRisk, modeName: HITL_MODES[mode], auto, formula, sample: mode === "autonomous" ? sample : null, perDay, queue, sla, flags };
}
