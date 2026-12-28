// Stakeholder interviews: plan who to talk to in three roles (buyers, admins and end users), keep a question
// guide for each, log what each person raised, and see when a role has stopped adding new points and where the
// roles pull against each other. Every person is marked real or simulated. Simulated people help plan the real
// interviews: they never count as research here or in any tool the results go to.
import { noneYet } from "./checks.js";
export const IKEY = "interviews";
export const validIV = (v) => Array.isArray(v?.people) && Array.isArray(v?.points);
export const ROLES = [
  { id: "buyer", name: "Buyers", one: "Buyer", line: "Decide what gets paid for" },
  { id: "admin", name: "Admins", one: "Admin", line: "Set it up and control who sees what" },
  { id: "user", name: "End users", one: "End user", line: "Do the work in it every day" },
];
export const roleOf = (id) => ROLES.find((r) => r.id === id) || ROLES[2];
export const MIN = 4, MAX = 6;
// Where the questions come from. Every prompt below is written fresh for this tool; the methods belong to their authors.
export const FRAMES = {
  cit: { name: "Critical incident", by: "John C. Flanagan, 1954", what: "Ask about one real event, step by step, instead of habits or opinions." },
  forces: { name: "Forces of progress", by: "Bob Moesta and Chris Spiek, jobs to be done", what: "What pushed them away from today, what pulled them toward something new, and the worries and habits that held them back." },
  spin: { name: "SPIN", by: "Neil Rackham, from Huthwaite's research on about 35,000 sales calls", what: "Situation, problem and what the problem leads to, for the people who decide what gets paid for." },
  mom: { name: "The Mom Test", by: "Rob Fitzpatrick", what: "The check on every question: ask about their life and the past, never pitch, never ask them to predict." },
  own: { name: "Your own question", by: "", what: "" },
};
// The guided steps. {topic} is the work being asked about, written to finish "the last time you ...".
// Every role opens the same way (one real event, then the forces), then takes its own path.
export const STEPS = [
  { id: "last", frame: "cit", roles: "all", label: "The last time", why: "Stories about real events are more accurate than opinions, and they show the steps people forget to mention.", q: "Tell me about the last time you had to {topic}. Start from the beginning.", follow: "What happened just before that?" },
  { id: "hard", frame: "cit", roles: "all", label: "The hard part", why: "Finds the moment that went wrong. Real needs show up there.", q: "What was the hardest part of that time?", follow: "What did you do next?" },
  { id: "push", frame: "forces", roles: "all", label: "Push", why: "What's wrong with today, strong enough to make someone look for something else.", q: "What made you start looking for a better way to {topic}?", follow: "When did that start?" },
  { id: "pull", frame: "forces", roles: "all", label: "Pull", why: "What a better way looked like to them, in their words.", q: "When you looked at other ways to {topic}, what caught your eye?", follow: "Why did that matter to you?" },
  { id: "anxiety", frame: "forces", roles: "all", label: "Anxiety", why: "The worries that stop a switch, even when the new way looks better.", q: "What worried you about changing how you {topic}?", follow: "When did a change like that last go wrong for you?" },
  { id: "habit", frame: "forces", roles: "all", label: "Habit", why: "What keeps people where they are, even when they're unhappy.", q: "What kept you doing it the old way?", follow: "Who else would have had to change?" },
  { id: "b-sit", frame: "spin", roles: "buyer", label: "Situation: who says yes", why: "Who signs off and what they ask, so you know what the buyer has to prove.", q: "Who has to say yes before you pay for something that helps you {topic}?", follow: "What did they ask the last time?" },
  { id: "b-prob", frame: "spin", roles: "buyer", label: "Problem", why: "A real time the problem cost them, not a general complaint.", q: "When did the way you {topic} last cost you money or a job?", follow: "How often does that happen?" },
  { id: "b-impl", frame: "spin", roles: "buyer", label: "Implication", why: "What the problem leads to. That's what makes it worth paying to fix.", q: "What did that lead to afterwards?", follow: "Who else felt it?" },
  { id: "b-cost", frame: "spin", roles: "buyer", label: "Cost today", why: "SPIN would next ask how a fix would help. The Mom Test warns that gets a polite yes, so this asks what the problem costs today.", q: "What do you spend to {topic} today, in money, time or people?", follow: "What have you already tried, and what did it cost?" },
  { id: "a-setup", frame: "cit", roles: "admin", label: "Setting people up", why: "How setup really goes, from the person who does it.", q: "Walk me through the last time you set someone up to {topic}.", follow: "How long did it take?" },
  { id: "a-risk", frame: "cit", roles: "admin", label: "When access went wrong", why: "The risks admins carry, from a time it happened.", q: "Tell me about a time someone saw or changed something they shouldn't have.", follow: "How did you find out?" },
  { id: "a-connect", frame: "cit", roles: "admin", label: "What it connects to", why: "The systems it has to fit, and what broke last time.", q: "What did the last tool you set up have to connect to, and what broke?", follow: "Who fixed it?" },
  { id: "u-day", frame: "cit", roles: "user", label: "A whole day", why: "The real work, start to finish, from the person who does it.", q: "Walk me through the last day you had to {topic}, start to finish.", follow: "Where did you have to wait?" },
  { id: "u-redo", frame: "cit", roles: "user", label: "Doing it twice", why: "Rework shows where the current way breaks.", q: "When did you last have to do something twice?", follow: "What caused it?" },
  { id: "u-work", frame: "cit", roles: "user", label: "The workaround", why: "What people already do to get around the problem is the strongest sign it matters.", q: "What do you do to get around it? Show me if you can.", follow: "Who showed you that?" },
];
// Coaching for each step: what you're finding out, how to ask it, what a useful answer sounds like and what to do
// when the answer is thin. Shown while building the guide and while logging an interview.
export const GUIDE = {
 "last": {
  "goal": "One real time they did the work, step by step, so you see what actually happens rather than what they think happens.",
  "how": "Ask for one specific time, ideally in the last few weeks. Let them talk, and say \"then what?\" to keep the story moving.",
  "listen": "Who was involved, what tools or papers they used, where it slowed down, and anything they did by hand.",
  "weak": "\"Usually we just...\" is a habit, not an event. Ask: \"Think of the most recent one. What happened that day?\""
 },
 "hard": {
  "goal": "The moment that went wrong in that same story, where the real need shows.",
  "how": "Stay on the event they just told you about. If they say nothing was hard, ask where they had to wait, redo something or call someone.",
  "listen": "Time lost, money lost, a person they had to chase, and how they felt about it.",
  "weak": "\"It was fine.\" Ask: \"If you had to do it again tomorrow, which part would you dread?\""
 },
 "push": {
  "goal": "What was bad enough about today that they started looking for something else.",
  "how": "Ask when it started and what happened that day. A push is an event, like a lost job or a new boss, not a general wish.",
  "listen": "A trigger with a date, a cost they could name, and who else noticed.",
  "weak": "\"It would be nice if...\" means no push yet. Ask: \"Have you ever tried to fix this? What happened?\""
 },
 "pull": {
  "goal": "What a better way looked like to them, in their own words, from things they actually saw.",
  "how": "Ask about options they looked at or tried, not ones you describe. Don't mention your idea.",
  "listen": "The exact words they use for the better way, what they compared and what made one stand out.",
  "weak": "If they haven't looked at anything, that's an answer too: the push may not be strong enough yet."
 },
 "anxiety": {
  "goal": "The worries that stop people switching, even when the new way looks better.",
  "how": "Ask about a past change that went badly. Nod and let them finish; worries come out slowly.",
  "listen": "Fear of losing data, of looking bad, of extra work while switching, or of a tool that gets dropped.",
  "weak": "\"Nothing really\" is rare. Ask: \"Who would have to agree before you changed it?\""
 },
 "habit": {
  "goal": "What keeps them where they are, even when they're unhappy with it.",
  "how": "Ask what they'd have to stop doing or learn again. Habits often sound like \"it's just how we do it\".",
  "listen": "Spreadsheets they've built, people who rely on the old way, and steps they do without thinking.",
  "weak": "If they can't name one, ask what they did the last time a new tool was rolled out."
 },
 "b-sit": {
  "goal": "Who signs off on spending and what they ask, so you know what the buyer has to prove.",
  "how": "Ask about the last purchase that needed approval and walk through who asked what.",
  "listen": "Roles, spending limits, the questions that came up and how long the approval took.",
  "weak": "\"I decide\" can hide a partner or accountant. Ask: \"Who did you check with the last time?\""
 },
 "b-prob": {
  "goal": "A real time the problem cost them money or a customer, not a general complaint.",
  "how": "Ask for the most recent time, then roughly how much it cost. Rough numbers are fine.",
  "listen": "A dollar figure, a lost job, a refund or a bad review, and how often it happens.",
  "weak": "\"It's annoying\" without a cost. Ask: \"What did it cost you the last time it happened?\""
 },
 "b-impl": {
  "goal": "What the problem leads to, because that knock-on effect is what makes it worth paying to fix.",
  "how": "Follow the chain: then what happened, and who else felt it.",
  "listen": "Effects on other teams, customers or cash, and anything that kept them up at night.",
  "weak": "If it stops at one step, ask: \"And after that?\""
 },
 "b-cost": {
  "goal": "What they spend on the problem today, which tells you what a fix is worth to them.",
  "how": "Ask about money, hours and people. Ask what they've already tried and paid for.",
  "listen": "Tools they pay for, hours a week, extra staff, and fixes they tried and dropped.",
  "weak": "Don't ask what they'd pay. If they're unsure, ask how many hours a week it takes."
 },
 "a-setup": {
  "goal": "How setup really goes, from the person who does it.",
  "how": "Ask them to walk through the most recent new person or tool they set up, step by step.",
  "listen": "How long it took, what they had to copy by hand, and who they had to ask for access.",
  "weak": "If they say it's easy, ask how long the last one took from start to finish."
 },
 "a-risk": {
  "goal": "The access risks admins carry, from a time something went wrong.",
  "how": "Ask for a real incident. Say you're not judging; it's about the tool, not them.",
  "listen": "Who saw what, how they found out, what they changed afterwards and what still worries them.",
  "weak": "If nothing has gone wrong, ask what they check every time someone leaves the company."
 },
 "a-connect": {
  "goal": "The systems a new tool has to fit, and what broke last time.",
  "how": "Ask about the last tool they set up and what it had to connect to.",
  "listen": "Names of systems, exports and imports done by hand, and who fixed it when it broke.",
  "weak": "If they don't know, ask who would."
 },
 "u-day": {
  "goal": "The real work from start to finish, from the person who does it every day.",
  "how": "Ask them to walk through yesterday or the last day they did it. If you can, have them show you.",
  "listen": "Every tool, note and phone call, where they wait, and what they do from memory.",
  "weak": "If they summarize, ask: \"What's the very first thing you did that morning?\""
 },
 "u-redo": {
  "goal": "Where today's way breaks, shown by work that has to be done twice.",
  "how": "Ask about the last time they redid something, and what caused it.",
  "listen": "Double entry, wrong information from someone else, and fixes after a customer complained.",
  "weak": "If they can't think of one, ask what they check twice before they finish."
 },
 "u-work": {
  "goal": "What they already do to get around the problem, the strongest sign it matters.",
  "how": "Ask them to show you their workaround: a spreadsheet, sticky notes, a group chat.",
  "listen": "Homemade tools, extra steps and who taught them. People who build workarounds care.",
  "weak": "If there's no workaround, the problem may be small. Ask how often it comes up."
 },
 "own": {
  "goal": "Something the steps missed that matters for your idea.",
  "how": "Ask about something that happened, in their words. Start with what, when, how or tell me about.",
  "listen": "A specific event, who was there and what it cost.",
  "weak": "If the answer is an opinion, ask for the last time it happened."
 }
};
export const stepsFor = (r) => STEPS.filter((x) => x.roles === "all" || x.roles === r);
export const stepOf = (id) => STEPS.find((x) => x.id === id);
export const fill = (q, topic) => String(q || "").replace(/\{topic\}/g, t(topic) || "do this work");
export const MIN_PER_Q = 4;
// A starter guide for a role: every step, with the topic filled in.
export const starter = (r, topic) => stepsFor(r).map((x) => ({ id: x.id, step: x.id, text: fill(x.q, topic), follow: fill(x.follow, topic) }));
const t = (s) => String(s ?? "").trim();
export const lines = (s) => String(s || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
// A saved guide is a list of { id, step, text, follow }. An older guide saved as one block of text becomes one question a line.
export function guideOf(s, r) {
  const g = s?.guide?.[r];
  if (Array.isArray(g)) return g.filter((x) => x && t(x.text)).map((x, i) => ({ id: x.id || `q${i}`, step: stepOf(x.step) ? x.step : "own", text: t(x.text), follow: t(x.follow) }));
  return lines(g).map((text, i) => ({ id: `q${i}`, step: "own", text, follow: "" }));
}
// The Mom Test check on each question, in plain words. A question that fails gets polite answers, not facts.
const LEADING = /^(would|wouldn't|do|don't|does|doesn't|did|didn't|is|isn't|are|aren't|can|could|will|should|have|has)\b|\b(don't you|wouldn't you|isn't it|right\?$)/i;
const RULES = [
  [/\bhow much would you pay\b|\bwould you (pay|buy|use|switch)\b|\bpay for (it|this)\b/i, "Asks what they'd pay or do. Ask what the problem costs them today instead."],
  [/\b(our|my) (app|product|tool|idea|platform|page|service|solution)\b|\bwe('re| are) building\b|\bthis (app|product|tool|idea)\b/i, "Talks about your idea. Ask about their work, so they don't just react to a pitch."],
  [/\b(would you|will you|imagine|if you had|if there (was|were)|in the future|ideally|someday|(what|how|when) would|would (it|that|this|they|make|need)|could you see|going to)\b/i, "Asks them to predict. People guess wrong about the future, so ask about the last time."],
  [/\b(do you like|what do you think of|love|amazing|great idea|easier|better\?)/i, "Invites a compliment or agreement. Ask what happened instead."],
  [/\b(usually|typically|in general|normally)\b/i, "Asks for a general habit. Ask about one specific time."],
];
export function momCheck(q) {
  const s = t(q); if (!s) return [];
  const out = RULES.filter(([re]) => re.test(s)).map(([, n]) => n);
  if (LEADING.test(s)) out.unshift("Invites a yes or no. Start with what, when, how or tell me about.");
  return out;
}
export const isLeading = (q) => momCheck(q).length > 0;
export const isSim = (p) => p.source !== "real";

export function analyze(s) {
  const points = (s.points || []).filter((x) => t(x.text));
  const byId = Object.fromEntries(points.map((x) => [x.id, x]));
  const people = (s.people || []).map((p) => ({ ...p, role: roleOf(p.role).id, points: (p.points || []).filter((id) => byId[id]) }));
  const seenAll = new Set();
  const roles = ROLES.map((r) => {
    const plan = s.plan?.[r.id] || {}, target = Math.max(MIN, Math.min(MAX, Math.round(+plan.target) || 5));
    const seen = new Set(), seenReal = new Set();
    const list = people.filter((p) => p.role === r.id).map((p, i) => {
      const fresh = p.points.filter((x) => !seen.has(x)), freshAll = p.points.filter((x) => !seenAll.has(x));
      // New points for a real person count only against other real people, so simulated voices can't make a real one look like nothing new.
      const freshReal = isSim(p) ? [] : p.points.filter((x) => !seenReal.has(x));
      p.points.forEach((x) => { seen.add(x); seenAll.add(x); if (!isSim(p)) seenReal.add(x); });
      return { ...p, n: i + 1, fresh, freshAll, freshReal, total: seen.size };
    });
    const n = list.length, reals = list.filter((p) => !isSim(p)), real = reals.length, last = list[n - 1], lastReal = reals[real - 1];
    // The stop rule: reach the planned number; if the last person still added two or more new points, add one more, up to six.
    // A role is heard only by that rule run on its real people. Simulated voices running out of new points says the
    // questions are ready, never that the role has been heard.
    const simStopped = n >= target && !(last.fresh.length >= 2 && n < MAX);
    const done = real >= target && !(lastReal.freshReal.length >= 2 && real < MAX);
    const status = !n ? "Not started" : done ? "Enough for this round"
      : real ? (real < target ? `Talk to ${target - real} more real ${target - real === 1 ? "person" : "people"}` : "Talk to one more real person")
      : n < target ? `Talk to ${target - n} more` : !simStopped ? "Talk to one more" : "Questions ready for real interviews";
    const guide = guideOf(s, r.id), minutes = guide.length * MIN_PER_Q;
    return { ...r, target, vary: t(plan.vary), list, n, real, sim: n - real, last, status, done, guide, minutes, leading: guide.filter((q) => isLeading(q.text)).map((q) => q.text), heard: seen.size };
  });
  const counts = points.map((x) => {
    const by = Object.fromEntries(ROLES.map((r) => [r.id, people.filter((p) => p.role === r.id && p.points.includes(x.id)).length]));
    const who = people.filter((p) => p.points.includes(x.id));
    return { ...x, by, n: who.length, real: who.filter((p) => !isSim(p)).length, roles: ROLES.filter((r) => by[r.id] > 0).map((r) => r.id) };
  }).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || b.roles.length - a.roles.length);
  const shared = counts.filter((x) => x.roles.length === ROLES.length);
  // Where the roles pull against each other: two points marked as pulling opposite ways, both raised.
  const pairs = new Set(), collide = [];
  for (const x of counts) {
    const y = counts.find((z) => z.id === x.vs) || counts.find((z) => z.vs === x.id);
    if (!y) continue;
    const key = [x.id, y.id].sort().join("|");
    if (pairs.has(key)) continue;
    pairs.add(key); collide.push({ a: x, b: y });
  }
  const n = people.length, real = people.filter((p) => !isSim(p)).length, sim = n - real;
  const thin = roles.filter((r) => r.n < MIN), same = roles.filter((r) => { const a = r.list.map((p) => t(p.about).toLowerCase()); return a.some((v) => !v) || new Set(a).size < a.length; });
  const noGuide = roles.filter((r) => r.guide.length < 3), leading = roles.flatMap((r) => r.leading);
  const long = roles.filter((r) => r.minutes > 60);
  const empty = people.filter((p) => (!t(p.notes) && !Object.values(p.answers || {}).some(t)) || !p.points.length), open = roles.filter((r) => !r.done);
  const realThin = roles.filter((r) => r.real < 3);
  const nm = (l) => l.map((r) => r.name.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1");
  const checks = [
    ...noneYet(n, "Add the people you'll talk to first.", [
      ["Every role has at least four people", !thin.length, thin.length ? `Plan more ${nm(thin)}` : "Four or more in each role, so one loud voice can't set the picture"],
      ["People in each role differ", !same.length, same.length ? `Say how each of the ${nm(same)} differs, like company size or kind of work` : "Each person adds a different angle"],
      ["Every interview has notes and points", !empty.length, empty.length ? `Add notes and points for ${empty.map((p) => p.name || "the unnamed person").join(", ")}` : "Every conversation is written down and coded"],
      ["Each role stopped adding new points", !open.length, !open.length ? "The last real person in each role added fewer than two new points" : open.every((r) => r.status === "Questions ready for real interviews") ? "Simulated voices ran out of new points, so the questions are ready. Only real interviews can show a role has been heard" : `${open.map((r) => `${r.name}: ${r.status.toLowerCase()}`).join(". ")}`],
      ["Rests on real interviews", !realThin.length, sim && !real ? `All ${n} are simulated. Use them to plan real interviews, not as evidence` : realThin.length ? `Talk to at least three real ${nm(realThin)}` : `${real} real interviews across the three roles`],
    ]),
    ["Each role has a question guide", !noGuide.length, noGuide.length ? `Write three or more questions for ${nm(noGuide)}` : "Every role has its own questions"],
    ["Each guide fits one interview", !noGuide.length && !long.length, noGuide.length ? "Write the questions first" : long.length ? `Cut ${nm(long)} to an hour or less, about ${60 / MIN_PER_Q} questions` : "Every guide fits in an hour or less"],
    ["Questions pass the Mom Test", !leading.length && !noGuide.length, leading.length ? `Reword ${leading.length > 1 ? "these" : "this"} to ask about what happened: ${leading.map((q) => `“${q}”`).join(", ")}` : noGuide.length ? "Write the questions first" : "Every question asks about their life and the past, not your idea or the future"],
  ];
  return { roles, people, points: counts, shared, collide, n, real, sim, checks, passed: checks.filter((c) => c[1]).length };
}

// What the interviews give the persona builder: one persona per role. Research depth counts real people only,
// so a role heard only through simulated voices stays "A guess", and only a real person's words become its quote.
export const evOf = (real) => (real >= 3 ? 3 : real >= 1 ? 2 : 1);
export function toPersona(a, r) {
  const role = a.roles.find((x) => x.id === r);
  const top = (kind) => a.points.filter((x) => (x.kind || "want") === kind && x.by[r] > 0).sort((p, q) => q.by[r] - p.by[r]).slice(0, 3).map((x) => x.text);
  const quote = role.list.find((p) => !isSim(p) && t(p.quote))?.quote || "";
  return { name: `${role.one} (from interviews)`, role: role.line, goals: top("want").join("\n"), pains: top("pain").join("\n"), quote, ev: evOf(role.real),
    context: `From ${role.n} interview${role.n === 1 ? "" : "s"}: ${role.real} real and ${role.sim} simulated. Simulated answers aren't research.` };
}
// What the interviews give problem statements: each want raised by two or more people in a role, with the role's top pain as the reason.
export function toProblems(a, r) {
  const role = a.roles.find((x) => x.id === r);
  const pains = a.points.filter((x) => x.kind === "pain" && x.by[r] > 0).sort((p, q) => q.by[r] - p.by[r]);
  return a.points.filter((x) => (x.kind || "want") === "want" && x.by[r] >= 2).sort((p, q) => q.by[r] - p.by[r]).slice(0, 4).map((x) => ({
    key: `${r}:${x.id}`, who: role.name, need: x.text.replace(/^./, (c) => c.toLowerCase()), why: pains[0] ? pains[0].text.replace(/^./, (c) => c.toLowerCase()) : "",
    ev: evOf(role.list.filter((p) => !isSim(p) && p.points.includes(x.id)).length),
    source: `Interviews: ${x.by[r]} ${x.by[r] === 1 ? "person" : "people"} raised it, ${role.list.filter((p) => !isSim(p) && p.points.includes(x.id)).length} of them real. Simulated answers aren't research.` }));
}
// A prompt for the user's own AI assistant to play the planned people, so the guides can be tried before real interviews.
export function simPrompt(s, a) {
  const L = [`Play the people below in short interviews about how they ${t(s.topic) || "[the work you're asking about]"}. The idea behind the interviews, which the interviewer won't pitch: ${t(s.idea) || "[describe the idea]"}.`, "",
    "Rules:", "- These are simulated. Start each interview with the line \"Simulated, not a real person.\"",
    "- Answer as that kind of person realistically would, from what is published about their job. Keep each answer to two or three sentences, in their own voice.",
    "- Disagree, hesitate or say no when that person would. Don't agree to please me.",
    "- Don't name or imitate any real person or company.",
    "- Answer each question under its number, so the answers can be logged question by question.",
    "- After each interview, list the points that person raised, one short line each, and say which ones are wants and which are pains.", ""];
  for (const r of a.roles) {
    const qs = r.guide.length ? r.guide : starter(r.id, s.topic);
    L.push(`## ${r.name}: ${r.line.toLowerCase()}`, "", "Questions, each with one follow-up to ask if the answer is short:", ...qs.map((q, i) => `${i + 1}. ${q.text}${q.follow ? ` (Follow-up: ${q.follow})` : ""}`), "");
    const planned = r.list.length ? r.list : [];
    if (planned.length) L.push("People:", ...planned.map((p) => `- ${p.name || "Unnamed"}: ${t(p.about) || "describe them"}`), "");
    else L.push(`People: make up ${r.target}, who differ by ${r.vary || "company size and kind of work"}.`, "");
  }
  L.push("When you're done, I'll copy the notes and points into the stakeholder interviews tool at adamroorda.com/toolkit/interviews, where they stay marked as simulated.");
  return L.join("\n");
}

export const SAMPLE = () => ({
  title: "Sample: interviews about one booking page for a local mover (made-up)",
  idea: "One page where customers book a move, the office schedules crews and the owner sees what each job earns",
  plan: { buyer: { target: 5, vary: "Company size, and owner or manager" }, admin: { target: 5, vary: "In-house or outside help, and how many systems they run" }, user: { target: 5, vary: "Dispatch, sales or crew, and years on the job" } },
  topic: "book and schedule moving jobs",
  guide: Object.fromEntries(ROLES.map((r) => [r.id, starter(r.id, "book and schedule moving jobs")])),
  points: [
    { id: "k1", text: "See every crew's day in one place", kind: "want" },
    { id: "k2", text: "Show the return before we pay", kind: "want" },
    { id: "k3", text: "Book in one step from the quote", kind: "want", vs: "k4" },
    { id: "k4", text: "A person checks each booking before it's confirmed", kind: "want" },
    { id: "k5", text: "Crew leads see the job, not the price", kind: "want", vs: "k6" },
    { id: "k6", text: "Crew leads see what the customer was promised", kind: "want" },
    { id: "k7", text: "Record who changed a booking, and when", kind: "want" },
    { id: "k8", text: "It has to work on a phone in the truck", kind: "want" },
    { id: "k9", text: "Text the customer when the crew is on the way", kind: "want" },
    { id: "k10", text: "Prices change after the quote", kind: "pain" },
    { id: "k11", text: "Double bookings when a job runs long", kind: "pain" },
    { id: "k12", text: "A price per seat is too much for a small office", kind: "pain" },
    { id: "k13", text: "New hires take weeks to learn the system", kind: "pain" },
    { id: "k14", text: "It has to send jobs to the accounting software", kind: "want" },
    { id: "k15", text: "Weekend jobs need a second yes", kind: "want" },
  ],
  people: [
    { id: "i1", role: "buyer", source: "simulated", name: "Rosa", about: "Owner of a three-truck company, does her own sales", points: ["k2", "k12", "k3", "k10"],
      notes: "Last time she paid for software it was a quoting app, and she stopped using it in a month.\n\"Tell me what I'd stop losing. If it's two jobs a month, I'm in. If it's a nicer screen, I'm not.\"\nWants a customer to book straight from the quote: \"Every hour they wait, they call someone else.\"" },
    { id: "i2", role: "buyer", source: "simulated", name: "Glen", about: "Operations manager at a 40-truck company, answers to the owners", points: ["k1", "k2", "k15", "k11"],
      notes: "The owners sign anything over a few hundred dollars a month.\n\"Show them what we lost to double bookings last quarter. That's the only slide they'll read.\"\nWeekend jobs pay overtime, so he wants a second person to say yes before one is booked." },
    { id: "i3", role: "buyer", source: "simulated", name: "Amara", about: "Runs a franchise location, follows the franchise's rules", points: ["k14", "k12", "k2"],
      notes: "Can't pick software on her own: the franchise has a list.\n\"If it doesn't send the jobs to our accounting, I'd be typing them twice. Then it costs me time.\"\nPays per seat today and thinks it's too much for four office staff." },
    { id: "i4", role: "buyer", source: "simulated", name: "Pete", about: "Owner of a one-truck company, works on the crew himself", points: ["k12", "k8", "k3"],
      notes: "\"I'm in the truck all day. If it doesn't work on my phone, it doesn't work.\"\nWould pay a flat monthly price. \"Not per person. There's two of us.\"" },
    { id: "i5", role: "buyer", source: "simulated", name: "Lin", about: "Finance lead at a regional mover with three offices", points: ["k2", "k14", "k7"],
      notes: "Signs off on any new tool. \"I want the cost next to what it saves, by office.\"\nAsked who can change a price after it's booked, and whether she'd see it." },
    { id: "i6", role: "admin", source: "simulated", name: "Marisol", about: "Office manager who sets up every new hire's accounts", points: ["k13", "k5", "k7", "k4"],
      notes: "Sets up accounts on a new hire's first day. \"It takes a morning, and then they call me for a week.\"\nCrew leads shouldn't see prices: \"Last year one told a customer the price was too high. We lost the job.\"\nWants every booking looked at by a person before it's confirmed." },
    { id: "i7", role: "admin", source: "simulated", name: "Devon", about: "Outside IT help, looks after five small businesses", points: ["k14", "k7", "k13"],
      notes: "\"Every tool says it connects to everything. Show me the accounting export working before I sign anything.\"\nWants a record of who changed what, so he can answer the owner's questions without guessing." },
    { id: "i8", role: "admin", source: "simulated", name: "Ines", about: "Scheduling lead who also manages user access", points: ["k5", "k4", "k11", "k1"],
      notes: "Double bookings happen when a morning job runs long and nobody moves the afternoon one.\n\"I want to check bookings before they're final. Customers book things we can't do.\"" },
    { id: "i9", role: "admin", source: "simulated", name: "Walt", about: "Owner's son who runs the office systems part time", points: ["k12", "k8", "k13"],
      notes: "Keeps it simple because he's only in two days a week. \"If it needs training, it won't happen.\"" },
    { id: "i10", role: "admin", source: "simulated", name: "Priyanka", about: "Operations admin at a three-office mover, sets permissions for each office", points: ["k5", "k7", "k15"],
      notes: "Each office sets its own prices, and the others shouldn't see them.\nWeekend approvals go to the office lead, and she wants the tool to ask for that yes, not leave it to memory." },
    { id: "i11", role: "user", source: "simulated", name: "Jordan", about: "Dispatcher at a mid-size mover, eight years on the job", points: ["k1", "k11", "k9"],
      notes: "Walked through last Tuesday: three spreadsheets, two phone calls and a missed lunch.\n\"I'd give a lot to see every crew on one screen.\"\nCustomers call to ask where the truck is. \"A text would save me twenty calls a day.\"" },
    { id: "i12", role: "user", source: "simulated", name: "Kay", about: "Sales rep who sends quotes by phone and email", points: ["k10", "k3", "k6"],
      notes: "\"The worst call is the one where the price went up on moving day.\"\nWants a customer to book from the quote while they're still on the phone with her." },
    { id: "i13", role: "user", source: "simulated", name: "Tomas", about: "Crew lead, two years on the job", points: ["k6", "k8", "k9"],
      notes: "\"When a customer says the office promised two hours, I need to see what they promised.\"\nUses only his phone at work." },
    { id: "i14", role: "user", source: "simulated", name: "Abby", about: "Part-time dispatcher on weekends", points: ["k15", "k11", "k4", "k6"],
      notes: "Weekend jobs go wrong when nobody can approve a change. \"I end up texting the owner at nine on a Saturday.\"\nChecks every weekend booking herself before it's confirmed." },
    { id: "i15", role: "user", source: "simulated", name: "Ray", about: "Crew lead at a large mover, fifteen years on the job", points: ["k6", "k8", "k7", "k13"],
      notes: "\"Tell me what's in the house before I get there, and what we said we'd charge for stairs.\"\nDoesn't want to learn another app. \"The last one took a month and they dropped it.\"" },
    { id: "i16", role: "user", source: "simulated", name: "Noelle", about: "Customer care lead who handles complaints after the move", points: ["k10", "k7", "k9"],
      notes: "Most complaints are a price that changed or a crew that was late with no word.\n\"If I can see who changed the booking, I can answer in one call instead of three.\"" },
  ],
});
