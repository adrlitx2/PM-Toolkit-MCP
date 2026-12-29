---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Velocity and release forecast template

**What it's for:** Log what each sprint finished, read a steady velocity and see when the backlog lands, best to worst case.

**Also asked as:** when will it be done; release date forecast; how much do we finish per sprint; delivery forecast best to worst case

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/velocity (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/velocity-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "velocity". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See how much your team really finishes in a sprint, and when the rest of the backlog is likely to land, as a range rather than one hopeful date.

## How to use it

1. Log your last few sprints: points committed at planning, points finished, and points added after the sprint started.
2. Read the forecast. The likely case uses your recent average, and the best and worst cases use your best and worst sprints, with dates once you set when the next sprint starts.
3. Fix what the checks flag, then use **Use in the backlog** so the backlog and sprint planning plan to the same velocity.

## How the method works

Velocity is the average of points finished in your last few sprints. Points left divided by that average, rounded up, gives the likely number of sprints. The best case uses your best sprint in that window and the worst case your worst, so the range shows how much your pace varies.

Points added after planning eat into what the team can burn down. If that keeps happening, the forecast also shows the likely case at your average minus what usually gets added. Dates count whole sprints from the day the next one starts.

The checks flag a forecast built on too little history, a pace that swings more than about 20%, a team finishing under 80% of what it commits, and more than about 15% of a sprint being added after planning.

## Worked example

*Sample: online quotes team, last six sprints (made-up).* This example is made up, to show the method. Replace it with your own.

At 14.7 points a sprint, the 39 points left take 3 sprints, landing about Feb 11, 2027. Best case 3 sprints, worst case 4 sprints.

- Velocity: 14.7 a sprint
- Points left: 39
- Likely done in: 3 sprints
- Checks: 4 of 5

### Points per sprint

(A chart in the sample report.)

### When the backlog lands

(A chart in the sample report.)

| Case | Pace | Sprints | Lands about |
| --- | --- | --- | --- |
| Best | 18 | 3 | Feb 11, 2027 |
| Likely | 14.7 | 3 | Feb 11, 2027 |
| Worst | 12 | 4 | Feb 25, 2027 |
| Likely, if scope keeps growing | 12.0 | 4 | Feb 25, 2027 |

### Health checks

- **Pass** Three or more sprints of history. 6 sprints logged.
- **Pass** Velocity is steady. Finished points vary by about 17% sprint to sprint.
- **Pass** The team finishes what it commits. 81% of committed points got done in the last 3 sprints.
- **Fix** Scope added mid-sprint is small. About 2.7 points a sprint get added after planning.
- **Pass** The rest of the backlog is sized. 39 points left to forecast.

### Sprint history

| Sprint | Committed | Finished | Added after planning |
| --- | --- | --- | --- |
| Sprint 1 | 20 | 13 | 3 |
| Sprint 2 | 18 | 15 | 2 |
| Sprint 3 | 18 | 17 | 0 |
| Sprint 4 | 17 | 14 | 4 |
| Sprint 5 | 18 | 18 | 1 |
| Sprint 6 | 19 | 12 | 3 |

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/velocity · CC BY 4.0, credit required
