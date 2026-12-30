// What each tool's fields mean, and the plain-words check of someone's data before a tool runs.
// Field shapes come from each tool's own sample; the notes in F say what each field means.
import { FIELDS as AIFIT } from "../app/lib/aifit-model.js";
import { FIELDS as DATAREADY } from "../app/lib/dataready-model.js";
import { FIELDS as AICOST } from "../app/lib/aicost-model.js";
import { FIELDS as RAI } from "../app/lib/rai-model.js";
import { FIELDS as AITRUST } from "../app/lib/aitrust-model.js";
import { FIELDS as DRIFT } from "../app/lib/drift-model.js";
import { guideData, fromExample, withBlanks } from "./guides.mjs";

const r5 = (d) => [d + ", 1 (low) to 5 (high)", 1, 5];
const day = (d) => d + ", as YYYY-MM-DD";
const PRI = ["Must", "Should", "Could", "Won't"];

const guided = (list) => Object.fromEntries(list.map((f) => [`items.${f.id}`, {
  type: f.type === "scale" ? [`${f.ask} ${f.help}${f.labels ? ` 1 = ${f.labels[0]}, 5 = ${f.labels[f.labels.length - 1]}.` : ""}`, 1, 5]
    : f.type === "bool" ? [`${f.ask} 1 for yes, 0 for no.`, 0, 1]
    : f.type === "level3" ? [`${f.ask} 0 not done, 1 partly done, 2 done and checked.`, 0, 2]
    : f.type === "pct" ? [`${f.ask} ${f.help} As a fraction, so 0.6 is 60%.`, 0, 1]
    : f.type === "enum" ? [`${f.ask} ${f.opts.filter(([v]) => v).map(([v, l]) => `${v} = ${l}`).join("; ")}.`, f.opts.map(([v]) => v)]
    : `${f.ask} ${f.help}${f.type === "money" ? " In dollars." : ""}` }.type]));

const INIT = {
  "methods": "How much each scoring method counts, in percent. Leave out for 40 RICE, 20 ICE, 40 matrix",
  "weights": "How much each matrix rating counts, in percent. Leave out for 35 value, 30 fit, 20 urgency, 15 risk",
  "profile": ["Named set of weights", ["Balanced", "Growth", "Low risk", "Ship fast"]], "deriveEase": "true to work out ease from effort",
  "items.reach": "People affected per quarter", "items.impact": ["Effect on each person: 3 massive, 2 high, 1 medium, 0.5 low, 0.25 minimal", 0.25, 3],
  "items.conf": ["Confidence in the numbers as a fraction: 1 high, 0.8 medium, 0.5 low", 0, 1], "items.effort": "Effort in person-weeks", "items.ease": ["How easy, 1 to 10. Ignored when deriveEase is true", 1, 10],
  "items.value": r5("Customer or business value"), "items.fit": r5("Fit with strategy"), "items.urgency": r5("Urgency"), "items.risk": r5("Delivery risk"), "items.enable": r5("Risk it removes or work it unlocks"),
  "items.basis": "Where each checkable number came from. Ask the user; leave a mark out if they haven't said", ...Object.fromEntries(["reach", "impact", "effort"].map((k) => [`items.basis.${k}`, [`fact if the user can point to where the ${k} came from, guess if not`, ["fact", "guess"]]])),
  "items.moscow": ["Set by hand, or blank to take it from the rank", ["", ...PRI]],
};
const BACK = { "velocity": "Points the team finishes per sprint", "items.type": ["Kind of work", ["Story", "Bug", "Tech debt", "Spike", "Improvement"]], "items.pts": "Story points", "items.pri": ["Priority", PRI], "items.value": r5("Value"), "items.ready": "true if refined and ready to start", "items.stId": "Optional id of the user story behind it" };
const KPI = {
  "metrics.unit": "Unit, like % or min", "metrics.dir": ["up if higher is better, down if lower is", ["up", "down"]], "metrics.baseline": "Value at the start", "metrics.target": "Value to reach", "metrics.current": "Value now", "metrics.start": day("Start date"), "metrics.due": day("Deadline"), "metrics.weight": r5("Importance"), "metrics.north": "true for the North Star metric", "metrics.history": "Past values, oldest first", "metrics.source": "Where the metric came from",
  "usage": "Optional daily feature use counts", "usage.period": "Days in the latest period", "usage.floor": "Percent of all uses below which a feature counts as barely used", "usage.rows": "Rows of [date as YYYY-MM-DD, feature name, count]",
};

// What each field means, by its path. Fields that read plainly on their own (title, name, owner, note) have none.
export const F = {
  aifit: guided(AIFIT), dataready: guided(DATAREADY), aicost: guided(AICOST), rai: guided(RAI), aitrust: guided(AITRUST), drift: guided(DRIFT),
  interviews: { "idea": "The product idea in a sentence", "topic": "The work being asked about, to finish 'the last time you had to ...'", "plan": "For each role, how many people to talk to (4 to 6) and what they should differ in", "guide": "Questions for each role", "points": "Every distinct point heard", "points.vs": "Id of a point that pulls the opposite way", "people.role": ["Role", ["buyer", "admin", "user"]], "people.source": ["real for someone interviewed, simulated for a practice answer", ["real", "simulated"]], "people.points": "Ids of the points this person raised" },
  personas: { "items.goals": "Goals, one per line", "items.pains": "Pains, one per line", "items.share": r5("Share of users they stand for"), "items.value": r5("How valuable they are"), "items.reach": r5("How easy they are to reach"), "items.ev": r5("How much research backs them") },
  journey: { "persona": "Whose journey it is, as { name, role }", "stages.feel": ["How it feels, 1 (awful) to 5 (great)", 1, 5], "stages.touch": "Where they meet you", "stages.imp": r5("How much the stage matters"), "stages.ev": ["How sure you are, 1 (a guess) to 5 (research and data agree)", 1, 5], "stages.owner": "Team that owns the stage" },
  problems: { "items.who": "Who has the problem", "items.need": "What they need to do", "items.when": "When it comes up", "items.why": "Why it matters", "items.today": "What they do about it today", "items.source": "Where the evidence comes from", "items.status": ["Status", ["New", "Researching", "Validated", "Solving", "Parked"]], "items.metric": "How you'll know it's solved", "items.idea": "Optional idea to test", "items.size": r5("How many people it hits"), "items.sev": r5("How much it hurts"), "items.ev": r5("How proven it is"), "items.fit": r5("Fit with your goal") },
  jobs: { "items.step": ["Step on the job map", ["define", "locate", "prepare", "confirm", "execute", "monitor", "modify", "conclude"]], "items.situation": "When the job comes up", "items.motivation": "What they want to do", "items.outcome": "The result they're after", "items.today": "What they use now", "items.imp": r5("Importance"), "items.sat": r5("How well it's served today"), "items.freq": r5("How often it comes up"), "items.kind": ["Kind of job", ["functional", "emotional", "social"]], "items.push": "What makes them want to switch", "items.hold": "What holds them back", "items.persona": "Optional persona id" },
  vpc: { "goal": "What the customer is trying to get done", "offer": "What you offer, in a few words", "promise": "The promise in one line", "needs.kind": "problem (they want it gone) or wish (they'd be glad to have it)", "needs.v": r5("How much it matters"), "answers.links": "Ids of the needs it answers", "answers.ev": ["Evidence: 1 a guess, 2 some, 3 proven", 1, 3] },
  opportunity: { "items.imp": ["Percent who said the need is very important", 0, 100], "items.sat": ["Percent who are very satisfied today", 0, 100], "items.n": "How many people answered. Under 30 is flagged as a hint", "items.asked": day("Date the survey went out. More than 6 months old is flagged") },
  ost: { "outcome": "The one outcome to move", "opps": "Opportunities: customer needs", "opps.importance": ["Importance, 0 to 10", 0, 10], "opps.satisfaction": ["Satisfaction today, 0 to 10", 0, 10], "opps.sols": "Solutions for this need", "opps.sols.impact": r5("Impact"), "opps.sols.conf": ["Confidence in percent", 0, 100], "opps.sols.effort": "Effort in person-weeks", "opps.sols.sent": null, "opps.sols.exps": "Tests of its assumptions", "opps.sols.exps.kind": "What the test checks, like Desirable, Viable, Feasible or Usable", "opps.sols.exps.pass": "What counts as a pass", "opps.sols.exps.state": "Planned, Running, Passed or Failed" },
  kano: { "respondents": "Number of people who answered", "items.c": "Answer counts by Kano category: M must-have, O performance, A delighter, I indifferent, R reverse, Q questionable" },
  competitors: { "x": "Id of the criterion for the chart's x axis", "y": "Id of the criterion for the chart's y axis", "criteria.w": "Weight customers give it", "players.us": "true for your own product", "players.s": "Scores 1 (far behind) to 5 (best in class), keyed by criterion id" },
  decisions: { "items.status": ["Status", ["proposed", "decided", "reversed"]], "items.door": ["two = easy to undo, one = hard to undo", ["two", "one"]], "items.date": day("Date"), "items.revisit": day("Date to check it was right"), "items.criteria.w": "Weight", "items.options.s": "Ratings 1 to 5, keyed by criterion id", "items.chosen": "Id of the option picked, or blank", "items.initId": null, "items.metricId": null },
  risk: { "view": null, "items.l": r5("Likelihood today"), "items.i": r5("Impact today"), "items.l2": r5("Likelihood once the plan is done"), "items.i2": r5("Impact once the plan is done"), "items.response": ["Response", ["Reduce", "Avoid", "Transfer", "Accept"]], "items.init": null, "items.prdId": null, "items.review": "The owner's next review date, YYYY-MM-DD. Past dates show as overdue", "items.trend": ["Which way the risk was heading at the last review", ["Rising", "Steady", "Falling"]] },
  aiuse: { "weights": "How much each rating counts, in percent. Leave out for 30 value, 20 feas, 20 data, 15 safe, 15 adopt", "items.volume": "Times the task is done a month", "items.minutes": "Minutes each time", "items.value": r5("Business value"), "items.feas": r5("How well today's models do it"), "items.data": r5("How ready the data is"), "items.safe": ["How cheap mistakes are, 1 (costly) to 5 (cheap)", 1, 5], "items.adopt": r5("How likely people are to use it"), "items.sens": ["Data it touches", ["public", "internal", "customer", "restricted"]], "items.mode": ["Leave blank for a suggestion", ["", "auto", "assist", "data", "none"]], "items.effort": "Effort in person-weeks", "items.pid": null },
  prioritize: INIT,
  pricing: { "survey": "One line per person with four prices: too cheap, cheap, expensive, too expensive. Example: 40, 90, 220, 350", "tiers.mix": "Percent of customers expected on this tier", "tiers.has": "What the tier includes" },
  market: { "years": "Years to reach the share you can win", "topDown": "Optional top-down market figure to compare with, in dollars a year", "weights": "How much each factor counts, in percent. Leave out for 35 size, 20 growth, 25 access, 20 fit", "items.customers": "Customers in the segment", "items.value": "What one is worth a year, in dollars", "items.serve": ["Percent you can serve today", 0, 100], "items.win": ["Percent of those you can win", 0, 100], "items.growth": r5("How fast it's growing"), "items.access": r5("How easy it is to reach"), "items.fit": r5("Fit with what you sell"), "items.source": "Where the count comes from" },
  roi: { "weekCost": "Cost of one person-week, in dollars", "team": "People building", "months": "Months to look ahead", "items.reach": "People reached per quarter", "items.effort": "Effort in person-weeks", "items.conf": ["Confidence in percent", 0, 100], "items.value": "Dollars a month per person who uses it", "items.adopt": ["Percent of people reached who use it", 0, 100], "items.run": "Running cost a month, in dollars", "items.srcId": null, "items.seg": null },
  review: { "question": "The decision as a question", "meeting": day("Meeting date"), "decideBy": day("Decision needed by"), "door": ["two = easy to undo, one = hard to undo", ["two", "one"]], "options.impact": r5("Impact"), "options.effort": r5("Effort"), "options.risk": ["Risk", ["Low", "Medium", "High"]], "rec": "Id of the recommended option", "why": "Why it's recommended", "needs": "What you need from the room", "out": "What's out of scope" },
  roadmap: { "lanes": "Now, Next and Later. Capacity is in person-weeks", "extras": "Items to add that aren't in the initiatives", "keepWonts": "true to place items marked Won't", "pins": "Optional: initiative id to now, next or later, to place it by hand", "order": null, "out": null },
  prd: { "nonGoals": "What it won't try to do", "stories.ac": "Acceptance criteria as Given, When, Then lines", "stories.pri": ["Priority", PRI], "metrics.track": "true if you can measure it today", "risks.likelihood": r5("Likelihood"), "risks.impact": r5("Impact"), "launch.date": day("Launch date"), "ai": "Optional AI spec. Set on to true to include it" },
  stories: { "items.as": "Who", "items.want": "What they want", "items.so": "Why", "items.pts": "Story points", "items.pri": ["Priority", PRI], "items.dep": "What has to happen first, or blank", "items.ac": "Acceptance criteria" },
  estimate: { "people": "Who votes", "items.votes": "Votes keyed by person id: 0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100 or ?", "items.final": "Agreed size, once the team has talked", "items.blId": null },
  backlog: BACK,
  velocity: { "window": "Recent sprints to average", "weeks": "Weeks per sprint", "start": day("Start of the next sprint"), "useBacklog": null, "remaining": "Points left to do", "sprints": "Finished sprints, oldest first", "sprints.committed": "Points planned", "sprints.done": "Points finished", "sprints.added": "Points added mid-sprint" },
  deps: { "nodes": "Work items", "nodes.ext": "true if another team or vendor does it", "nodes.roam": ["Status of outside work", ["", "Resolved", "Owned", "Accepted", "Mitigated"]], "nodes.when": "When it's expected", "nodes.pts": "Story points", "nodes.bkId": null, "edges": "What waits on what: to waits on from", "edges.from": "Id of the item that must finish first", "edges.to": "Id of the item that waits" },
  sprint: { "goal": "Sprint goal", "len": "Working days in the sprint", "team.off": "Days off in the sprint", "picked": "Ids of the backlog items to commit, or null to fill from the top", "burn": "Points left at each stand-up, oldest first" },
  agents: { "roles": "People who oversee the crews", "crews.auto": ["draft = a person acts, review = acts after approval, act = acts within limits", ["draft", "review", "act"]], "crews.data": ["Data it touches", ["public", "internal", "customer", "restricted"]], "crews.dir": "Role id that directs it", "crews.app": "Role id that approves its work", "crews.lim": "Role id that sets its limits", "crews.esc": "Role id that takes escalations", "crews.publish": "Can send outside the team", "crews.prod": "Can change live systems", "crews.spend": "Can spend money", "crews.spawn": "Can start other agents", "crews.log": "Logs its sources and assumptions", "crews.handback": "Hands back when unsure", "crews.screen": "Removes personal details before anything leaves", "crews.gate": "Review gate in a sentence", "crews.reach": "What it can read and write", "crews.judge": "Optional automated review threshold, its owner and its spot checks", "crews.hitl": "Optional numbers for when it should ask a person: cost of an error 1 to 5, how reversible 1 to 5, accuracy as a fraction" },
  evals: { "minN": "Fewest cases per criterion to trust a result", "golden": "Size of the test set: how many kinds of request, risk and how answers are judged", "golden.risk": ["Risk", ["low", "medium", "high"]], "golden.method": ["How answers are judged", ["exact_match", "llm_as_judge", "hybrid"]], "criteria.kind": ["cases = pass rate from the cases, lower = keep under target, higher = keep over target", ["cases", "lower", "higher"]], "criteria.weight": "Weight", "criteria.bar": "Pass rate needed, in percent, for kind cases", "criteria.target": "Target number, for lower and higher", "criteria.actual": "Measured number, for lower and higher", "cases.critId": "Id of the criterion it tests", "cases.result": ["Result", ["untested", "pass", "fail"]], "cases.critical": "true if one failure should block shipping", "initId": null },
  launch: { "launch": day("Launch day"), "items.area": ["Area", ["Product", "Quality", "Support", "Marketing", "Legal and privacy", "Operations", "Measurement"]], "items.due": day("Due date"), "items.status": ["Status", ["todo", "doing", "done", "na"]], "items.blocker": "true if the release can't go without it", "stages": "Rollout steps", "stages.share": "Percent of users in this step", "stages.start": day("Start date"), "stages.stop": "What would make you stop", "initId": null, "metricId": null, "guardId": null, "items.riskId": null, "items.gate": null },
  northstar: { "nsId": "Id of the North Star metric in kpi.metrics", "why": "Why it shows customer value", "inputs.kpiId": "Id of its metric in kpi.metrics", "inputs.kind": ["Kind of input", ["Breadth", "Depth", "Frequency", "Efficiency"]], "inputs.weight": r5("Influence"), "inputs.levers": null },
  okr: { "start": day("Period start"), "end": day("Period end"), "objectives.krs": "Key results", "objectives.krs.baseline": "Value at the start", "objectives.krs.target": "Value to reach", "objectives.krs.current": "Value now", "objectives.krs.conf": ["Confidence of getting there, 1 to 10", 1, 10], "objectives.inits": null },
  funnel: { "stages": "Exactly five, in order: acquisition, activation, retention, revenue, referral", "stages.def": "What counts at this stage", "stages.now": "Count this period", "stages.last": "Count last period, or null", "stages.target": "Target percent converting from the stage before, or null", "stages.levers": null },
  experiments: { "items.change": "What you'll change", "items.who": "Who sees it", "items.result": "What should happen", "items.metric": "Success metric", "items.baseline": "Today's rate, in percent", "items.mde": "Smallest lift worth finding, in percent of today's rate", "items.traffic": "Visitors a day, both versions together", "items.conf": ["Confidence, in percent", [90, 95, 99]], "items.power": ["Power, in percent", [80, 90]], "items.status": ["Status", ["planned", "running", "done"]], "items.start": day("Start date"), "items.nA": "Visitors in the current version", "items.cA": "Conversions in the current version", "items.nB": "Visitors in the new version", "items.cB": "Conversions in the new version", "items.metricId": null, "items.initId": null },
  kpi: KPI,
  update: { "audience": ["Who it's for", ["Investors", "Leadership", "Board", "Team", "Customers"]], "overall": ["Overall status", ["On track", "At risk", "Off track"]], "sender": "Name to sign with, or blank", "metrics.dir": ["up if higher is better, down if lower is", ["up", "down"]], "metrics.prev": "Last period", "metrics.current": "This period", "risks.level": ["Level", ["Low", "Medium", "High"]], "decisions.by": "Who decides", "asks.who": "Who could help", "metrics.kpiId": null, "decisions.decId": null },
  survey: { "audience": ["Who it's for", ["Investors", "Advisors", "Leadership", "Customers", "Team"]], "sent": "Number of people asked", "questions.type": ["nps = 0 to 10 would you recommend, scale = 1 to 5, choice = pick one, open = written answer", ["nps", "scale", "choice", "open"]], "questions.options": "For choice, the options separated by commas", "responses.who": "Kind of respondent. Leave out names", "responses.a": "Answers keyed by question id", "themes.words": "Words that mark the theme, separated by commas" },
  timeaudit: { "week": "Hours in a normal week", "target": "Target mix, in percent", "items.kind": ["Kind of time. discovery means time with customers", ["admin", "delivery", "strategy", "discovery"]], "items.hours": "Hours a week", "items.ai": ["auto = AI could do most of it, assist = AI drafts and a person checks, none = stays with the person", ["auto", "assist", "none"]], "lost": "Hidden costs, like unplanned meetings" },
  retro: { "format": ["wwi = went well, didn't go well, try next; ssc = start, stop, continue; 4l = liked, learned, lacked, longed for", ["wwi", "ssc", "4l"]], "useSprint": null, "committed": "Points planned", "done": "Points finished", "prevMood": "Last retro's check-in average, 1 to 5", "mood": "How many people gave each rating, from 1 to 5: five counts", "ai": "Optional check of time saved by AI agents", "notes.col": "Column number in the format, starting at 0", "actions.prev": "true if it was carried from the last retro", "actions.due": day("Due date"), "actions.noteId": null },
  bmc: { "blocks": "The nine blocks. revenue and costs carry monthly amounts" },
  swot: { "s": "Strengths", "w": "Weaknesses", "o": "Opportunities", "t": "Threats", "s.w": r5("Weight"), "w.w": r5("Weight"), "o.w": r5("Weight"), "t.w": r5("Weight"), "t.l": r5("Likelihood"), "o.l": r5("Likelihood"), "moves": "Moves: so uses strengths on opportunities, wo fixes weaknesses to reach them, st defends against threats, wt protects" },
};
for (const b of ["segments", "vp", "channels", "relationships", "revenue", "resources", "activities", "partners", "costs"]) {
  F.bmc[`blocks.${b}.ev`] = ["Evidence: 1 a guess, 2 some, 3 proven", 1, 3]; F.bmc[`blocks.${b}.imp`] = r5("Importance"); F.bmc[`blocks.${b}.amt`] = "Dollars a month";
  F.bmc[`blocks.${b}.personaId`] = null; F.bmc[`blocks.${b}.test`] = "How you'll find out if it's true"; F.bmc[`blocks.${b}.seg`] = "Ids of the segments it's for";
}
// Objects whose keys are the user's own ids, so any key is allowed.
export const KEYED = { competitors: { "players.s": "number" }, decisions: { "items.options.s": "number" }, stakeholders: { "people.st": "number" }, estimate: { "items.votes": null }, survey: { "responses.a": null }, roadmap: { pins: "string" } };
F.stakeholders = { "people.inf": r5("Influence"), "people.int": r5("Interest"), "people.st": "View of each initiative, keyed by initiative id: -2 opposed, -1 skeptical, 0 neutral, 1 supportive, 2 champion", "people.moves": "What they need to see to come on board", "people.prev": ["Overall stance at your last check, -2 opposed to 2 champion. Leave out if you haven't checked before", -2, 2], "people.prevOn": "Date of that last check, YYYY-MM-DD" };

export const merge = (list) => { const m = {}; for (const x of list) for (const [k, v] of Object.entries(x || {})) if (m[k] === undefined || m[k] === "" || m[k] === null || (Array.isArray(m[k]) && !m[k].length)) m[k] = v; return m; };
export function schemaOf(v, p, notes, keyed) {
  const note = notes[p], [desc, a, b] = Array.isArray(note) ? note : [note];
  const d = desc ? { description: desc } : {};
  if (p in keyed) return { type: "object", ...d, additionalProperties: keyed[p] ? { type: keyed[p] } : true };
  if (Array.isArray(v)) {
    const objs = v.filter((x) => x && typeof x === "object" && !Array.isArray(x));
    const items = objs.length ? schemaOf(merge(objs), p, { ...notes, [p]: undefined }, keyed) : v.length && !Array.isArray(v[0]) ? { type: typeof v[0] } : v.length ? { type: "array" } : {};
    return { type: "array", ...d, items };
  }
  if (v && typeof v === "object") return { type: "object", ...d, properties: Object.fromEntries(Object.entries(v).filter(([k]) => notes[p ? `${p}.${k}` : k] !== null).map(([k, x]) => [k, schemaOf(x, p ? `${p}.${k}` : k, notes, keyed)])) };
  if (Array.isArray(a)) return { type: typeof a[0], ...d, enum: a };
  if (typeof a === "number") return { type: "number", ...d, minimum: a, maximum: b };
  if (typeof v === "number") return { type: "number", ...d };
  if (typeof v === "boolean") return { type: "boolean", ...d };
  return v === null || v === undefined ? { ...d } : { type: "string", ...d };
}


// ---- What a tool needs, as a list, and a check of someone's data before the tool runs ----
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const blank = (v) => v === undefined || v === null || v === "";
const FROM = { initiatives: "prioritize", risks: "risk" }; // a key that holds another tool's data under its own word
const toolOf = (k) => FROM[k] || k;
// Input a tool can also take that its made-up example doesn't show.
const MORE = {
  launch: { rai: "The rai tool's input. It sets the status of the responsible AI gate." },
};
// Meanings for fields whose names don't say enough on their own.
const ALSO = {
  agents: { "crews.judge.on": "true to use an automated reviewer", "crews.judge.what": "What the reviewer checks", "crews.judge.score": "Score out of 100 that lets work skip a person", "crews.judge.review": day("Date to look at the threshold again"), "crews.judge.spot": "Percent of passed work a person spot checks", "crews.judge.spotN": "Spot checks done", "crews.judge.spotMiss": "Spot checks where the reviewer passed work a person rejected", "crews.judge.plant": "Errors planted on purpose", "crews.judge.plantCaught": "Planted errors that reviewers caught",
    ...Object.fromEntries(["customers", "money", "safety", "trust"].map((k) => [`crews.judge.${k}`, `true if work that touches ${k} always goes to a person`])),
    "crews.hitl.on": "true to work out when it should ask a person", "crews.hitl.cost": ["What a mistake costs, 1 (little) to 5 (a lot)", 1, 5], "crews.hitl.rev": ["How easy it is to undo, 1 (can't be) to 5 (one click)", 1, 5], "crews.hitl.acc": ["How often it's right, as a fraction", 0, 1], "crews.hitl.sla": "Seconds a person has to answer", "crews.hitl.perDay": "Actions a day", "crews.hitl.trackN": "Actions a person has checked", "crews.hitl.trackOk": "Checked actions that were right", "crews.hitl.incidents": "Serious mistakes in the last 90 days" },
  interviews: { ...Object.fromEntries(["buyer", "admin", "user"].flatMap((k) => [[`plan.${k}.target`, "People to talk to"], [`plan.${k}.vary`, "What they should differ in"], [`guide.${k}.step`, "The step of the interview"], [`guide.${k}.follow`, "A follow-up question"]])) },
  retro: { "ai.on": "true to include it", "ai.well": "What AI helped with", "ai.misfires": "What went wrong with it", "ai.overrun": "Anything that ran over budget", "ai.est": "Hours you expected to save", "ai.actual": "Hours it saved", "ai.changes": "What to change next time" },
  swot: { "moves.so": "Use strengths on opportunities", "moves.wo": "Fix weaknesses to reach opportunities", "moves.st": "Use strengths against threats", "moves.wt": "Protect weak spots from threats" },
  kano: { "items.srcId": null }, opportunity: { "items.srcId": null }, vpc: { personaId: null },
  prd: { "launch.comms": "Who gets told and how", "metrics.baseline": "Value today", "metrics.target": "Value to reach", questions: "What's still open, one per line" },
  roadmap: { "lanes.now.capacity": "Person-weeks the team has", "lanes.next.capacity": "Person-weeks the team has", "lanes.later.capacity": "Person-weeks the team has", "extras.effort": "Effort in person-weeks", themes: "Optional: initiative id to a theme's name" },
};
for (const id of ["aifit", "dataready", "aicost", "rai", "aitrust", "drift"]) ALSO[id] = { settings: "Optional: the team's own weights and cutoffs. Leave out for the defaults" };
const noted = Object.fromEntries(Object.keys(F).map((id) => [id, { ...F[id], ...ALSO[id] }]));
// Answers a tool reads as something when they're left out, so the person hears about it.
const QUIET = {
  agents: [["crews", ["publish", "prod", "spend", "spawn"], "counted as no"]],
  launch: [["items", ["blocker"], "counted as not blocking the launch"]],
  timeaudit: [["items", ["ai"], "counted as AI drafting it when it's admin work, and as none otherwise"]],
  stakeholders: [["people", ["st"], "average_stance shows 0, which is not the same as neutral"]],
  sprint: [["team", ["off"], "counted as no days off"]],
};
export function assumed(id, input) {
  const own = isObj(input?.[id]) ? input[id] : input, out = [];
  for (const [list, keys, how] of QUIET[id] || []) for (const k of keys) {
    const rows = (Array.isArray(own?.[list]) ? own[list] : []).filter((x) => isObj(x) && (blank(x[k]) || (isObj(x[k]) && !Object.keys(x[k]).length)));
    if (!rows.length) continue;
    const d = F[id][`${list}.${k}`], g = gist(Array.isArray(d) ? d[0] : d);
    out.push(`${g ? `${g} ("${k}")` : `"${k}"`} wasn't given for ${some(rows.map((x, i) => say(x.name || x.role || `row ${i + 1}`)), 4)}: ${how}.`);
  }
  return out;
}
export const copiedFrom = (id, r, input) => fromExample(input, shapeOf(id, r).sample, new Set(shapeOf(id, r).fields.flatMap((f) => f.options || [])));

// Runs the tool quietly and says whether it gives a whole answer: null if it does, or why not.
const holes = (html) => (String(html).replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").match(/\b(undefined|NaN)\b/g) || []).length;
function breaks(id, r, input) {
  try {
    const s = withBlanks(id, structuredClone(input), { numbers: false });
    if (r.valid && !r.valid(s)) return "shape";
    const raw = r.run(s), html = r.report ? r.report(s, raw) : "";
    // health compares progress with time gone, so it has no value before a goal's period starts.
    const lost = JSON.stringify(raw, (k, v) => (typeof v === "number" && !Number.isFinite(v) && k !== "health" ? "\u0000" : v)).includes("\\u0000");
    return holes(html) || lost ? "gaps" : null;
  } catch { return "error"; }
}
const drop = (v, path) => { const [k, ...rest] = path; if (Array.isArray(v)) return v.forEach((x) => drop(x, path)); if (!isObj(v)) return; if (rest.length) drop(v[k], rest); else delete v[k]; };

// The parts of a tool's input, worked out once from its own example. A part or field is needed when the tool can't give a whole answer without it.
const known = new Map();
export function shapeOf(id, r) {
  if (known.has(id)) return known.get(id);
  const sample = JSON.parse(JSON.stringify(r.sample())), others = Object.keys(sample).filter((k) => k !== id);
  const wrapped = isObj(sample[id]) && others.length > 0 && !("title" in sample) && !("outcome" in sample);
  const own = id === "roadmap" ? { ...sample[id], extras: [{ id: "", name: "", effort: 0 }] } : wrapped ? sample[id] : sample, notes = noted[id] || {};
  // An undescribed tool is a big one, so only its top level is tried.
  const without = (path) => { if (!F[id] && path.length > 1) return false; const s = structuredClone(sample); drop(s, wrapped ? [id, ...path] : path); return !!breaks(id, r, s); };
  const fields = [];
  (function list(node, path, shown) {
    for (const [k, n] of Object.entries(node.properties || {})) {
      const p = [...path, k], at = shown ? `${shown}.${k}` : k, sub = n.type === "array" ? n.items : n, deeper = !!sub?.properties;
      if (k !== "id") fields.push({ path: at + (n.type === "array" && deeper ? "[]" : ""), type: n.type === "array" ? (deeper ? "list" : `list of ${{ string: "text", number: "numbers", array: "rows" }[n.items?.type] || "values"}`) : { string: "text", object: "group", boolean: "true or false" }[n.type] || n.type || "text or number",
        ...(without(p) ? { needed: true } : {}), ...(n.description ? { meaning: n.description } : {}), ...(n.enum ? { options: n.enum } : {}), ...(n.minimum !== undefined ? { min: n.minimum, max: n.maximum } : {}) });
      if (deeper) list(sub, p, at + (n.type === "array" ? "[]" : ""));
    }
  })(schemaOf(merge([own]), "", notes, KEYED[id] || {}), [], "");
  const parts = wrapped ? others.map((k) => { const s = structuredClone(sample); delete s[k]; return { key: k, tool: isObj(sample[k]) && !sample[k].docs ? toolOf(k) : null, needed: !!breaks(id, r, s) }; }) : [];
  const out = { sample, own, wrapped, bare: wrapped && !!r.valid && !!r.valid(structuredClone(own)), parts, more: MORE[id] || {}, fields, described: !!F[id] };
  known.set(id, out);
  return out;
}

export const fieldData = (id, r) => { const s = shapeOf(id, r); return { ...(s.wrapped ? { own_data_under: id, other_keys: s.parts.map((p) => ({ key: p.key, needed: p.needed, ...(p.tool ? { same_input_as: p.tool } : {}) })) } : {}), ...(Object.keys(s.more).length ? { also_takes: s.more } : {}), fields: s.fields }; };
export function fieldText(id, r) {
  const s = shapeOf(id, r), need = s.parts.filter((p) => p.needed), may = s.parts.filter((p) => !p.needed), same = (p) => (p.tool ? `${p.key} (same input as ${p.tool})` : p.key);
  const top = !s.wrapped ? [] : [`Put the tool's own data under "${id}".${need.length ? ` Also needed: ${need.map(same).join(", ")}.` : ""}${may.length ? ` Optional, from other tools: ${may.map(same).join(", ")}.` : ""}`];
  const line = (f) => `- ${f.path}: ${f.type}${f.needed ? ", needed" : ""}${f.meaning ? `. ${f.meaning}` : ""}${f.options ? `. One of: ${f.options.map((o) => (o === "" ? "blank" : o)).join(", ")}` : ""}`;
  return [...top, ...Object.entries(s.more).map(([k, d]) => `Also takes ${k}: ${d}`),
    `Fields${s.wrapped ? ` of ${id}` : ""}. The tool can't give a whole answer without the ones marked needed.`, ...s.fields.map(line),
    s.described ? "A field with no explanation means what its name says. In a list, id is any short text that's different for each row." : "These fields have no explanations yet, so go by the example."].join("\n");
}

const words = (s) => String(s).toLowerCase().match(/[a-z0-9]+/g) || [];
const near = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return d[a.length][b.length]; };
const say = (v) => (typeof v === "string" ? `"${v.slice(0, 40)}"` : Array.isArray(v) ? "a list" : isObj(v) ? "a group of fields" : String(v));
const LABELS = ["name", "title", "text", "label"];
const realDay = (v) => { const d = String(v).slice(0, 10), t = Date.parse(d); return /^\d{4}-\d{2}-\d{2}/.test(String(v)) && Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === d; };
const gist = (d) => { if (/^(true|optional|up|leave|id of|ids of)\b/i.test(d || "") || / = /.test(d || "")) return ""; const m = String(d || "").split(/[,:;(?]|\.(?:\s|$)| = /)[0].trim(); return m && m.length <= 60 ? m : ""; };
const some = (list, n = 5) => list.slice(0, n).join(", ") + (list.length > n ? ` and ${list.length - n} more` : "");

// Says in plain words what's wrong with someone's data, what's left out and what to look at. The tool's own answer is not returned.
export function checkInput(id, name, r, input) {
  const s = shapeOf(id, r), problems = [], notes = [], gaps = new Map();
  // Names a field by what it means, with the word the tool uses for it: Likelihood today ("l").
  const call = (k, n) => { const g = gist(n?.description); return g && words(g).join("") !== k.toLowerCase() ? `${g} ("${k}")` : `"${k}"`; };
  const needed = new Set(s.fields.filter((f) => f.needed).map((f) => f.path));
  const miss = (path, label, row) => { if (!gaps.has(path)) gaps.set(path, { path, label, rows: [] }); if (row) gaps.get(path).rows.push(row); };
  const lengths = new Map(); // how many rows each list has, so "every row" can say so
  const plain = (n, k, v, where) => {
    const at = `${where}${call(k, n)}`;
    if (n.type === "number") {
      if (typeof v !== "number") { if (typeof v === "string" && v.trim() && Number.isFinite(+v)) { notes.push(`${at} is text (${say(v)}). Send it as a number, without quotes.`); v = +v; } else return problems.push(`${at} is ${say(v)}. It needs a plain number${n.minimum !== undefined ? ` from ${n.minimum} to ${n.maximum}` : ", without units or symbols"}.`); }
      if (n.minimum !== undefined && (v < n.minimum || v > n.maximum)) problems.push(`${at} is ${v}. It goes from ${n.minimum} to ${n.maximum}${n.maximum === 1 && v > 1 && v <= 100 ? `, so write ${v}% as ${v / 100}` : ""}.`);
    } else if (/as \{ name/.test(n.description || "") && isObj(v)) return;
    else if (n.enum) { if (!n.enum.includes(v)) problems.push(`${at} is ${say(v)}. Use one of: ${n.enum.filter((o) => o !== "").join(", ")}${n.enum.includes("") ? ", or leave it blank" : ""}.${/ = |^up if/.test(n.description || "") ? ` Here ${n.description}.` : ""}`); }
    else if (n.type === "boolean") { if (typeof v !== "boolean") problems.push(`${at} is ${say(v)}. It needs true or false.`); }
    else if (n.type === "string") {
      if (typeof v === "object") problems.push(`${at} is ${say(v)}. It needs text.`);
      else if (/YYYY-MM-DD/.test(n.description || "") && !realDay(v)) problems.push(`${at} is ${say(v)}. Write a real date as year, month, day, like 2027-01-31.`);
    }
  };
  function walk(v, n, noteOf, path, where, row, top) {
    const props = n.properties;
    if (!props || !Object.keys(props).length) return;
    if (s.described || !path || top) for (const [k, x] of Object.entries(v)) {
      const at = path ? `${path}.${k}` : k, note = at.replace(/\[\]/g, "");
      if (Object.hasOwn(props, k) || k === "id" || noteOf[note] === null || notes.length > 40) continue;
      const guess = Object.entries(props).map(([p, q]) => [p, q, near(k.slice(0, 40).toLowerCase(), p.toLowerCase()), words(q.description).slice(0, 6).includes(k.toLowerCase()) || (LABELS.includes(k) && LABELS.includes(p))]).filter(([p, , d, w]) => v[p] === undefined && (w || d <= Math.max(1, Math.floor(Math.min(p.length, k.length) / 3)))).sort((a, b) => b[3] - a[3] || a[2] - b[2])[0];
      const text = `${where}"${k.slice(0, 40)}" isn't one of this ${top || "tool"}'s fields, so it's probably ignored.${guess ? ` Did you mean ${call(guess[0], guess[1])}?` : ""}`;
      if (!notes.includes(text)) notes.push(text);
    }
    for (const [k, q] of Object.entries(props)) {
      if (k === "id") continue;
      const at = path ? `${path}.${k}` : k, x = v[k], list = q.type === "array", rows = list && !!q.items?.properties, full = at + (rows ? "[]" : "");
      if (blank(x)) { if (!(q.enum || []).includes("") || needed.has(full)) miss(top ? `${top}.${full}` : full, `${call(k, q)}${!row && path ? ` in ${path}` : ""}`, row); continue; }
      if (list) {
        if (!Array.isArray(x)) { problems.push(`${where}${call(k, q)} is ${say(x)}. It needs a list.`); continue; }
        if (!rows) continue;
        const ids = new Set();
        lengths.set(full, (lengths.get(full) || 0) + x.length);
        x.forEach((o, i) => {
          const nm = isObj(o) && [o.name, o.title, o.text, o.q, o.want, o.job, o.need].find((t) => typeof t === "string" && t.trim()), lab = `row ${i + 1} of ${k}${nm ? `, ${say(nm)}` : ""}`;
          if (!isObj(o)) return problems.push(`${where}${lab} is ${say(o)}. Each row needs its own fields, like ${Object.keys(q.items.properties).filter((f) => f !== "id").slice(0, 3).map((f) => `"${f}"`).join(", ")}.`);
          if (o.id !== undefined) { if (ids.has(o.id)) problems.push(`${where}${lab} has the same id (${say(o.id)}) as an earlier row. Give each row its own.`); ids.add(o.id); }
          walk(o, q.items, noteOf, full, `${where}${lab}: `, nm ? say(nm) : `row ${i + 1} of ${k}`, top);
        });
      } else if (q.type === "object") {
        if (!isObj(x)) problems.push(`${where}${call(k, q)} is ${say(x)}. It needs a group of fields${q.properties ? `, like ${some(Object.keys(q.properties), 3)}` : ""}.`);
        else if (q.properties) walk(x, q, noteOf, at, `${where}${k}: `, row, top);
        else if (q.additionalProperties?.type === "number") Object.entries(x).forEach(([kk, y]) => { if (!blank(y) && !Number.isFinite(+y)) problems.push(`${where}${k}, ${kk} is ${say(y)}. It needs a plain number.`); });
      } else plain(q, k, x, where);
    }
  }
  if (!isObj(input)) return { ready: false, problems: [`The input is ${say(input)}. It needs to be a JSON object.`], left_out: [], notes: [] };
  let own = input;
  if (s.wrapped) {
    if (isObj(input[id])) own = input[id];
    else if (!s.bare) { problems.push(`Put the tool's own data under "${id}"${s.parts.filter((p) => p.needed).map((p) => `, next to "${p.key}"`).join("")}.`); own = Object.keys(input).some((k) => s.own[k] !== undefined) ? input : null; }
  }
  if (own) walk(own === input && s.wrapped ? Object.fromEntries(Object.entries(input).filter(([k]) => k === id || (!s.parts.some((p) => p.key === k) && !s.more[k]))) : own, schemaOf(merge([s.own]), "", noted[id] || {}, KEYED[id] || {}), noted[id] || {}, "", "", null, "");
  if (s.wrapped) {
    for (const p of s.parts) {
      if (input[p.key] === undefined) { if (p.needed) problems.push(`"${p.key}" is missing.${p.tool ? ` It takes the same input as ${p.tool}${id === "roadmap" ? ", and { items: [] } is fine when the work is in extras" : ""}.` : ""}`); continue; }
      if (!p.tool || !F[p.tool] || !isObj(input[p.key]) || !isObj(s.sample[p.key]) || s.sample[p.key].docs) continue;
      const before = new Set(gaps.keys());
      walk(input[p.key], schemaOf(merge([s.sample[p.key]]), "", noted[p.tool], KEYED[p.tool] || {}), noted[p.tool], "", `${p.key}, `, null, p.key);
      for (const g of [...gaps.keys()]) if (!before.has(g)) gaps.delete(g); // the other tool's own check says what it still needs
    }
    if (own !== input) for (const k of Object.keys(input)) if (k !== id && !s.parts.some((p) => p.key === k) && !s.more[k]) notes.push(`"${k}" isn't a key ${name} reads, so it's probably ignored.${s.own[k] !== undefined ? ` Did you mean to put it under "${id}"?` : ""}`);
  }
  // Fields missing from the same rows share one line.
  const left = [], alike = new Map();
  for (const g of gaps.values()) {
    const rows = [...new Set(g.rows)], at = g.path.slice(0, g.path.lastIndexOf("[]") + 2), all = rows.length > 1 && g.rows.length === lengths.get(at);
    const place = !g.rows.length ? "" : all ? `every row of ${at.replace(/\[\]/g, "")}` : some(rows, 3);
    if (needed.has(g.path)) problems.push(`${g.label} is missing${place ? ` in ${place}` : ""}. The tool can't give a whole answer without it.`);
    else alike.set(place, [...(alike.get(place) || []), g.label]);
  }
  for (const [place, l] of alike) left.push(`${place ? `${place[0].toUpperCase()}${place.slice(1)}: ` : ""}${l.join(", ")}`);
  if (id === "funnel" && Array.isArray(own?.stages) && own.stages.length !== 5) problems.unshift(`"stages" has ${own.stages.length} ${own.stages.length === 1 ? "row" : "rows"}. It needs all five, in order: acquisition, activation, retention, revenue, referral. Leave a count out if they don't have it.`);
  if (own && !problems.length) {
    const rows = [...needed].filter((p) => /^\w+\[\]$/.test(p)).map((p) => p.slice(0, -2));
    if (id === "roadmap" && !own.extras?.length && !input.initiatives?.items?.length) problems.push("There's nothing to place yet: extras and initiatives are both empty.");
    else if (rows.length ? rows.every((k) => !own[k]?.length) : !Object.values(own).some((v) => !blank(v) && (typeof v !== "object" || Object.values(v).some((x) => !blank(x))))) problems.push(`There's nothing to work on yet${rows.length ? `: ${some(rows)} ${rows.length > 1 ? "are" : "is"} empty` : ""}.`);
  }
  if (!problems.length) { const b = breaks(id, r, input); if (b) problems.push(`${name} can't give a whole answer from this yet.${left.length ? " The most likely cause is something left out, listed below." : " Compare it with the made-up example."}`); }
  notes.push(...assumed(id, input));
  const copied = copiedFrom(id, r, input);
  if (copied.length) notes.push(`${copied.length === 1 ? "One entry matches" : `${copied.length} entries match`} the toolkit's made-up example (${some(copied.map((x) => say(x)), 3)}). Take ${copied.length === 1 ? "it" : "them"} out unless the user gave ${copied.length === 1 ? "it" : "them"}.`);
  return { ready: !problems.length, problems, left_out: left, notes };
}
export function checkText(name, c) {
  const part = (h, l, n = 15) => (l.length ? `\n\n${h}\n${l.slice(0, n).map((x) => `- ${x[0].toUpperCase()}${x.slice(1)}`).join("\n")}${l.length > n ? `\n- And ${l.length - n} more.` : ""}` : "");
  return `${c.ready ? `Ready: ${name} can run on this data.` : `Not ready yet: fix ${c.problems.length === 1 ? "this" : "these"} before running ${name}.`}${part("To fix:", c.problems)}${part("Left out. The tool runs without these, but its answer is thinner:", c.left_out)}${part("Worth a look:", c.notes)}\n\nThis was only a check, so the tool's answer isn't here.${c.problems.length || c.left_out.length ? " Ask the user for what's missing instead of guessing it." : ""}`;
}
