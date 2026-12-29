// Risk matrix data and math, shared so the ROI calculator and stakeholder map can read and add risks.
import { unset } from "./checks.js";
export const RKEY = "risk";
export const validRisk = (v) => Array.isArray(v?.items);
export const RESPONSES = ["Reduce", "Avoid", "Transfer", "Accept"];
// Trend is the owner's call at the last review: is this risk getting more likely or worse, holding, or easing?
export const TRENDS = ["Rising", "Steady", "Falling"];
export const TREND_ARROW = { Rising: "↑", Steady: "→", Falling: "↓" };
const DAY = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10);
export const today = () => iso(Date.now());
const inDays = (n) => iso(Date.now() + n * DAY);

export const SAMPLE = () => ({
  title: "Sample: risks on the moving company's planned tools (made-up)",
  view: "before",
  items: [
    { id: "r1", init: "s1", prdId: "r1", name: "CRM API rate limits during evening spikes", l: 3, i: 3, response: "Reduce", plan: "Queue and retry, alert after 5 minutes", owner: "Engineering", l2: 2, i2: 2, review: inDays(7), trend: "Steady" },
    { id: "r2", init: "s1", prdId: "r2", name: "Form fields don't map cleanly to CRM fields", l: 2, i: 4, response: "Reduce", plan: "Review the field map with sales before build", owner: "Product", l2: 1, i2: 4, review: inDays(3), trend: "Falling" },
    { id: "r3", init: "s3", name: "Photo quotes come out wrong for full houses", l: 4, i: 5, response: "Reduce", plan: "A person checks any quote over three bedrooms", owner: "Sales lead", l2: 3, i2: 3, review: inDays(-2), trend: "Rising" },
    { id: "r4", init: "s3", name: "Customers won't photograph every room", l: 4, i: 3, response: "Avoid", plan: "Offer a video walk-through instead", owner: "Product", l2: 2, i2: 3, review: inDays(14), trend: "Steady" },
    { id: "r5", init: "s4", name: "Dispatchers keep using the whiteboard", l: 3, i: 4, response: "Reduce", plan: "Design it with two dispatchers, run both for two weeks", owner: "Operations", l2: 2, i2: 3, review: inDays(5), trend: "Rising" },
    { id: "r6", init: "s6", name: "Property managers expect their own pricing", l: 3, i: 3, response: "Accept", plan: "Decide pricing after five pilot buildings", owner: "Founder", l2: 3, i2: 3, review: inDays(30), trend: "Steady" },
    { id: "r7", init: "s2", name: "Arrival texts go to a wrong number", l: 2, i: 2, response: "Reduce", plan: "Confirm the mobile number at booking", owner: "Sales", l2: 1, i2: 2, review: inDays(21), trend: "Falling" },
  ],
});

export const band = (s) => (s >= 15 ? "High" : s >= 8 ? "Medium" : "Low");
export const BAND_COLOR = { High: "#b42318", Medium: "#b8460b", Low: "#0f7a3d", "Not rated": "#5b6168" };
// Review status: overdue once the owner's next review date has passed, due when it's within a week.
export function reviewState(r, now) {
  const t = typeof now === "string" ? now : today();
  if (!r.review) return "";
  if (r.review < t) return "overdue";
  return (new Date(r.review) - new Date(t)) / DAY <= 7 ? "due" : "";
}
// "now" is a YYYY-MM-DD date; anything else (like an index from .map) means today.
export const analyze = (r, now) => ({ ...score(r), reviewState: reviewState(r, now) });
// A blank likelihood or impact is missing, not a 1: the risk has no score until it's rated.
// After the plan, a blank likelihood or impact falls back to today's, as it always has.
function score(r) {
  const l2 = unset(r.l2) ? r.l : r.l2, i2 = unset(r.i2) ? r.i : r.i2;
  if (unset(r.l) || unset(r.i)) return { ...r, before: "", after: "", band: "Not rated", band2: "Not rated", cut: "", missing: [unset(r.l) && "likelihood", unset(r.i) && "impact"].filter(Boolean) };
  const before = (+r.l || 1) * (+r.i || 1), after = (+l2 || +r.l || 1) * (+i2 || +r.i || 1);
  return { ...r, before, after, band: band(before), band2: band(after), cut: before ? (before - after) / before : 0, missing: [] };
}
// Delivery risk on the studio's 1 to 5 scale, from the worst open risk on that initiative.
export const toStudioRisk = (score) => (score >= 20 ? 5 : score >= 15 ? 4 : score >= 10 ? 3 : score >= 5 ? 2 : 1);
export function byInitiative(items) {
  const m = {};
  items.map(analyze).forEach((r) => { if (!r.init || r.before === "") return; const x = (m[r.init] = m[r.init] || { worst: 0, worstAfter: 0, n: 0 }); x.worst = Math.max(x.worst, r.before); x.worstAfter = Math.max(x.worstAfter, r.after); x.n++; });
  return m;
}
