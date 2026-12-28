// Opportunity scoring: how important each need is and how well it is met, as a 0 to 20 score.
// Shared by the tool page and the MCP server.
import { C } from "./report.js";

export const OKEY = "opportunity";
export const validOp = (v) => Array.isArray(v?.items);

export const SAMPLE = () => ({
  title: "Sample: what customers need from a moving company (made-up survey, 40 people)",
  items: [
    { id: "p1", srcId: "o1", name: "Get a reply before I book someone else", imp: 88, sat: 25 },
    { id: "p2", srcId: "o2", name: "Know the quote won't change on moving day", imp: 80, sat: 35 },
    { id: "p3", srcId: "o3", name: "Know when the crew will show up", imp: 65, sat: 45 },
    { id: "p4", name: "Book without a phone call", imp: 48, sat: 30 },
    { id: "p5", name: "See reviews from people like me", imp: 40, sat: 62 },
    { id: "p6", name: "Pay online after the move", imp: 30, sat: 70 },
  ],
});

// Inputs are top-two-box percentages: share of people who rated it 4 or 5 out of 5.
// A need without both shares isn't scored, so a blank never reads as "Served" or "Urgent".
const given = (v) => v !== "" && v != null && Number.isFinite(+v);
export function analyze(it) {
  const missing = [!given(it.imp) && "share who rate it important", !given(it.sat) && "share who are satisfied"].filter(Boolean);
  if (missing.length) return { ...it, impS: 0, satS: 0, gap: 0, score: 0, zone: "Needs data", missing };
  const imp = Math.max(0, Math.min(100, +it.imp || 0)) / 10, sat = Math.max(0, Math.min(100, +it.sat || 0)) / 10;
  const gap = Math.max(imp - sat, 0), score = imp + gap;
  const zone = score >= 15 ? "Urgent" : score >= 10 ? "Underserved" : sat > imp + 1 ? "Overserved" : "Served";
  return { ...it, impS: imp, satS: sat, gap, score, zone };
}
export const ZONES = [
  ["Urgent", C.bad, "Very important and badly served. Work here first."],
  ["Underserved", C.a, "Important and not met yet. A real opening."],
  ["Served", "#8a9199", "Roughly as good as people need."],
  ["Overserved", "#3b6fd6", "Better than people need. A place to save cost."],
  ["Needs data", "#b3b9c0", "Missing a survey share, so it isn't scored yet."],
];
