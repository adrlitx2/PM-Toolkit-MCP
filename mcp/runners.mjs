// What the MCP server can run: each toolkit tool whose math lives in a plain model file.
// sample() gives the input shape (the same made-up example the live tool opens with); run(input) returns the result.
import { desc } from "../app/lib/checks.js";
import * as AG from "../app/lib/agents-model.js";
import * as AU from "../app/lib/aiuse-model.js";
import * as BM from "../app/lib/bmc-model.js";
import * as CM from "../app/lib/competitor-model.js";
import * as DL from "../app/lib/decision-model.js";
import * as EV from "../app/lib/eval-model.js";
import * as EX from "../app/lib/exp-model.js";
import * as FN from "../app/lib/funnel-model.js";
import * as JB from "../app/lib/job-model.js";
import * as JM from "../app/lib/journey-model.js";
import * as KP from "../app/lib/kpi-model.js";
import * as LC from "../app/lib/launch-model.js";
import * as MK from "../app/lib/market-model.js";
import * as OK from "../app/lib/okr-model.js";
import * as PA from "../app/lib/persona-model.js";
import * as PR from "../app/lib/pricing-model.js";
import * as PS from "../app/lib/problem-model.js";
import * as RT from "../app/lib/retro-model.js";
import * as TA from "../app/lib/timeaudit-model.js";
import * as IV from "../app/lib/interview-model.js";
import * as AS from "../app/lib/aispec-model.js";
import * as AF from "../app/lib/aifit-model.js";
import * as DR from "../app/lib/dataready-model.js";
import * as AC from "../app/lib/aicost-model.js";
import * as RA from "../app/lib/rai-model.js";
import * as TR from "../app/lib/aitrust-model.js";
import * as DF from "../app/lib/drift-model.js";
import * as RK from "../app/lib/risk-model.js";
import * as RM from "../app/lib/roadmap-model.js";
import * as I from "../app/lib/initiatives.js";
import * as ST from "../app/lib/story-model.js";
import * as SW from "../app/lib/swot-model.js";
import * as VP from "../app/lib/vpc-model.js";
import * as DP from "../app/lib/dep-model.js";
import * as OP from "../app/lib/opportunity-model.js";
import * as OS from "../app/lib/ost-model.js";
import * as KA from "../app/lib/kano-model.js";
import * as SH from "../app/lib/stakeholder-model.js";
import * as RO from "../app/lib/roi-model.js";
import * as PD from "../app/lib/prd-model.js";
import * as BL from "../app/lib/backlog-model.js";
import * as SP from "../app/lib/sprint-model.js";
import * as NS from "../app/lib/northstar-model.js";
import * as VE from "../app/lib/velocity-model.js";
import * as ES from "../app/lib/estimate-model.js";
import * as UP from "../app/lib/update-model.js";
import * as SV from "../app/lib/survey-model.js";
import * as RV from "../app/lib/review-model.js";
import { REPORTS as R } from "./reports.bundle.mjs";

const STATUS = ["Ready", "Almost", "Needs work"];
const storyOrder = (a, b) => (ST.PRI.indexOf(a.pri) * 10 + STATUS.indexOf(a.status)) - (ST.PRI.indexOf(b.pri) * 10 + STATUS.indexOf(b.status));

// Tools that read other tools' data take an object with one key per tool. The keys other than the tool's own
// are optional: leave one out and the tool works without it, as if that tool were empty.
const opt = (v, ok) => v === undefined || ok(v);
// A keyed input holds the tool's own object under its own id; a tool's own data can have a plain field of that name too.
const keyed = (v, k) => !!v && typeof v[k] === "object" && v[k] !== null && !Array.isArray(v[k]);
const one = (M, sample, fn, valid, rep) => ({ sample: M[sample], run: (s) => M[fn](s), valid, report: rep });
// Velocity: points nobody gave aren't zero points. Without them, the commitment and added-scope checks move to
// not_checked instead of reading as a fail or a pass, and those sprints stay blank.
function onlyGiven(v, a) {
  if (!a.sprints.length) return a;
  const given = v.sprints.filter((s) => s.committed !== "" || s.done !== ""), win = given.slice(-a.window), has = (k) => (s) => s[k] !== "" && s[k] != null;
  const com = win.filter(has("committed")), points = com.reduce((t, s) => t + (+s.committed || 0), 0), some = win.some(has("added")), not = [];
  let checks = a.checks, kept = a.kept, added = a.added;
  const at = (label) => checks.findIndex((c) => c[0] === label), KEEP = "The team finishes what it commits", ADD = "Scope added mid-sprint is small";
  if (!points) { checks = checks.filter((c) => c[0] !== KEEP); kept = null; not.push(`${KEEP}: ${com.length ? "the committed points add up to 0" : "no committed points were given"}`); }
  else if (com.length < win.length) {
    kept = com.reduce((t, s) => t + Math.max(0, +s.done || 0), 0) / points;
    checks = checks.map((c, i) => (i === at(KEEP) ? [KEEP, kept >= 0.8, `${Math.round(kept * 100)}% of committed points got done, counting the ${com.length} of the last ${win.length} sprints that had committed points`] : c));
  }
  if (!some) { checks = checks.filter((c) => c[0] !== ADD); added = null; not.push(`${ADD}: no added points were given`); }
  return { ...a, kept, added, checks, passed: checks.filter((c) => c[1]).length, ...(not.length ? { not_checked: not } : {}),
    sprints: a.sprints.map((s, i) => ({ ...s, committed: has("committed")(given[i]) ? s.committed : "", added: has("added")(given[i]) ? s.added : "" })) };
}

export const RUNNERS = {
  // Takes { agents, aiuse } so the AI use-case picker's picks show up as crews to add; a bare agents object still works.
  agents: {
    sample: () => ({ agents: AG.SAMPLE(), aiuse: AU.SAMPLE() }),
    valid: (v) => (v?.agents ? AG.validG(v.agents) && opt(v.aiuse, AU.validA) : AG.validG(v)),
    run: (s) => AG.analyze(s.agents || s, s.agents ? s.aiuse : undefined),
    report: (s, a) => R.agents(s.agents || s, a) },
  aiuse: { sample: AU.SAMPLE, valid: AU.validA, run: (s) => { const a = AU.analyze(s), need = a.items.filter((i) => i.missing.length).map((i) => ({ name: i.name, missing: i.missing }));
      return { ...a, ...(need.length ? { evidence_needed: need } : {}) }; }, report: (s, a) => R.aiuse(s, a) },
  timeaudit: one(TA, "SAMPLE", "analyze", TA.validT, (s, a) => R.timeaudit(s, a)),
  // Every person carries source "real" or "simulated"; only real people count as research in the checks and hand-offs.
  interviews: one(IV, "SAMPLE", "analyze", IV.validIV, (s, a) => R.interviews(s, a)),
  // The AI checks: a list of items answered question by question, with optional settings for the weights and cutoffs.
  aifit: one(AF, "SAMPLE", "analyze", AF.validF, (s, a) => R.aifit(s, a)),
  dataready: one(DR, "SAMPLE", "analyze", DR.validD, (s, a) => R.dataready(s, a)),
  aicost: one(AC, "SAMPLE", "analyze", AC.validC, (s, a) => R.aicost(s, a)),
  rai: one(RA, "SAMPLE", "analyze", RA.validRA, (s, a) => R.rai(s, a)),
  aitrust: one(TR, "SAMPLE", "analyze", TR.validT, (s, a) => R.aitrust(s, a)),
  drift: one(DF, "SAMPLE", "analyze", DF.validX, (s, a) => R.drift(s, a)),
  bmc: one(BM, "SAMPLE", "analyze", BM.validBM, (s, a) => R.bmc(s, a)),
  competitors: { sample: CM.SAMPLE, valid: CM.validC, run: (s) => ({ ranked: CM.rank(s), gaps: CM.gaps(s) }), report: (s, o) => R.competitors(s, o.ranked, o.gaps) },
  decisions: one(DL, "SAMPLE", "analyze", DL.validD, (s, a) => R.decisions(s, { metrics: [] }, a)),
  // Takes { deps, backlog, stories } so linked items take their titles and points from the backlog, as on the site; a bare deps object still works.
  deps: { sample: () => ({ deps: DP.SAMPLE(), backlog: BL.SAMPLE(), stories: ST.SAMPLE() }),
    valid: (v) => (v?.deps ? DP.validD(v.deps) && opt(v.backlog, BL.validB) && opt(v.stories, ST.validST) : DP.validD(v)),
    run: (s) => (s.deps ? DP.analyze(s.deps, s.backlog, s.stories || (s.backlog ? { items: [] } : undefined)) : DP.analyze(s)), report: (s, a) => R.deps(s.deps || s, a) },
  // Takes { evals, agents }: the agent controls planner's review thresholds show as automated judges, with how
  // often each is wrong on spot checks and how often reviewers catch planted errors. A bare evals object still works.
  evals: {
    sample: () => ({ evals: EV.SAMPLE(), agents: AG.SAMPLE() }),
    valid: (v) => (keyed(v, "evals") ? EV.validE(v.evals) && opt(v.agents, AG.validG) : EV.validE(v)),
    run: (s) => { const e = keyed(s, "evals") ? s.evals : s; const judges = keyed(s, "evals") && s.agents ? AG.analyze(s.agents).judges : []; const g = EV.golden(e); return { ...EV.analyze(e), judges, ...(g ? { golden_set: g } : {}) }; },
    report: (s, a) => R.evals(keyed(s, "evals") ? s.evals : s, a, a.judges || []) },
  // Takes { experiments, kpi } so each experiment's metric shows by its KPI dashboard name, as on the site. A bare object still works.
  experiments: { sample: () => ({ experiments: EX.SAMPLE(), kpi: KP.KSAMPLE() }),
    valid: (v) => !!(v?.experiments ? EX.validX(v.experiments) && opt(v.kpi, KP.validK) : EX.validX(v)),
    run: (s) => EX.analyze(s.experiments || s), report: (s, a) => R.experiments(s.experiments || s, (s.experiments && s.kpi) || { metrics: [] }, a) },
  funnel: one(FN, "SAMPLE", "analyze", FN.validF, (s, a) => R.funnel(s, a)),
  jobs: { sample: JB.SAMPLE, valid: JB.validJ, run: (s) => ({ items: s.items.map(JB.analyze).sort(desc("score")) }), report: (s, o) => R.jobs(s, o.items, []) },
  // Takes { journey, personas } so "Whose journey" names the persona from your personas, or a bare journey whose
  // persona is an object like { name, role }. A persona id with no personas sent names no one (never the sample's).
  journey: (() => {
    const parts = (s) => { const k = keyed(s, "journey") ? s.journey : s, list = keyed(s, "journey") && Array.isArray(s.personas?.items) ? s.personas.items : [];
      const p = k.persona && typeof k.persona === "object" ? k.persona : list.find((x) => x.id === k.persona);
      const persona = p && (p.name || p.role) ? { name: String(p.name || "the customer"), role: String(p.role || "") } : null;
      return { k: { ...k, persona: persona ? String(p.id || k.persona?.id || "persona") : "" }, persona }; };
    return { sample: () => ({ journey: JM.SAMPLE(), personas: PA.SAMPLE() }), valid: (v) => (keyed(v, "journey") ? JM.validJM(v.journey) && opt(v.personas, PA.validP) : JM.validJM(v)),
      run: (s) => { const { k } = parts(s), stages = k.stages.map(JM.analyze); return { stages, checks: JM.checks(k, stages) }; },
      report: (s, o) => { const { k, persona } = parts(s); return R.journey(k, o.stages, persona); } };
  })(),
  kpi: { sample: KP.KSAMPLE, valid: (v) => KP.validK(v) && (v.usage === undefined || Array.isArray(v.usage?.rows)),
    run: (s) => ({ metrics: s.metrics.map((m) => ({ ...m, ...KP.status(m) })), overall: KP.overall(s.metrics), ...(s.usage ? { usage: (({ features, ...u }) => ({ ...u, features: features.map(({ spark, ...f }) => ({ ...f, daily: spark })) }))(KP.usageOf(s.usage)) } : {}) }),
    report: (s) => R.kpi(s) },
  // Takes { launch, evals, kpi, rai, risks }: a blocker that came from a risk shows that risk's level, owner and next review from the risk matrix. the AI eval gate item takes its status from the eval scorecard, the responsible
  // AI gate from the audit, and the success metric its name from the KPI dashboard, as on the site. A bare launch object still works.
  launch: (() => {
    const synced = (s) => { const l = keyed(s, "launch") ? s.launch : s; if (!keyed(s, "launch") || (!s.evals && !s.rai)) return l;
      const g = s.evals ? EV.gate(s.evals) : null, rg = s.rai ? RA.gate(s.rai) : null;
      return { ...l, items: l.items.map((i) => (i.gate === "evals" && g ? { ...i, status: g.done ? "done" : "doing" } : i.gate === "rai" && rg ? { ...i, status: rg.done ? "done" : "doing" } : i)) }; };
    return { sample: () => ({ launch: LC.SAMPLE(), evals: EV.SAMPLE(), kpi: KP.KSAMPLE(), risks: RK.SAMPLE() }),
      valid: (v) => !!(keyed(v, "launch") ? LC.validL(v.launch) && opt(v.evals, EV.validE) && opt(v.kpi, KP.validK) && opt(v.rai, RA.validRA) && opt(v.risks, RK.validRisk) : LC.validL(v)),
      run: (s) => LC.analyze(synced(s), keyed(s, "launch") && s.risks ? s.risks.items : []), report: (s, a) => R.launch(synced(s), (keyed(s, "launch") && s.kpi) || { metrics: [] }, a) };
  })(),
  // Years sets the length of a yearly ramp, so keep it to a sensible plan.
  market: { sample: MK.SAMPLE, valid: MK.validM, run: (s) => { const m = MK.analyze({ ...s, years: Math.min(30, Math.max(1, Math.round(+s.years) || 3)) }), need = m.items.filter((i) => i.missing.length).map((i) => ({ name: i.name, missing: i.missing }));
      return { ...m, ...(need.length ? { evidence_needed: need } : {}) }; }, report: (s, o) => R.market({ ...s, years: Math.min(30, Math.max(1, Math.round(+s.years) || 3)) }, o) },
  // Takes { okr, initiatives, roadmap } so the check that every roadmap Now item serves a goal works as on the site; a bare okr object still works.
  okr: { sample: () => ({ okr: OK.SAMPLE(), initiatives: I.SAMPLE(), roadmap: RM.RSAMPLE() }),
    valid: (v) => !!(v?.okr ? OK.validO(v.okr) && opt(v.initiatives, I.validP) && opt(v.roadmap, RM.validR) : OK.validO(v)),
    run: (s) => (s.okr ? OK.analyze(s.okr, s.initiatives && s.roadmap ? RM.plan(s.roadmap, I.score(s.initiatives)).byLane.now : []) : OK.analyze(s)), report: (s, a) => R.okr(s.okr || s, a) },
  personas: { sample: PA.SAMPLE, valid: PA.validP, run: (s) => ({ items: s.items.map(PA.analyze).sort(desc("priority")) }), report: (s, o) => R.personas(s, o.items) },
  pricing: one(PR, "SAMPLE", "analyze", PR.validPr, (s, a) => R.pricing(s, a)),
  // Blank blend or weights fall back to the Balanced profile; each item says what it still needs and why it ranks where it does.
  prioritize: { sample: I.SAMPLE, valid: (v) => I.validP(v) && v.items.every((it) => it && typeof it === "object"),
    run: (s) => { const scored = I.score(s), d = I.withDefaults(s).defaulted, verdict = I.verdict(scored, d);
      // An unscored item keeps its place in the list but gets no rank number.
      const ranked = scored.map((r) => (r.evidence === "None" ? { ...r, rank: null, position: r.rank } : { ...r, position: r.rank }));
      return { verdict, ranked, evidence_needed: I.evidenceNeeded(scored), ...(d.length ? { defaults_used: d } : {}) }; },
    report: (s, o) => R.prioritize(s, o.ranked.map((r) => ({ ...r, rank: r.position }))) },
  problems: { sample: PS.SAMPLE, valid: PS.validPS, run: (s) => ({ items: s.items.map(PS.analyze).sort(desc("strength")) }), report: (s, o) => R.problems(s, o.items) },
  // Takes { retro, sprint, backlog, stories }: with all three, a retro set to use the sprint takes its points and
  // team size from sprint planning, as on the site. A bare retro object uses the numbers typed into it.
  retro: (() => {
    const nums = (s) => { const r = s.retro || s, manual = { committed: +r.committed || 0, done: +r.done || 0, goal: "", team: 0 };
      if (!s.retro || !s.sprint || !s.backlog) return manual;
      const sn = RT.sprintNums(s.sprint, s.backlog, s.stories || { items: [] });
      return r.useSprint ? sn : { ...manual, team: sn.team }; };
    return { sample: () => ({ retro: RT.SAMPLE(), sprint: SP.SAMPLE(), backlog: BL.SAMPLE(), stories: ST.SAMPLE() }),
      valid: (v) => !!(v?.retro ? RT.validRT(v.retro) && opt(v.sprint, SP.validSP) && opt(v.backlog, BL.validB) && opt(v.stories, ST.validST) : RT.validRT(v)),
      run: (s) => { const n = nums(s); return { ...RT.analyze(s.retro || s, n.team), sprint: n }; },
      report: (s, a) => R.retro(s.retro || s, a.sprint, a) };
  })(),
  risk: { sample: RK.SAMPLE, valid: RK.validRisk, run: (s) => ({ items: s.items.map(RK.analyze).sort(desc("before")) }), report: (s, o) => R.risk(s, o.items, {}) },
  roadmap: { sample: () => ({ roadmap: RM.RSAMPLE(), initiatives: I.SAMPLE() }), valid: (v) => RM.validR(v?.roadmap) && I.validP(v?.initiatives),
    run: (s) => RM.plan(s.roadmap, I.score(s.initiatives)), report: (s, o) => R.roadmap(s.roadmap, o) },
  stories: { sample: ST.SAMPLE, valid: ST.validST, run: (s) => ({ items: s.items.map(ST.analyze).sort(storyOrder) }), report: (s, o) => R.stories(s, o.items) },
  swot: one(SW, "SAMPLE", "analyze", SW.validS, (s, a) => R.swot(s, a)),
  vpc: one(VP, "SAMPLE", "analyze", VP.validV, (s, a) => R.vpc(s, a)),

  opportunity: { sample: OP.SAMPLE, valid: OP.validOp, run: (s) => ({ items: s.items.map(OP.analyze).sort((a, b) => (a.zone === "Needs data") - (b.zone === "Needs data") || b.score - a.score), evidence_needed: s.items.map(OP.analyze).filter((r) => r.missing).map((r) => ({ name: r.name, missing: r.missing })), zones: OP.ZONES.map(([zone, , meaning]) => ({ zone, meaning })) }), report: (s, o) => R.opportunity(s, o.items) },
  ost: { sample: OS.SAMPLE, valid: OS.validOST, run: (s) => OS.rank(s), report: (s, o) => R.ost(s, o) },
  kano: { sample: KA.SAMPLE, valid: KA.validKano, run: (s) => {
    const name = Object.fromEntries(KA.CATS.map(([k, n]) => [k, n]));
    return { items: s.items.map(KA.analyze).map((r) => ({ ...r, category: name[r.cat] || "No answers yet" })), categories: KA.CATS.map(([code, n, , meaning]) => ({ code, name: n, meaning })) };
  }, report: (s, o) => R.kano(s, o.items) },
  stakeholders: {
    sample: () => ({ stakeholders: SH.SAMPLE(), initiatives: I.SAMPLE() }),
    valid: (v) => SH.validSH(v?.stakeholders) && opt(v.initiatives, I.validP),
    run: (s) => {
      const people = s.stakeholders.people, cols = s.initiatives ? I.score(s.initiatives).slice(0, 5) : [];
      const stance = Object.fromEntries(SH.STANCE.map(([v, n]) => [v, n]));
      return {
        people: people.map((p) => ({ ...p, approach: SH.quad(p), average_stance: SH.avg(p), since_last_check: SH.shift(p).label || null, stances: Object.fromEntries(Object.entries(p.st || {}).map(([k, v]) => [k, stance[v]])) })),
        alignment: cols.map((c) => ({ id: c.id, name: c.name, rank: c.rank, alignment: SH.alignment(people, c.id) })),
        talk_first: SH.talkFirst(people, cols).map(({ p, c }) => ({ person: p.name, initiative: c.name, stance: stance[p.st[c.id]] })),
      };
    },
    report: (s) => R.stakeholders(s.stakeholders, s.initiatives ? I.score(s.initiatives).slice(0, 5) : []) },
  roi: {
    sample: () => ({ roi: RO.SAMPLE(), initiatives: I.SAMPLE(), risks: RK.SAMPLE(), market: MK.SAMPLE() }),
    valid: (v) => RO.validROI(v?.roi) && opt(v.initiatives, I.validP) && opt(v.risks, RK.validRisk) && opt(v.market, MK.validM),
    run: (s) => {
      const r = { ...s.roi, months: Math.min(120, Math.max(1, Math.round(+s.roi.months) || 24)) };
      const studio = s.initiatives?.items || [], per = s.risks ? RK.byInitiative(s.risks.items) : {};
      const rows = r.items.map((it) => { const src = studio.find((x) => x.id === it.srcId), over = RO.overridden(it, src); return { ...RO.calc(r, it, src, per[it.srcId]), ...(over.length ? { overridden: over } : {}) }; }).sort(desc("roi"));
      const notes = RO.rankingNotes(rows);
      const mc = s.market ? RO.marketCheck(rows, MK.analyze({ ...s.market, years: Math.min(30, Math.max(1, Math.round(+s.market.years) || 3)) })) : null;
      return { _mc: mc, ...(notes.length ? { notes } : {}), features: rows, market_check: mc && { yearly_value: mc.yearly, can_win: mc.som, fits: mc.fits, tied_to_segments: mc.tied, over_segment: mc.over.map(({ r: f, s: g }) => ({ feature: f.name, segment: g.name })) } };
    },
    report: (s, o) => R.roi(s.roi, o.features, o._mc) },
  prd: {
    sample: () => { const p = PD.SAMPLE(); return { prd: p.docs[p.current], initiative_id: p.current, initiatives: I.SAMPLE(), roadmap: RM.RSAMPLE() }; },
    valid: (v) => v?.prd && typeof v.prd === "object" && opt(v.initiatives, I.validP) && opt(v.roadmap, RM.validR),
    run: (s) => {
      const d = { ...PD.blank(), ...s.prd, launch: { ...PD.blank().launch, ...(s.prd.launch || {}) } };
      const ranked = s.initiatives ? I.score(s.initiatives) : [], it = ranked.find((r) => r.id === s.initiative_id);
      let lane = null;
      if (it && s.roadmap) { const placed = RM.plan(s.roadmap, ranked); const k = ["now", "next", "later", "out"].find((l) => placed.byLane[l].some((x) => x.id === it.id)); lane = k === "out" ? "Not planned" : k ? s.roadmap.lanes[k].label : null; }
      const ai = d.ai && d.ai.on ? { ...AS.aiCheck(d.ai), json: AS.aiJSON(d.ai, it ? it.name : "", d.goal) } : null;
      return { _it: it, readiness: PD.readiness(d), ...(ai ? { ai_spec: ai } : {}), checks: PD.CHECKS.map((c) => ({ check: c.label, weight: c.w, passes: !!c.ok(d) })), initiative: it ? { id: it.id, name: it.name, rank: it.rank } : null, roadmap_lane: lane, prd_markdown: PD.markdown(d, it, lane) };
    },
    report: (s, o) => R.prd({ ...PD.blank(), ...s.prd, launch: { ...PD.blank().launch, ...(s.prd.launch || {}) } }, o._it, o.roadmap_lane) },
  backlog: {
    sample: () => ({ backlog: BL.SAMPLE(), stories: ST.SAMPLE() }),
    valid: (v) => BL.validB(v?.backlog) && opt(v.stories, ST.validST),
    run: (s) => { const rows = BL.forecast(BL.live(s.backlog, s.stories || { items: [] }), s.backlog.velocity); return { rows, sprints: Math.max(1, ...rows.map((r) => r.sprint)), checks: BL.checks(rows) }; },
    report: (s, o) => R.backlog(s.backlog, o.rows) },
  // Takes { update, kpi, decisions } so the KPI dashboard's numbers and the decision log's open calls are pulled in,
  // the same as the live tool's pull buttons; a bare update object still works.
  update: (() => {
    const merged = (s) => { if (!s.update) return s; let u = s.update; if (s.kpi) u = UP.pullKpi(u, s.kpi).u; if (s.decisions) u = UP.pullDecisions(u, s.decisions).u; return u; };
    return { sample: () => ({ update: UP.SAMPLE(), kpi: KP.KSAMPLE(), decisions: DL.SAMPLE() }),
      valid: (v) => (v?.update ? UP.validU(v.update) && opt(v.kpi, KP.validK) && opt(v.decisions, DL.validD) : UP.validU(v)),
      run: (s) => { const u = merged(s); return { ...UP.analyze(u), update: u }; }, report: (s, a) => R.update(a.update, a) };
  })(),
  survey: one(SV, "SAMPLE", "analyze", SV.validS, (s, a) => R.survey(s, a)),
  review: one(RV, "SAMPLE", "analyze", RV.validRV, (s, a) => R.review(s, a)),
  estimate: one(ES, "SAMPLE", "analyze", ES.validE, (s, a) => R.estimate(s, a)),
  velocity: {
    sample: () => ({ velocity: VE.SAMPLE(), backlog: BL.SAMPLE(), stories: ST.SAMPLE() }),
    valid: (v) => VE.validV(v?.velocity) && opt(v.backlog, BL.validB) && opt(v.stories, ST.validST),
    run: (s) => {
      const v = { ...s.velocity, window: Math.min(24, Math.max(1, Math.round(+s.velocity.window) || 3)), weeks: Math.min(8, Math.max(1, Math.round(+s.velocity.weeks) || 2)), sprints: s.velocity.sprints.slice(-60) };
      const pts = s.backlog ? BL.live(s.backlog, s.stories || { items: [] }).reduce((t, r) => t + (+r.pts || 0), 0) : undefined;
      return onlyGiven(v, VE.analyze(v, pts));
    },
    report: (s, a) => R.velocity(s.velocity, a) },
  sprint: {
    sample: () => ({ sprint: SP.SAMPLE(), backlog: BL.SAMPLE(), stories: ST.SAMPLE() }),
    valid: (v) => SP.validSP(v?.sprint) && BL.validB(v?.backlog) && opt(v.stories, ST.validST),
    run: (s) => { const m = SP.model({ ...s.sprint, len: Math.min(60, Math.max(1, Math.round(+s.sprint.len) || 10)) }, s.backlog, s.stories || { items: [] }); return { capacity: m.cap, commitment: m.c, burndown: m.b, checks: m.ck, done: m.done.map((r) => r.id), carried_over: m.carried.map((r) => r.id), next_sprint: SP.nextSprint(s.sprint, m.c) }; },
    report: (s) => R.sprint({ ...s.sprint, len: Math.min(60, Math.max(1, Math.round(+s.sprint.len) || 10)) }, s.backlog, s.stories || { items: [] }) },
  northstar: {
    sample: () => ({ northstar: NS.SAMPLE(), kpi: KP.KSAMPLE(), okr: OK.SAMPLE(), initiatives: I.SAMPLE(), roadmap: RM.RSAMPLE() }),
    valid: (v) => NS.validN(v?.northstar) && opt(v.kpi, KP.validK) && opt(v.okr, OK.validO) && opt(v.initiatives, I.validP) && opt(v.roadmap, RM.validR),
    run: (s) => {
      const now = s.initiatives && s.roadmap ? RM.plan(s.roadmap, I.score(s.initiatives)).byLane.now : [];
      return NS.analyze(s.northstar, s.kpi || { metrics: [] }, s.okr || { objectives: [] }, now);
    },
    report: (s, o) => R.northstar(s.northstar, o) },
};
