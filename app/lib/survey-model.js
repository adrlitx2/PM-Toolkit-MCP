// Feedback survey builder: write a short survey for investors, leaders or customers, check the questions
// for the usual slips, then paste in the answers to get scores, a recommend score, themes and a simple
// sentiment read. Shared by the live tool and the MCP server.
export const SKEY = "survey";
export const validS = (v) => Array.isArray(v?.questions) && Array.isArray(v?.responses) && Array.isArray(v?.themes);
export const TYPES = [["nps", "0 to 10, would you recommend"], ["scale", "1 to 5 scale"], ["choice", "Pick one"], ["open", "Open answer"]];
export const AUDIENCE = ["Investors", "Advisors", "Leadership", "Customers", "Team"];
export const SAMPLE = () => ({
  title: "Sample: quarterly check-in with advisors and investors (made-up)",
  audience: "Advisors", goal: "Learn whether our monthly updates are useful and where advisors could help next quarter", sent: 12,
  questions: [
    { id: "q1", type: "nps", text: "How likely are you to recommend working with us to a peer?" },
    { id: "q2", type: "scale", text: "How clear is our plan for next quarter?" },
    { id: "q3", type: "scale", text: "How useful are our monthly updates?" },
    { id: "q4", type: "choice", text: "Where could you help most next quarter?", options: "Introductions, Hiring, Product feedback, Fundraising" },
    { id: "q5", type: "open", text: "What's one thing we should change?" },
  ],
  responses: [
    { id: "r1", who: "Advisor", a: { q1: 9, q2: 4, q3: 5, q4: "Introductions", q5: "The updates are great, but I'd love the numbers at the top." } },
    { id: "r2", who: "Investor", a: { q1: 8, q2: 3, q3: 4, q4: "Fundraising", q5: "Too many projects at once. Focus on the two that move bookings." } },
    { id: "r3", who: "Advisor", a: { q1: 10, q2: 5, q3: 4, q4: "Product feedback", q5: "Keep going. Clear plan and honest updates." } },
    { id: "r4", who: "Investor", a: { q1: 6, q2: 2, q3: 3, q4: "Introductions", q5: "Hard to tell what the priority is this quarter. Pick one." } },
    { id: "r5", who: "Board member", a: { q1: 9, q2: 4, q3: 5, q4: "Hiring", q5: "Hire a second dispatcher before you scale quotes." } },
    { id: "r6", who: "Advisor", a: { q1: 7, q2: 3, q3: 3, q4: "Introductions", q5: "Updates are long. A short summary with the asks would help." } },
    { id: "r7", who: "Investor", a: { q1: 9, q2: 4, q3: 4, q4: "Fundraising", q5: "Pricing for property managers is the big unknown. Test it early." } },
  ],
  themes: [
    { id: "t1", name: "Focus", words: "focus, priority, too many, pick one, plan" },
    { id: "t2", name: "Updates", words: "update, numbers, summary, long, top" },
    { id: "t3", name: "Hiring", words: "hire, hiring, dispatcher, team" },
    { id: "t4", name: "Pricing", words: "price, pricing, margin" },
  ],
});

// A small word list, not a language model: enough to sort short comments into leaning good or bad.
const POS = ["great", "good", "love", "clear", "honest", "useful", "helpful", "keep going", "excellent", "easy", "fast", "like", "thanks", "strong", "well"];
const NEG = ["hard", "too many", "too long", "long", "confusing", "unclear", "slow", "worried", "worry", "bad", "missing", "unknown", "late", "difficult", "problem", "can't", "don't", "not"];
const count = (t, list) => list.reduce((n, w) => n + (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(t) ? 1 : 0), 0);
export function sentiment(t) {
  const p = count(t, POS), n = count(t, NEG);
  return p > n ? "Positive" : n > p ? "Negative" : p ? "Mixed" : "Neutral";
}
const LEADING = /\b(don't you|wouldn't you|isn't it|how great|how much do you love|how amazing|agree that)\b/i;
export function questionChecks(q) {
  return {
    leading: LEADING.test(q.text || ""),
    // "How clear and useful is..." asks two things; one answer can't say which part it scores.
    double: q.type !== "choice" && /\b(and|or)\b/i.test(String(q.text || "").replace(/\b(more or less|one or two|now and then)\b/gi, "")),
    empty: !String(q.text || "").trim(),
    noOptions: q.type === "choice" && String(q.options || "").split(",").map((s) => s.trim()).filter(Boolean).length < 2,
  };
}
const opts = (q) => String(q.options || "").split(",").map((s) => s.trim()).filter(Boolean);
export function analyze(s) {
  const n = s.responses.length;
  const qs = s.questions.map((q) => {
    const vals = s.responses.map((r) => r.a?.[q.id]).filter((v) => v !== "" && v != null);
    const base = { ...q, answered: vals.length, flags: questionChecks(q) };
    if (q.type === "nps") {
      const nums = vals.map(Number).filter((v) => Number.isFinite(v) && v >= 0 && v <= 10);
      const pro = nums.filter((v) => v >= 9).length, det = nums.filter((v) => v <= 6).length;
      return { ...base, nums, pro, pas: nums.length - pro - det, det, score: nums.length ? Math.round(((pro - det) / nums.length) * 100) : null, avg: nums.length ? nums.reduce((t, v) => t + v, 0) / nums.length : null };
    }
    if (q.type === "scale") {
      const nums = vals.map(Number).filter((v) => Number.isFinite(v) && v >= 1 && v <= 5);
      const dist = [1, 2, 3, 4, 5].map((k) => nums.filter((v) => Math.round(v) === k).length);
      return { ...base, nums, dist, avg: nums.length ? nums.reduce((t, v) => t + v, 0) / nums.length : null, top2: nums.length ? nums.filter((v) => v >= 4).length / nums.length : null };
    }
    if (q.type === "choice") {
      const o = opts(q), counts = o.map((x) => ({ name: x, n: vals.filter((v) => String(v).trim().toLowerCase() === x.toLowerCase()).length }));
      return { ...base, counts: counts.sort((a, b) => b.n - a.n), other: vals.filter((v) => !o.some((x) => x.toLowerCase() === String(v).trim().toLowerCase())).length };
    }
    const comments = vals.map(String).filter((t) => t.trim()).map((t) => ({ text: t, mood: sentiment(t), themes: s.themes.filter((th) => String(th.words || "").split(",").map((w) => w.trim()).filter(Boolean).some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(t))).map((th) => th.id) }));
    return { ...base, comments };
  });
  const comments = qs.flatMap((q) => q.comments || []);
  const themes = s.themes.map((th) => {
    const hit = comments.filter((c) => c.themes.includes(th.id));
    return { ...th, n: hit.length, pos: hit.filter((c) => c.mood === "Positive").length, neg: hit.filter((c) => c.mood === "Negative").length };
  }).sort((a, b) => b.n - a.n);
  const mood = ["Positive", "Mixed", "Neutral", "Negative"].map((m) => ({ m, n: comments.filter((c) => c.mood === m).length }));
  const untagged = comments.filter((c) => !c.themes.length).length;
  const sent = +s.sent || 0, rate = sent ? Math.min(1, n / sent) : null;
  const nq = s.questions.length;
  const checks = [
    ["Short enough to finish", nq > 0 && nq <= 8, nq <= 8 ? `${nq} question${nq === 1 ? "" : "s"}, about ${Math.max(1, Math.round(nq * 0.5))} minute${Math.round(nq * 0.5) > 1 ? "s" : ""}` : `${nq} questions. Busy people finish 8 or fewer`],
    ["Says what it's for", String(s.goal || "").trim().split(/\s+/).length >= 6, "A one-line goal keeps every question earning its place"],
    ["No leading questions", !qs.some((q) => q.flags.leading), qs.some((q) => q.flags.leading) ? "Reword questions that suggest the answer" : "Questions don't suggest an answer"],
    ["One thing per question", !qs.some((q) => q.flags.double), qs.some((q) => q.flags.double) ? "Split questions that ask two things at once" : "Each question asks one thing"],
    ["Has an open question", qs.some((q) => q.type === "open"), "Scores say how much, and an open answer says why"],
    ["Enough answers to read", n >= 5, rate != null ? `${n} of ${sent} answered (${Math.round(rate * 100)}%)` : `${n} answers`],
    ["Most comments fit a theme", !comments.length || untagged / comments.length <= 0.3, comments.length ? `${comments.length - untagged} of ${comments.length} comments match a theme` : "No comments yet"],
  ];
  return { n, sent, rate, questions: qs, comments, themes, mood, untagged, checks, passed: checks.filter((c) => c[1]).length };
}
// The survey as plain text, to paste into a form tool or an email.
export function surveyText(s) {
  return [`${s.title}`, "", s.goal ? `Why we're asking: ${String(s.goal).trim().replace(/^./, (c) => c.toLowerCase()).replace(/[.!?]+$/, "")}.` : "", "",
    ...s.questions.flatMap((q, i) => [`${i + 1}. ${q.text}`, q.type === "nps" ? "   0 (not at all likely) to 10 (extremely likely)" : q.type === "scale" ? "   1 (not at all) to 5 (very)" : q.type === "choice" ? `   Pick one: ${opts(q).join(" / ")}` : "   Your answer:", ""])].filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n").trim();
}
