// Launch checklist: what has to be true before a release goes out, who owns each item, and a rollout
// that grows in steps with a reason to stop at each one. Blockers count three times as much as the rest.
import { noneYet } from "./checks.js";
import { analyze as riskOf } from "./risk-model.js";
export const LKEY = "launch";
export const validL = (v) => Array.isArray(v?.items) && Array.isArray(v?.stages);
export const AREAS = ["Product", "Quality", "Support", "Marketing", "Legal and privacy", "Operations", "Measurement"];
export const STATUS = [["todo", "Not started"], ["doing", "In progress"], ["done", "Done"], ["na", "Not needed"]];
const day = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const today = () => iso(Date.now());
export const inDays = (n) => iso(Date.now() + n * day);
export const daysUntil = (d) => (d ? Math.round((Date.parse(d + "T00:00") - Date.parse(today() + "T00:00")) / day) : null);

// A starter list that fits most launches. Adding it skips anything already on the list with the same name.
export const STANDARD = [
  ["Product", "The release does what the spec says, checked against its acceptance criteria", true],
  ["Quality", "Tested on the devices and browsers customers use most", true],
  ["Quality", "No open bugs that block the main path", true],
  ["Support", "Support and sales know what's changing before customers do", true],
  ["Support", "Help article or FAQ ready", false],
  ["Marketing", "Announcement ready for the people it affects", false],
  ["Legal and privacy", "Any new data collected is covered by the privacy notice", true],
  ["Operations", "Someone is on call for launch day", true],
  ["Operations", "A way to turn it off quickly if something breaks", true],
  ["Measurement", "The success metric is tracked from day one", true],
];

export const SAMPLE = () => ({
  title: "Sample: photo quotes for apartments at a moving company (made-up)",
  launch: inDays(10), initId: "s3", metricId: "k1", guardId: "k4",
  items: [
    { id: "l1", area: "Product", name: "Quotes land within 10% of the final price on 50 test apartments", owner: "Product", due: inDays(-12), status: "done", blocker: true, note: "" },
    { id: "l2", riskId: "r4", area: "Product", name: "Offer a video walk-through when photos are missing", owner: "Product", due: inDays(4), status: "doing", blocker: true, note: "From the risk matrix: customers won't photograph every room." },
    { id: "l3", area: "Quality", name: "Tested on the three oldest phones in our booking data", owner: "Engineering", due: inDays(-6), status: "done", blocker: true, note: "" },
    { id: "l4", riskId: "r3", area: "Quality", name: "Quotes over three bedrooms go to a person", owner: "Sales lead", due: inDays(-3), status: "done", blocker: true, note: "" },
    { id: "l5", area: "Support", name: "Sales team trained on reading a photo quote", owner: "Sales lead", due: inDays(-2), status: "doing", blocker: true, note: "Two of five reps still to go." },
    { id: "l6", area: "Support", name: "Help page on taking room photos", owner: "Support", due: inDays(8), status: "todo", blocker: false, note: "" },
    { id: "l7", area: "Marketing", name: "Email to past apartment customers", owner: "Marketing", due: inDays(14), status: "todo", blocker: false, note: "Goes out once the rollout reaches everyone." },
    { id: "l8", area: "Legal and privacy", name: "Privacy notice says photos are deleted 90 days after the move", owner: "", due: inDays(5), status: "todo", blocker: true, note: "" },
    { id: "l9", area: "Operations", name: "Crew leads see the photos before the move", owner: "Operations", due: inDays(7), status: "done", blocker: false, note: "" },
    { id: "l10", area: "Operations", name: "Switch to turn photo quotes off without a release", owner: "Engineering", due: inDays(-1), status: "done", blocker: true, note: "" },
    { id: "l11", area: "Measurement", name: "Booked moves and quote accuracy tracked from launch day", owner: "Product", due: inDays(6), status: "done", blocker: true, note: "" },
    { id: "l13", gate: "evals", area: "Quality", name: "AI evals meet the launch bar", owner: "Product", due: inDays(3), status: "doing", blocker: true, note: "" },
    { id: "l12", area: "Marketing", name: "Press release", owner: "Marketing", due: "", status: "na", blocker: false, note: "Not worth it for a staged rollout." },
  ],
  stages: [
    { id: "g1", name: "Staff and friends", share: 1, start: inDays(10), stop: "Any quote more than 20% off the final price" },
    { id: "g2", name: "One in ten apartment quotes", share: 10, start: inDays(17), stop: "Five-star reviews on these moves drop below 70%" },
    { id: "g3", name: "All apartment quotes", share: 100, start: inDays(31), stop: "" },
  ],
});

const W = (i) => (i.blocker ? 3 : 1);
// risks: the risk matrix's items. A blocker that came from a risk shows that risk's level, owner and next review.
// A risk with no owner or review date shows them as missing, never filled in.
export function analyze(s, risks = []) {
  const byId = new Map((Array.isArray(risks) ? risks : []).map((r) => [r.id, r]));
  const live = s.items.filter((i) => i.status !== "na");
  const total = live.reduce((t, i) => t + W(i), 0);
  const done = live.filter((i) => i.status === "done").reduce((t, i) => t + W(i), 0);
  const ready = total ? (done / total) * 100 : 0;
  const left = daysUntil(s.launch);
  const items = s.items.map((i) => {
    const open = i.status === "todo" || i.status === "doing";
    const d = daysUntil(i.due);
    const r = i.riskId && byId.get(i.riskId), rk = r && riskOf(r);
    const risk = rk ? { name: rk.name, band: rk.band, owner: String(rk.owner || "").trim(), review: rk.review || "", overdue: rk.reviewState === "overdue" } : null;
    return { ...i, open, risk, late: open && d != null && d < 0, afterLaunch: open && i.blocker && i.due && s.launch && i.due > s.launch };
  });
  const blockers = items.filter((i) => i.blocker && i.open);
  const late = items.filter((i) => i.late);
  const areas = AREAS.map((a) => {
    const l = items.filter((i) => i.area === a && i.status !== "na");
    return { area: a, n: l.length, done: l.filter((i) => i.status === "done").length, blockers: l.filter((i) => i.blocker && i.open).length, late: l.filter((i) => i.late).length };
  }).filter((a) => a.n);
  // Go once every blocker is done. Not ready while one is open; at risk when one is late or due after launch day.
  const verdict = !live.length ? "empty" : blockers.length === 0 ? (items.some((i) => i.open) ? "go-open" : "go") : blockers.some((i) => i.late || i.afterLaunch) || (left != null && left < 0) ? "risk" : "not";
  const q = (l) => l.map((i) => `“${i.name}”`).join(", ");
  const unowned = items.filter((i) => i.blocker && i.open && (!String(i.owner || "").trim() || !i.due));
  const stages = [...s.stages].sort((a, b) => (+a.share || 0) - (+b.share || 0));
  const noStop = stages.slice(0, -1).filter((g) => !String(g.stop || "").trim());
  const support = items.filter((i) => i.area === "Support" && i.status !== "na");
  const checks = noneYet(items.length, "Add the launch checklist first.", [
    ["Every open blocker has an owner and a due date", !unowned.length, unowned.length ? `Add them to ${q(unowned)}` : "Nobody has to ask who's on it or by when"],
    ["Blockers are due before launch day", !items.some((i) => i.afterLaunch), items.some((i) => i.afterLaunch) ? `${q(items.filter((i) => i.afterLaunch))} ${items.filter((i) => i.afterLaunch).length > 1 ? "are" : "is"} due after launch. Move the date or the launch` : "The plan finishes before the release does"],
    ["The rollout grows in steps with a reason to stop", stages.length >= 2 && !noStop.length, stages.length < 2 ? "Release to a small group first, so a problem reaches a few people instead of everyone" : noStop.length ? `Say what would stop ${q(noStop)} from going wider` : "Each step says what would make you stop before it goes wider"],
    ["Support hears before customers do", support.length > 0, support.length ? "Someone owns telling the people who answer customers" : "Add an item for support and sales, so they aren't surprised by the first question"],
    ["Success has a number", !!s.metricId, s.metricId ? "You'll know whether it worked, not just whether it shipped" : "Pick the metric that says the launch worked"],
    ["Launch day is set", !!s.launch, s.launch ? "Every due date can be checked against it" : "Pick a launch day, so late items show up"],
  ]);
  return { items, ready, left, blockers, late, areas, verdict, checks, stages, open: items.filter((i) => i.open).length };
}
export const VERDICT = {
  go: ["Ready to launch", "Every item is done.", "good"],
  "go-open": ["Ready to launch", "Every blocker is done. The open items can follow the release.", "good"],
  not: ["Not ready yet", "Some blockers are still open, but none is late.", "warn"],
  risk: ["Launch date at risk", "A blocker is late or due after launch day.", "warn"],
  empty: ["Nothing on the list yet", "Add the standard list to start.", "warn"],
};
