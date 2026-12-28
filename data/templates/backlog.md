---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Backlog manager template

**What it's for:** Order the work, see where your velocity cuts it into sprints and keep the top refined.

**Also asked as:** groom the backlog; order the tickets and see which sprint they land in; keep the top of the backlog refined; product backlog

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/backlog (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/backlog-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "backlog". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Keep one ordered list of everything the team could do next, and know how many sprints it adds up to.

## How to use it

1. Use **Pull in user stories**, then add any bugs, tech debt and spikes.
2. Set your velocity from the last few sprints and read the forecast.
3. Sort by priority and value, then refine anything near the top that isn't ready.

## How the method works

The list is read from the top. Items fill a sprint until the next one would go over your velocity, then the next sprint starts. One item bigger than the velocity gets a sprint of its own, which is a sign it should be split.

Sorting puts Must items first, then Should, Could and Won't. Inside each group, items with more value per story point go higher.

## Worked example

*Sample: online quotes for a local mover (made-up).* This example is made up, to show the method. Replace it with your own.

39 points of work is about 3 sprints at 13 points each. 2 items in the next two sprints still need refining.

- Items: 8
- Points: 39
- Sprints at this velocity: 3
- Health checks: 4 of 5

### Forecast at 13 points a sprint

(A chart in the sample report.)

### Health checks

- **Fix** Two sprints of ready work. 2 items still need refining.
- **Pass** Nothing over 8 points near the top. Everything near the top fits in a sprint.
- **Pass** Must items first. Order matches priority.
- **Pass** Everything sized. The forecast counts everything.
- **Pass** Every item has a value score. Each item says what it's worth.

### The backlog, in order

| # | Item | Type | Priority | Points | Ready | Sprint |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Enter my move size and date and see a price | Story | Must | 8 | Yes | 1 |
| 2 | Price shows $0 when the distance is blank | Bug | Must | 2 | Yes | 1 |
| 3 | Pick a window for the crew to arrive | Story | Must | 3 | Yes | 1 |
| 4 | Find out if the text vendor can send arrival texts | Spike | Should | 2 | Yes | 2 |
| 5 | New online bookings to show on the crew board | Story | Should | 5 | No | 2 |
| 6 | Each quote saved to the CRM through its API | Story | Should | 3 | No | 2 |
| 7 | Move the quote math into one shared module | Tech debt | Could | 3 | Yes | 2 |
| 8 | A text when the crew is close | Story | Could | 13 | No | 3 |

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/backlog · CC BY 4.0, credit required
