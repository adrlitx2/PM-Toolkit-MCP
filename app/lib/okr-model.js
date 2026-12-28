// OKR data and math. Key results use the KPI dashboard's pace math, so a key result reads the
// same here and on the dashboard once it's sent there.
import { status } from "./kpi-model.js";
import { noneYet, unset } from "./checks.js";
export const OKEY = "okr";
export const validO = (v) => Array.isArray(v?.objectives);

const iso = (d) => d.toISOString().slice(0, 10);
const shift = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

export const SAMPLE = () => ({
  title: "Sample: this quarter's goals for a local mover (made-up numbers)",
  start: shift(-40), end: shift(50),
  objectives: [
    { id: "o1", text: "Every lead gets a fast answer", inits: ["s1"], krs: [
      { id: "r1", name: "Web leads missing from the CRM", unit: "%", baseline: 8, target: 0, current: 5, conf: 7, owner: "Product" },
      { id: "r2", name: "Median time to first reply", unit: "min", baseline: 240, target: 30, current: 190, conf: 4, owner: "Sales" },
      { id: "r3", name: "Ship the web form import", unit: "", baseline: 0, target: 1, current: 0, conf: 8, owner: "Product" },
    ] },
    { id: "o2", text: "Customers know when the crew will arrive", inits: ["s2"], krs: [
      { id: "r4", name: "Moves where the customer got an arrival text", unit: "%", baseline: 0, target: 90, current: 35, conf: 6, owner: "Operations" },
      { id: "r5", name: "Calls asking where the crew is, per week", unit: "", baseline: 60, target: 20, current: 48, conf: 5, owner: "Operations" },
    ] },
    { id: "o3", text: "Happy customers say so in public", inits: ["s5"], krs: [
      { id: "r6", name: "Five-star review rate", unit: "%", baseline: 62, target: 75, current: 74, conf: 8, owner: "Operations" },
      { id: "r7", name: "Reviews per 100 moves", unit: "", baseline: 4, target: 12, current: 7, conf: 6, owner: "Sales" },
    ] },
  ],
});

// Words that usually start a task, not a result. "Ship the import" is work; "leads missing from the CRM" is a result.
const TASK = /^(launch|ship|build|create|release|implement|write|hire|finish|complete|design|add|start|set up|setup|run|hold|make|deliver|migrate|roll out)\b/i;
export const isTask = (kr) => TASK.test(String(kr.name || "").trim());

export function krStat(kr, o) {
  const s = status({ ...kr, start: o.start, due: o.end });
  return { ...s, score: s.missing.length ? "" : Math.max(0, Math.min(1, s.progress)) };
}
export function analyze(o, nowItems = []) {
  const objs = o.objectives.map((ob) => {
    const krs = ob.krs.map((kr) => ({ ...kr, s: krStat(kr, o), task: isTask(kr) }));
    // A key result with blank numbers or a blank confidence isn't counted as 0: it's left out until filled in.
    const scored = krs.filter((k) => k.s.score !== ""), confd = krs.filter((k) => !unset(k.conf));
    const score = scored.length ? scored.reduce((a, k) => a + k.s.score, 0) / scored.length : 0;
    const conf = confd.length ? confd.reduce((a, k) => a + (+k.conf || 0), 0) / confd.length : 0;
    return { ...ob, krs, score, conf };
  });
  const all = objs.flatMap((x) => x.krs);
  const score = objs.length ? objs.reduce((a, x) => a + x.score, 0) / objs.length : 0;
  const s = Date.parse(o.start), e = Date.parse(o.end);
  const elapsed = Number.isFinite(s) && Number.isFinite(e) && e > s ? Math.max(0, Math.min(1, (Date.now() - s) / (e - s))) : null;
  const tasks = all.filter((k) => k.task);
  const badCount = objs.filter((x) => x.krs.length < 2 || x.krs.length > 5);
  const linked = new Set(objs.flatMap((x) => x.inits || []));
  const orphan = nowItems.filter((n) => !linked.has(n.id));
  const checks = noneYet(all.length, "Add objectives with key results first.", [
    ["Five objectives or fewer", objs.length > 0 && objs.length <= 5, objs.length > 5 ? `${objs.length} objectives splits the team's focus. Pick the ones that matter most` : objs.length ? `${objs.length} objective${objs.length > 1 ? "s" : ""}, so the team can keep them in mind` : "Add an objective"],
    ["Two to five key results each", objs.length > 0 && !badCount.length, badCount.length ? `${badCount.map((x) => `“${x.text || "Untitled"}” has ${x.krs.length}`).join(", ")}` : "Each objective has enough to measure it, and no more"],
    ["Key results measure outcomes", !tasks.length, tasks.length ? `${tasks.map((k) => `“${k.name}”`).join(", ")} ${tasks.length > 1 ? "read" : "reads"} like a task. Measure the change it should cause instead` : "Every key result is a number that moves"],
    ["Every Now item serves a goal", !orphan.length, orphan.length ? `${orphan.map((n) => n.name).join(", ")} ${orphan.length > 1 ? "aren't" : "isn't"} linked to an objective` : nowItems.length ? `All ${nowItems.length} roadmap Now items are linked` : "Nothing is in the roadmap's Now column"],
    ["Every key result has its numbers and a confidence", !all.some((k) => k.s.missing.length || unset(k.conf)), all.some((k) => k.s.missing.length || unset(k.conf)) ? all.filter((k) => k.s.missing.length || unset(k.conf)).map((k) => `Add the ${[...k.s.missing, ...(unset(k.conf) ? ["confidence"] : [])].join(", ")} for “${k.name || "Untitled"}”`).join("; ") : "Each key result has a baseline, target, current value and confidence"],
    ["Every key result has an owner", all.every((k) => String(k.owner || "").trim()), all.some((k) => !String(k.owner || "").trim()) ? `Name an owner for ${all.filter((k) => !String(k.owner || "").trim()).map((k) => `“${k.name || "Untitled"}”`).join(", ")}` : "Someone owns each key result"],
  ]);
  return { objs, all, score, elapsed, checks, orphan };
}
// Judged against time: halfway through the period, 0.5 is on pace.
export const onPace = (v, elapsed) => v >= 0.7 || (elapsed != null ? v >= elapsed * 0.85 : v >= 0.5);
// With no dates there is no pace to be behind, so a score under 0.7 reads as "No dates" rather than "Behind".
export const grade = (v, elapsed) => (v >= 0.7 ? "Strong" : elapsed == null ? "No dates" : onPace(v, elapsed) ? "On pace" : "Behind");
