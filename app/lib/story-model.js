// User stories with acceptance criteria, checked against INVEST and sized in story points.
// Shared so the backlog and sprint tools can read the same stories.
import { unset } from "./checks.js";
export const STKEY = "stories";
export const validST = (v) => Array.isArray(v?.items);
export const PRI = ["Must", "Should", "Could", "Won't"];
export const POINTS = [1, 2, 3, 5, 8, 13];
export const SAMPLE = () => ({
  title: "Sample: online quotes for a local mover (made-up)",
  items: [
    { id: "u1", as: "person booking a local move", want: "to enter my move size and date and see a price", so: "I can book without waiting for a call back", pts: 8, pri: "Must", dep: "",
      ac: [{ id: "a1", given: "I've entered the rooms, the distance and a date", when: "I ask for a price", then: "I see a total within 5 seconds, with what it includes" },
           { id: "a2", given: "the date I picked is fully booked", when: "I ask for a price", then: "I see the nearest open dates instead" }] },
    { id: "u2", as: "person booking a local move", want: "to pick a window for the crew to arrive", so: "I can plan the day around it", pts: 3, pri: "Must", dep: "",
      ac: [{ id: "a3", given: "I've accepted a price", when: "I choose a date", then: "I can pick a morning or afternoon window that has a crew free" }] },
    { id: "u3", as: "dispatcher", want: "new online bookings to show on the crew board", so: "no crew gets booked twice", pts: 5, pri: "Should", dep: "The crew board has to exist first",
      ac: [{ id: "a4", given: "a customer books online", when: "the booking is confirmed", then: "it appears on the crew board within a minute" }] },
    { id: "u4", as: "sales coordinator", want: "each quote saved to the CRM through its API", so: "I can follow up on quotes that didn't book", pts: 3, pri: "Should", dep: "",
      ac: [{ id: "a5", given: "a customer gets a price", when: "they leave without booking", then: "the quote shows in the CRM with their contact details" }] },
    { id: "u5", as: "customer", want: "a text when the crew is close", so: "I'm ready at the door", pts: 13, pri: "Could", dep: "", ac: [] },
  ],
});
const words = (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length;
const HOW = /\b(api|database|db|sql|react|endpoint|table|json|css|server|backend|frontend|microservice|webhook)\b/i;
export const acDone = (a) => words(a.given) >= 2 && words(a.when) >= 2 && words(a.then) >= 2;
export function checks(s) {
  const ac = Array.isArray(s.ac) ? s.ac : [];
  return [
    ["I", "Independent", "Doesn't wait on other work", !String(s.dep || "").trim()],
    ["N", "Negotiable", "Says what, not how it's built", !HOW.test(`${s.want} ${s.so}`)],
    ["V", "Valuable", "Says why it matters", words(s.so) >= 3],
    ["E", "Estimable", "Has a size", POINTS.includes(+s.pts)],
    ["S", "Small", "Fits in a sprint (8 points or fewer)", !(+s.pts > 8)],
    ["T", "Testable", "Has complete acceptance criteria", ac.length > 0 && ac.every(acDone)],
  ];
}
export function analyze(s) {
  const c = checks(s), passed = c.filter((x) => x[3]).length;
  const status = passed === 6 ? "Ready" : passed === 5 ? "Almost" : "Needs work";
  return { ...s, pts: unset(s.pts) ? "" : +s.pts || 0, ac: Array.isArray(s.ac) ? s.ac : [], checks: c, passed, status, ready: passed === 6 };
}
const end = (x) => String(x || "").trim().replace(/[.!?]+$/, "");
// "a" or "an" by sound: an hour, a user, a one-time buyer, an MBA, an account director.
export const article = (x) => { const w = String(x ?? "").trim();
  if (/^(uni|use|usu|ure|eu|one|once)/i.test(w) || /^u[bcdfgklnprstvz][aeiou]/.test(w)) return "a";
  if (/^(hour|honest|honou?r|heir)/i.test(w) || /^[aeiou]/i.test(w)) return "an";
  if (/^[A-Z]{2,}\b/.test(w) && /^[FHLMNRSX]/.test(w)) return "an";
  return "a"; };
export function story(s) { return `As ${article(s.as)} ${end(s.as) || "[role]"}, I want ${end(s.want) || "[goal]"}, so that ${end(s.so) || "[reason]"}.`; }
