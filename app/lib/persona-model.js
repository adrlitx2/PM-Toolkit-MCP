// Personas: who you design for, grounded in research. Each persona is scored for how much it matters
// (share of users, value, reach) and checked for how well it rests on evidence rather than guesses.
import { missingOf } from "./checks.js";
import { andList } from "./words.js";
export const PKEY = "personas";
export const validP = (v) => Array.isArray(v?.items);
// A role in the middle of a sentence. "First-time renter" reads as "first-time renter", but a job title like
// "Title Manager" or "VP, Localization" keeps its capitals, since lowercasing it would misspell it.
export { phrase as rolePhrase } from "./words.js";
export const SAMPLE = () => ({
  title: "Sample: who a local moving company serves (made-up)",
  items: [
    { id: "p1", name: "Dana", role: "First-time renter moving across town", age: "27", gender: "Woman", occupation: "Dental hygienist", location: "Glendale, CA", devices: "Phone first, laptop at work", quote: "I just need to know what it'll cost before I lose the weekend.", goals: "get a firm price within minutes\nbook a crew for a weekend slot", pains: "most quotes take hours to come back\nthe final bill rarely matches the quote", context: "Books on a phone in the evening, compares three companies, moves once every couple of years.", share: 4, value: 3, reach: 4, ev: 4 },
    { id: "p2", name: "Marcus", role: "Office manager moving a small team", age: "41", gender: "Man", occupation: "Office manager at a 20-person firm", location: "Pasadena, CA", devices: "Laptop and work email", quote: "If the move runs into Monday, it costs us a day of work.", goals: "finish the move over one weekend\nget one invoice the company can approve", pains: "needs sign-off before booking\ncan't get a firm date without a site visit", context: "Plans weeks ahead, needs a certificate of insurance for the building.", share: 2, value: 5, reach: 3, ev: 3 },
    { id: "p3", name: "Ruth", role: "Retiree downsizing to a smaller home", age: "68", gender: "Woman", occupation: "Retired teacher", location: "", devices: "Tablet, prefers a phone call", quote: "", goals: "have someone pack the fragile things", pains: "", context: "", share: 2, value: 4, reach: 2, ev: 1 },
  ],
});
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
export const lines = (s) => String(s || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
// The facts that place a persona in a real life. Shown on the card and carried into every export.
export const PROFILE = [["age", "Age"], ["gender", "Gender"], ["occupation", "Occupation"], ["location", "Location"], ["devices", "Devices"]];
export const profile = (p) => PROFILE.map(([k, l]) => [l, String(p[k] || "").trim()]).filter(([, v]) => v);
export function checks(p) {
  return [
    ["Has a clear role", words(p.role) >= 2],
    // The fourth item names what's blank, so a failing check says which of the three to fill in.
    (() => { const blank = ["age", "occupation", "location"].filter((k) => !String(p[k] || "").trim()); return ["Has the basics: age, occupation and location", !blank.length, "", blank.length ? andList(blank) : ""]; })(),
    ["Names at least one goal", lines(p.goals).length >= 1],
    ["Names at least one pain", lines(p.pains).length >= 1],
    ["Quotes a real person", words(p.quote) >= 4],
    ["Rests on research, not a guess", +p.ev >= 3],
  ];
}
const n = (v) => (Math.max(1, Math.min(5, +v || 1)) - 1) / 4;
export function analyze(p) {
  const c = checks(p), passed = c.filter((x) => x[1]).length;
  // Blank ratings are missing, not a guess: the persona waits as "Needs data" with no priority.
  const missing = missingOf(p, [["share", "share of users"], ["value", "value"], ["reach", "how easy to reach"], ["ev", "evidence"]]);
  if (missing.length) return { ...p, checks: c, passed, grounded: false, priority: "", zone: "Needs data", missing };
  const priority = (n(p.share) * 0.35 + n(p.value) * 0.35 + n(p.reach) * 0.15 + n(p.ev) * 0.15) * 100;
  const big = n(p.share) >= 0.5, rich = n(p.value) >= 0.5;
  const zone = big && rich ? "Design for" : rich ? "Serve well" : big ? "Keep happy" : "Not now";
  return { ...p, checks: c, passed, grounded: passed === c.length, priority, zone, missing };
}
// Older saved copies of the sample predate the profile fields. Fill them in for the untouched sample personas only.
export function fillProfile(k) {
  const base = Object.fromEntries(SAMPLE().items.map((p) => [p.id, p]));
  let changed = false;
  const items = k.items.map((p) => {
    const s = base[p.id];
    if (!s || s.name !== p.name || PROFILE.some(([f]) => p[f] !== undefined)) return p;
    changed = true;
    return { ...p, ...Object.fromEntries(PROFILE.map(([f]) => [f, s[f]])) };
  });
  return changed ? { ...k, items } : k;
}
