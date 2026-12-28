// Retro: notes in columns with votes, a team check-in, and a short list of actions that carries into
// the next retro so you can see whether last time's actions actually got done.
import { model as sprintModel } from "./sprint-model.js";
export const RKEY = "retro";
// The sprint's numbers from sprint planning: points committed and done, the goal and the team size.
export function sprintNums(sp, bl, st) {
  const { c, b } = sprintModel(sp, bl, st);
  return { committed: c.pts, done: Math.max(0, c.pts - b.left), goal: sp.goal, team: sp.team.length, state: b.state };
}
export const validRT = (v) => Array.isArray(v?.notes) && Array.isArray(v?.actions) && Array.isArray(v?.mood);
export const FORMATS = {
  wwi: { name: "Went well, didn't, try next", cols: ["Went well", "Didn't go well", "Try next"], fix: [1, 2] },
  ssc: { name: "Start, stop, continue", cols: ["Start", "Stop", "Continue"], fix: [0, 1] },
  "4l": { name: "Liked, learned, lacked, longed for", cols: ["Liked", "Learned", "Lacked", "Longed for"], fix: [2, 3] },
};
const day = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
export const today = () => iso(Date.now());
export const inDays = (n) => iso(Date.now() + n * day);

export const SAMPLE = () => ({
  title: "Sample: retro for sprint 1 of online quotes (made-up)",
  format: "wwi", date: today(), useSprint: true, committed: 18, done: 13, prevMood: 3.4,
  ai: { on: true, well: ["The research agent's summaries cut the prep for planning"], misfires: ["The router sent two bug reports to the spec writer", "The release notes agent stopped at its token budget twice"], overrun: "None. The month is well under the estimate", est: 70, actual: 52, changes: ["Name bug reports in the test runner's description so the router sends them there", "Raise the release notes agent's token budget to 40,000"] },
  mood: [0, 1, 2, 1, 0],
  notes: [
    { id: "n1", col: 0, text: "The quote page shipped on day 8", votes: 3 },
    { id: "n2", col: 0, text: "QA helped write the stories, so fewer surprises in testing", votes: 4 },
    { id: "n3", col: 0, text: "Pairing on the CRM field map", votes: 1 },
    { id: "n4", col: 1, text: "Two stories weren't ready when the sprint started", votes: 5 },
    { id: "n5", col: 1, text: "The back-end developer was out two days and nobody re-planned", votes: 3 },
    { id: "n6", col: 1, text: "Waited three days for the text vendor's answer", votes: 2 },
    { id: "n7", col: 2, text: "Refine the top of the backlog a week ahead", votes: 4 },
    { id: "n8", col: 2, text: "Check who's out during sprint planning", votes: 2 },
    { id: "n9", col: 2, text: "Ask outside vendors on day one", votes: 1 },
  ],
  actions: [
    { id: "a1", prev: true, text: "Write acceptance criteria before sprint planning", owner: "Product", due: inDays(-10), done: true, noteId: "" },
    { id: "a2", prev: true, text: "Keep standup to 15 minutes", owner: "Whole team", due: inDays(-10), done: false, noteId: "" },
    { id: "a3", prev: false, text: "Hold a 30-minute refinement every Wednesday", owner: "Product", due: inDays(7), done: false, noteId: "n4" },
    { id: "a4", prev: false, text: "Email outside vendors on the first day of the sprint", owner: "Engineering", due: inDays(3), done: false, noteId: "n6" },
  ],
});

export function moodOf(m) {
  const n = m.reduce((t, x) => t + (+x || 0), 0);
  return { n, avg: n ? m.reduce((t, x, i) => t + (+x || 0) * (i + 1), 0) / n : 0 };
}
export function analyze(s, team = 0) {
  const f = FORMATS[s.format] || FORMATS.wwi;
  const cols = f.cols.map((name, i) => ({ name, i, fix: f.fix.includes(i), notes: s.notes.filter((n) => Math.min(n.col, f.cols.length - 1) === i).sort((a, b) => (b.votes || 0) - (a.votes || 0)) }));
  const fixNotes = cols.filter((c) => c.fix).flatMap((c) => c.notes).sort((a, b) => (b.votes || 0) - (a.votes || 0));
  // The top problem is the most-voted note to fix. With no votes yet, no note is on top.
  const top = fixNotes[0] && (+fixNotes[0].votes || 0) > 0 ? fixNotes[0] : null;
  const prev = s.actions.filter((a) => a.prev), fresh = s.actions.filter((a) => !a.prev);
  const prevDone = prev.filter((a) => a.done).length;
  const follow = prev.length ? prevDone / prev.length : null;
  const mood = moodOf(s.mood);
  const delivered = +s.committed ? Math.min(1, (+s.done || 0) / +s.committed) : null;
  const q = (l) => l.map((a) => `“${a.text}”`).join(", ");
  const unowned = fresh.filter((a) => !String(a.owner || "").trim() || !a.due);
  const linked = top && s.actions.some((a) => a.noteId === top.id && !a.done);
  const checks = [
    ["Last retro's actions got done", follow == null || follow >= 2 / 3, follow == null ? "Nothing carried over from last time" : follow >= 2 / 3 ? `${prevDone} of ${prev.length} done` : `${prevDone} of ${prev.length} done. Talk about ${q(prev.filter((a) => !a.done))} before adding more`],
    ["Every new action has an owner and a date", !unowned.length, unowned.length ? `Add them to ${q(unowned)}` : "Nobody leaves wondering who's doing what"],
    ["Three new actions at most", fresh.length <= 3, fresh.length <= 3 ? "Few enough that they'll actually happen" : `There are ${fresh.length}. Keep the three that matter most`],
    ["The top problem has an action", !fixNotes.length || !!linked, !fixNotes.length ? "No problems noted yet" : !top ? "Vote on the problems to find the top one" : linked ? `“${top.text}” got the most votes and has an action` : `“${top.text}” got the most votes but has no action yet`],
    ["Everyone checked in", !team || mood.n >= team, !team ? "Add the team in sprint planning to count check-ins" : mood.n >= team ? `${mood.n} of ${team} people checked in` : `${mood.n} of ${team} people checked in so far`],
    ["Something good is on the board", cols.some((c) => !c.fix && c.notes.length), cols.some((c) => !c.fix && c.notes.length) ? "The team names what worked, so it keeps happening" : "Add what went well, not only what to fix"],
  ];
  return { f, cols, top, fixNotes, prev, fresh, prevDone, follow, mood, delivered, checks, votes: s.notes.reduce((t, n) => t + (n.votes || 0), 0) };
}
