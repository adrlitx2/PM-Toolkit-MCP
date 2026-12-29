// Feature ROI: dollar return and payback month per feature, discounted by confidence and the worst risk,
// and held up to the market sizing. Shared by the tool page and the MCP server.
import { unset, missingOf } from "./checks.js";
export const ROIKEY = "roi";
export const validROI = (v) => Array.isArray(v?.items);
export const SAMPLE = () => ({
  title: "Sample: return on the moving company's planned tools (made-up numbers)",
  weekCost: 4000, team: 2, months: 24,
  items: [
    { id: "f1", srcId: "s1", reach: 900, effort: 3, conf: 80, name: "Auto-import web form leads into the CRM", value: 25, adopt: 100, run: 50 },
    { id: "f2", srcId: "s2", reach: 700, effort: 2, conf: 100, name: "Text customers a crew arrival window", value: 6, adopt: 90, run: 120 },
    { id: "f3", srcId: "s3", reach: 400, effort: 10, conf: 50, name: "Instant quote from inventory photos", value: 40, adopt: 35, run: 400, seg: "m1" },
    { id: "f4", srcId: "s4", reach: 60, effort: 6, conf: 80, name: "Dispatcher drag-and-drop crew board", value: 30, adopt: 100, run: 0 },
    { id: "f5", srcId: "s5", reach: 650, effort: 1, conf: 100, name: "Post-move review request", value: 4, adopt: 60, run: 20 },
    { id: "f6", srcId: "s6", reach: 120, effort: 12, conf: 50, name: "B2B portal for property managers", value: 150, adopt: 20, run: 200, seg: "m3" },
  ],
});
// One feature's numbers. Benefit starts the month after it ships; confidence and the worst risk discount it.
// A blank number is missing, not zero: the feature gets no return or payback until it's filled in.
export function roiGaps(it, src) {
  const own = [["value", "value per person"], ["adopt", "adoption"], ["run", "running cost"]];
  const theirs = [["reach", "reach"], ["effort", "effort"], ["conf", "confidence"]];
  return [...missingOf(src || it, theirs).map((l) => (src ? `${l} in the studio` : l)), ...missingOf(it, own)];
}
// Numbers sent with a feature that its linked ranking item overrides, so an answer can say which ones it used.
export function overridden(it, src) {
  if (!src) return [];
  return [["reach", +src.reach, it.reach, src.reach], ["effort", +src.effort, it.effort, src.effort], ["confidence", Math.round(+src.conf * 100), it.conf, src.conf]]
    .filter(([, used, sent, from]) => !unset(from) && !unset(sent) && Number.isFinite(used) && +sent !== used).map(([field, used, sent]) => ({ field, sent: +sent, used }));
}
// The same thing as a sentence for each feature. Only the assistant connector marks rows this way: on the page, a
// linked feature shows the ranking's numbers and has no boxes of its own.
const say = (o, v) => `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}${o.field === "confidence" ? "%" : ""}`;
export const rankingNotes = (rows) => rows.filter((r) => r.overridden?.length).map((r) => `“${r.name}” is linked to the ranking, so this uses the ranking's ${r.overridden.map((o) => `${o.field} of ${say(o, o.used)}, not the ${say(o, o.sent)} you sent`).join("; ")}. To use your own, leave out its srcId.`);
export function calc(s, it, src, risk) {
  const missing = roiGaps(it, src);
  if (missing.length) return { ...it, linked: !!src, reach: src ? src.reach : it.reach, effort: src ? src.effort : it.effort, conf: src ? src.conf : unset(it.conf) ? "" : +it.conf / 100, worst: risk?.worst || 0, riskCut: "", ship: "", gross: "", monthly: "", net: "", build: "", cost: "", benefit: "", roi: "", payback: null, curve: [], total: "", missing };
  const reach = src ? +src.reach : +it.reach || 0, effort = src ? +src.effort : +it.effort || 1, conf = src ? +src.conf : (+it.conf || 80) / 100;
  const worst = risk?.worst || 0, riskCut = worst / 50; // a 25 takes half the value away
  const ship = Math.max(1, Math.ceil(effort / Math.max(1, +s.team) / 4.33));
  const gross = (reach / 3) * ((+it.adopt || 0) / 100) * (+it.value || 0);
  const monthly = gross * conf * (1 - riskCut);
  const net = monthly - (+it.run || 0);
  const build = effort * (+s.weekCost || 0);
  const live = Math.max(0, +s.months - ship);
  const cost = build + (+it.run || 0) * live, benefit = monthly * live;
  const roi = cost ? (benefit - cost) / cost : 0;
  const payback = net > 0 ? ship + build / net : null;
  const curve = Array.from({ length: +s.months + 1 }, (_, m) => (m <= ship ? -build * (m / ship) : -build + net * (m - ship)));
  return { ...it, linked: !!src, reach, effort, conf, worst, riskCut, ship, gross, monthly, net, build, cost, benefit, roi, payback, curve, total: benefit - cost, missing };
}

// Hold the plan up to the market sizing: features tied to a segment can't reach more customers a year
// than that segment has to serve, and the plan's yearly value should fit inside what you can win.
export function marketCheck(rows, mk) {
  const seg = Object.fromEntries(mk.items.map((i) => [i.id, i]));
  const over = rows.filter((r) => r.seg && seg[r.seg] && r.reach * 4 > seg[r.seg].samN).map((r) => ({ r, s: seg[r.seg] }));
  const yearly = rows.reduce((t, r) => t + Math.max(0, +r.monthly || 0) * 12, 0);
  return { seg, over, yearly, som: mk.som, fits: yearly <= mk.som, tied: rows.filter((r) => seg[r.seg]).length };
}

