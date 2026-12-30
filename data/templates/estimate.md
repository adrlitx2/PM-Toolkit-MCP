---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Story point estimator template

**What it's for:** Size stories planning poker style, catch votes that are far apart and send the agreed sizes to the backlog.

**Also asked as:** size the work; estimate effort for stories; planning poker; how big is each ticket

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/estimate (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/estimate-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "estimate". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Size the backlog as a team, spot where people pictured different work, and send the agreed sizes straight to the backlog.

## How to use it

1. Use **Pull from the backlog**, or add items, and list who votes: the people who will do the work.
2. For each item, everyone picks a card at the same time, then enter the votes. Close votes get a size on their own.
3. Talk through the items flagged as far apart or unsure, set the agreed size with a note on why, then use **Send sizes to the backlog**.

## How the method works

Each person picks a card from the usual scrum poker deck: 0 if it's already done, ½ for a tiny change, then 1, 2, 3, 5, 8, 13, 20, 40 or 100 points, or ? when they can't size it yet. The gaps grow as the numbers grow, because bigger work is harder to size exactly, and a 100 means it's too big to size, so split it.

When everyone's votes sit within one card of each other, the tool uses the card nearest the middle vote, rounding up on a tie. When the lowest and highest votes are two or more cards apart, or anyone votes ?, the item waits for a conversation and an agreed size.

Anything over 13 points is flagged to split before it goes in a sprint. Sending sizes updates the backlog, and the user story behind each linked item, so the sprint forecast uses the agreed numbers.

James Grenning first wrote up this way of voting in 2002 as Planning Poker, now a registered trademark of Mountain Goat Software. This tool is my own version, and it isn't affiliated with or endorsed by either of them.

## Worked example

*Sample: sizing the online quotes backlog (made-up).* This example is made up, to show the method. Replace it with your own.

4 of 6 items have a size, 16 points in all. 2 still need a conversation, starting with "New online bookings show on the crew board".

- Items: 6
- Sized: 4 of 6
- Points: 16
- To talk through: 2

### Where the votes landed

(A chart in the sample report.)

### Health checks

- **Pass** Three or more people vote on each item. Every item has at least three votes.
- **Fix** No open questions. Someone voted ? on an item, so answer that before sizing it.
- **Fix** Wide splits talked through. Guesses two or more cards apart mean people pictured different work.
- **Pass** Nothing too big for a sprint. Everything is 13 points or fewer.
- **Fix** Every item has a size. 4 of 6 items sized.

### Every item

| # | Item | Front end | Back end | QA | Design | Size | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Enter move size and date and see a price | 8 | 8 | 5 | 8 | 8 | Agreed |
| 2 | Price shows $0 when the distance is blank | 1 | 2 | 2 | 1 | 2 | Agreed |
| 3 | Pick a window for the crew to arrive | 3 | 3 | 2 | 3 | 3 | Agreed |
| 4 | New online bookings show on the crew board | 3 | 8 | 5 | ? | - | Questions first |
| 5 | Each quote saved to the CRM | 2 | 5 | 3 | 3 | 3 | Agreed |
| 6 | A text when the crew is close | 13 | 20 | 13 | 8 | - | Talk it through |

### Notes from the discussion

- **Each quote saved to the CRM:** Back end worried about the CRM's limits. The spike answers that, so 3 holds.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/estimate · CC BY 4.0, credit required
