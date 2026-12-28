---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Dependency mapper template

**What it's for:** Map what waits on what, find the longest chain and give outside work a plan.

**Also asked as:** what is blocked by what; dependencies between teams; critical path; outside work we are waiting on

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/deps (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/deps-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "deps". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See what has to happen first, where outside teams can hold you up, and which chain of work sets the finish.

## How to use it

1. Use **Pull in the backlog**, then add any work another team owes you.
2. Open each item and tick what it waits on.
3. Give outside work a ROAM status and a date, and fix any backlog order the checks flag.

## How the method works

Each item sits one column to the right of the last thing it waits on, so the left column is work that can start now. The longest chain is the path with the most story points.

The checks look for loops, backlog order that puts an item above work it needs, outside dependencies with no ROAM status or expected date, and any one item that holds up three or more.

## Worked example

*Sample: online quotes for a local mover (made-up).* This example is made up, to show the method. Replace it with your own.

The longest chain is 3 items and 16 points. 3 checks need attention.

- Items: 9
- Links: 7
- Longest chain: 16 pts
- Checks: 2 of 5

### The map

(A chart in the sample report.)

> **Longest chain, 16 points**
> Enter my move size and date and see a price → Pick a window for the crew to arrive → New online bookings to show on the crew board

### Checks

- **Pass** No loops. Everything can start somewhere.
- **Fix** Backlog order fits. Each quote saved to the CRM through its API sits above Move the quote math into one shared module, which it needs.
- **Fix** Outside work has a plan. Contract with the text vendor has no ROAM status.
- **Fix** Outside work has a date. 1 outside item has no expected date.
- **Pass** No single item holds up three or more. The waiting is spread out.

### Outside dependencies

| Item | Team | Expected | ROAM |
| --- | --- | --- | --- |
| Crew board accepts bookings from outside | Operations software | Sprint 2 | Owned |
| Contract with the text vendor | Finance | Not set | Not set |

(ROAM: Resolved, Owned, Accepted or Mitigated.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/deps · CC BY 4.0, credit required
