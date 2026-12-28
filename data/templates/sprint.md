---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Sprint planning template

**What it's for:** Set capacity, commit ready work with a sprint goal, track the burndown and carry unfinished work into the next sprint.

**Also asked as:** plan the next sprint, iteration or build cycle; what can the team get done in the next two weeks; commit work against capacity with people out; iteration commitment; what goes into the next iteration

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/sprint (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/sprint-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "sprint". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Commit to what the team can really finish, say why it matters, and see each day whether you're on pace.

## How to use it

1. Set the sprint length and each person's days off to get capacity.
2. Use **Auto-fill from the backlog**, then tick or untick items and write the sprint goal.
3. Log the points left at each stand-up and watch the burndown.
4. At the end, open **Finish the sprint**, tick what got done and start the next one. Unfinished work carries over.

## How the method works

Capacity is your velocity times the share of person-days the team is in. Auto-fill then takes refined items from the top of the backlog until that's full. Anything too big to fit is skipped, so check whether a skipped Must item should go in instead.

The burndown compares the points left each day with an even pace from the commitment down to zero. A line above the pace means the team is behind.

When the sprint ends, tick what got finished and start the next one. Finished items drop out of later plans, and unfinished ones go in first, so carried-over work is planned before new work.

## Worked example

*Sample: sprint 1 for online quotes (made-up).* This example is made up, to show the method. Replace it with your own.

12 points committed against about 12 points of capacity. On day 4 of 10, 8 points are left (a little behind).

- Capacity: 12 pts
- Committed: 12 pts
- Team in: 95%
- Burndown: A little behind

> (Sprint goal)
> **Customers can get a price online and see what it includes**

### Burndown, day 4 of 10

(A chart in the sample report.)

### Committed work

| # | Item | Type | Priority | Points |
| --- | --- | --- | --- | --- |
| 1 | Enter my move size and date and see a price | Story | Must | 8 |
| 2 | Price shows $0 when the distance is blank | Bug | Must | 2 |
| 3 | Find out if the text vendor can send arrival texts | Spike | Should | 2 |

### Capacity

| Role | Days in | Days off |
| --- | --- | --- |
| Front-end developer | 10 | 0 |
| Back-end developer | 8 | 2 |
| QA engineer | 10 | 0 |
| Product designer | 10 | 0 |

(38 of 40 person-days. At a velocity of 13, that's about 12 points.)

### Checks

- **Pass** A sprint goal. One sentence on what the sprint is for.
- **Pass** Fits the capacity. The sprint is full.
- **Pass** Only ready work. Every item is refined.
- **Fix** Every ready Must item is in. Pick a window for the crew to arrive didn't fit.
- **Pass** Everything in the sprint is sized. The total counts every item.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/sprint · CC BY 4.0, credit required
