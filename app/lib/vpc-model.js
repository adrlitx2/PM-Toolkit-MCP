// Value Proposition Canvas: a customer profile (jobs, pains, gains) on one side and a value map
// (products, pain relievers, gain creators) on the other. Fit is how much of the profile the map answers.
import { ratedCheck } from "./checks.js";
export const VKEY = "vpc";
export const validV = (v) => Array.isArray(v?.pains) && Array.isArray(v?.relievers);
export const PARTS = [
  ["products", "Products and services", "What you offer", "map"],
  ["relievers", "Pain relievers", "How the offer takes a pain away", "map"],
  ["creators", "Gain creators", "How the offer adds a gain", "map"],
  ["jobs", "Customer jobs", "What they're trying to get done", "profile"],
  ["pains", "Pains", "What gets in the way or goes wrong", "profile"],
  ["gains", "Gains", "What they'd be glad to get", "profile"],
];
export const RATE = { jobs: "Importance", pains: "Severity", gains: "Importance" };
export const LINK = { relievers: "pains", creators: "gains" };
export const EV = [[1, "A guess"], [2, "Some evidence"], [3, "Proven"]];

const r = (id, text, v, extra = {}) => ({ id, text, v, ...extra });
export const SAMPLE = () => ({
  title: "Sample: first-time renters (made-up)",
  personaId: "p1",
  statement: "A firm price in minutes, before you lose the weekend",
  jobs: [r("j1", "Get a firm moving price", 5), r("j2", "Book a crew for a weekend slot", 4), r("j3", "Move without taking time off work", 3)],
  pains: [r("x1", "Quotes take hours to come back", 5), r("x2", "The final bill rarely matches the quote", 5), r("x3", "Crews show up late", 3), r("x4", "Surprise fees for stairs and long carries", 4)],
  gains: [r("y1", "Know the total before committing", 5), r("y2", "Pick an exact arrival window", 3), r("y3", "See where the crew is on the day", 2)],
  products: [r("d1", "Online quote form"), r("d2", "Weekend moving crews"), r("d3", "Arrival texts")],
  relievers: [r("e1", "Price shown in minutes from a room count", 0, { links: ["x1"], ev: 2 }), r("e2", "Price locked unless the inventory changes", 0, { links: ["x2", "x4"], ev: 1 })],
  creators: [r("c1", "Total shown before booking", 0, { links: ["y1"], ev: 2 }), r("c2", "A text when the crew is 20 minutes away", 0, { links: ["y3"], ev: 1 }), r("c3", "Free boxes for repeat customers", 0, { links: [], ev: 1 })],
});

const live = (l) => (l || []).filter((x) => String(x.text || "").trim());
// A pain or gain with a blank rating doesn't count toward fit until it's rated.
const w = (x) => (x.v === "" ? 0 : Math.max(1, Math.min(5, +x.v || 1)));
// Pains weigh 60% of fit and gains 40%, because taking a pain away moves people more than a nice extra.
export function analyze(m) {
  const pains = live(m.pains), gains = live(m.gains), jobs = live(m.jobs);
  const relieved = new Set(live(m.relievers).flatMap((x) => x.links || []));
  const created = new Set(live(m.creators).flatMap((x) => x.links || []));
  const cov = (list, set) => { const t = list.reduce((a, x) => a + w(x), 0); return t ? list.filter((x) => set.has(x.id)).reduce((a, x) => a + w(x), 0) / t : 0; };
  const painCov = cov(pains, relieved), gainCov = cov(gains, created);
  const fit = pains.length || gains.length ? (pains.length && gains.length ? 0.6 * painCov + 0.4 * gainCov : pains.length ? painCov : gainCov) : 0;
  const openPains = pains.filter((x) => !relieved.has(x.id)).sort((a, z) => w(z) - w(a));
  const openGains = gains.filter((x) => !created.has(x.id)).sort((a, z) => w(z) - w(a));
  const worst = pains.filter((x) => w(x) >= 4 && !relieved.has(x.id));
  const loose = [...live(m.relievers), ...live(m.creators)].filter((x) => !(x.links || []).length);
  const missing = [["jobs", jobs], ["pains", pains], ["gains", gains]].filter(([, l]) => !l.length).map(([k]) => k);
  const checks = [
    ["Jobs, pains and gains each listed", !missing.length, missing.length ? `Add ${missing.join(" and ")}` : `${jobs.length} jobs, ${pains.length} pains and ${gains.length} gains`],
    ["The worst pains are relieved", pains.length > 0 && !worst.length, !pains.length ? "List the pains first" : worst.length ? `Nothing relieves ${worst.map((x) => `“${x.text}”`).join(", ")}` : "Every pain rated 4 or 5 has a reliever"],
    ["Every reliever and creator answers something", live(m.relievers).length + live(m.creators).length > 0 && !loose.length, !(live(m.relievers).length + live(m.creators).length) ? "Add pain relievers and gain creators first" : loose.length ? `${loose.map((x) => `“${x.text}”`).join(", ")} ${loose.length > 1 ? "aren't" : "isn't"} tied to a pain or gain` : "Nothing on the value map is there for its own sake"],
    ratedCheck("Every pain and gain is rated", [...pains, ...gains].map((x) => ({ ...x, missing: x.v === "" ? ["how much it matters"] : [] })), (x) => x.text, "Each pain and gain says how much it matters"),
    ["Products and services named", live(m.products).length > 0, live(m.products).length ? `${live(m.products).length} listed` : "Say what you actually offer"],
    ["The biggest gains are created", gains.length > 0 && !gains.some((x) => w(x) >= 4 && !created.has(x.id)), !gains.length ? "List the gains first" : gains.some((x) => w(x) >= 4 && !created.has(x.id)) ? `Nothing creates ${gains.filter((x) => w(x) >= 4 && !created.has(x.id)).map((x) => `“${x.text}”`).join(", ")}` : "Every gain rated 4 or 5 has a creator"],
  ];
  return { fit, painCov, gainCov, relieved, created, openPains, openGains, checks, pains, gains, jobs };
}
