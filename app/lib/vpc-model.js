// Offer fit check: what one customer needs, ranked, with the offer's answer beside each need.
// Every need is worth part of 100 points, so the list shows what closing each gap would add.
// The saved-data key and the tool id stay "vpc", so work people already saved keeps opening.
import { ratedCheck } from "./checks.js";
export const VKEY = "vpc";
const isOld = (v) => Array.isArray(v?.pains) && Array.isArray(v?.relievers);
export const validV = (v) => (Array.isArray(v?.needs) && Array.isArray(v?.answers)) || isOld(v);
export const KINDS = [["problem", "Problem"], ["wish", "Wish"]];
export const EV = [[1, "A guess"], [2, "Some evidence"], [3, "Proven"]];
// Problems carry 60 of the 100 points and wishes 40, because taking a problem away moves people more than a nice extra.
export const SHARE = { problem: 60, wish: 40 };

const live = (l) => (l || []).filter((x) => String(x?.text || "").trim());
const need = (id, kind, text, v) => ({ id, kind, text, v });
export const SAMPLE = () => ({
  title: "Sample: first-time renters (made-up)",
  personaId: "p1",
  goal: "Get a firm moving price, book a weekend crew and move without taking time off work",
  offer: "Online quote form, weekend moving crews and arrival texts",
  promise: "A firm price in minutes, before you lose the weekend",
  needs: [
    need("x1", "problem", "Quotes take hours to come back", 5), need("x2", "problem", "The final bill rarely matches the quote", 5),
    need("x3", "problem", "Crews show up late", 3), need("x4", "problem", "Surprise fees for stairs and long carries", 4),
    need("y1", "wish", "Know the total before committing", 5), need("y2", "wish", "Pick an exact arrival window", 3), need("y3", "wish", "See where the crew is on the day", 2),
  ],
  answers: [
    { id: "e1", text: "Price shown in minutes from a room count", ev: 2, links: ["x1"] },
    { id: "e2", text: "Price locked unless the inventory changes", ev: 1, links: ["x2", "x4"] },
    { id: "c1", text: "Total shown before booking", ev: 2, links: ["y1"] },
    { id: "c2", text: "A text when the crew is 20 minutes away", ev: 1, links: ["y3"] },
    { id: "c3", text: "Free boxes for repeat customers", ev: 1, links: [] },
  ],
});

// Work saved before the redesign opens in the new shape with every entry, rating and tie kept.
export function upgrade(v) {
  if (!isOld(v) || Array.isArray(v.needs)) return v;
  const list = (l) => live([...(l || [])].sort((a, z) => (+z.v || 0) - (+a.v || 0))).map((x) => x.text.trim());
  const { jobs, pains, gains, products, relievers, creators, statement, ...rest } = v;
  return { ...rest, promise: statement || "", goal: list(jobs).join("\n"), offer: live(products).map((x) => x.text.trim()).join("\n"),
    needs: [...pains.map((x) => ({ ...x, kind: "problem" })), ...(gains || []).map((x) => ({ ...x, kind: "wish" }))],
    answers: [...relievers, ...(creators || [])].map(({ v: _, ...x }) => ({ ...x, links: x.links || [] })) };
}

// A need with a blank rating is worth nothing until it's rated.
const w = (x) => (x.v === "" || x.v == null ? 0 : Math.max(1, Math.min(5, +x.v || 1)));
export function analyze(raw) {
  const m = upgrade(raw), needs = live(m.needs), answers = live(m.answers);
  const sum = (k) => needs.filter((x) => x.kind === k).reduce((a, x) => a + w(x), 0);
  const T = { problem: sum("problem"), wish: sum("wish") };
  const share = (k) => (T[k] ? (T.problem && T.wish ? SHARE[k] : 100) : 0);
  const rows = needs.map((x) => {
    const by = answers.filter((a) => (a.links || []).includes(x.id));
    const ev = by.length ? Math.max(...by.map((a) => +a.ev || 0)) : null; // 0: answered, evidence not set
    const rated = w(x) > 0;
    return { ...x, by, ev, rated, points: rated ? (w(x) / T[x.kind]) * share(x.kind) : 0, state: !by.length ? "gap" : ev >= 2 ? "backed" : "guess", missing: rated ? [] : ["how much it matters"] };
  });
  const order = { gap: 0, guess: 1, backed: 2 };
  // Gaps first, then answers that rest on a guess, then the ones with evidence. The biggest points lead each group, and unrated needs close it.
  rows.sort((a, z) => order[a.state] - order[z.state] || z.points - a.points);
  const pts = (f) => rows.filter(f).reduce((a, x) => a + x.points, 0);
  const fit = pts((x) => x.state !== "gap") / 100, backed = pts((x) => x.state === "backed") / 100;
  const gaps = rows.filter((x) => x.state === "gap");
  const cover = (k) => { const t = pts((x) => x.kind === k); return t ? pts((x) => x.kind === k && x.state !== "gap") / t : 0; };
  const big = gaps.filter((x) => w(x) >= 4), loose = answers.filter((a) => !(a.links || []).some((id) => needs.some((n) => n.id === id)));
  const q = (l) => l.map((x) => `“${x.text}”`).join(", ");
  const np = needs.filter((x) => x.kind === "problem").length, nw = needs.length - np;
  const carried = Object.fromEntries(answers.map((a) => [a.id, rows.filter((x) => (a.links || []).includes(x.id)).reduce((s, x) => s + x.points, 0)]));
  const checks = [
    ["Problems and wishes both listed", np > 0 && nw > 0, !needs.length ? "Add what this customer needs first" : !np ? "Add the problems they want gone" : !nw ? "Add what they'd be glad to have" : `${np} problem${np > 1 ? "s" : ""} and ${nw} wish${nw > 1 ? "es" : ""}`],
    ["The needs that matter most have an answer", needs.length > 0 && !big.length, !needs.length ? "List the needs first" : big.length ? `Nothing answers ${q(big)}` : "Every need rated 4 or 5 has one"],
    ["Every answer earns its place", answers.length > 0 && !loose.length, !answers.length ? "Add what you offer first" : loose.length ? `${q(loose)} ${loose.length > 1 ? "don't" : "doesn't"} answer a need. Tie ${loose.length > 1 ? "them" : "it"} to one or cut ${loose.length > 1 ? "them" : "it"}` : "Each one answers at least one need"],
    ratedCheck("Every need is rated", rows, (x) => x.text, "Each need says how much it matters"),
    ["Half the points rest on evidence", backed >= 0.5, !answers.length ? "Add what you offer first" : `${Math.round(backed * 100)} of 100 points have evidence behind the answer`],
    ["The promise is written", !!String(m.promise || "").trim(), String(m.promise || "").trim() ? "One line, ready to send to Business bets" : "Say in one line why this customer should pick you"],
  ];
  return { split: { problem: share("problem"), wish: share("wish") }, rows, needs, answers, gaps, loose, carried, fit, backed, problemCov: cover("problem"), wishCov: cover("wish"), checks };
}
