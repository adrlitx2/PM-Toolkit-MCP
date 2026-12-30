---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# User story builder template

**What it's for:** Write stories with acceptance criteria, size them and check they're ready for a sprint.

**Also asked as:** break the feature into user stories; acceptance criteria; tickets ready for development; definition of ready

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/stories (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/stories-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "stories". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Turn the spec into stories a team can pick up, with clear tests for done and a size for each.

## How to use it

1. Use **Pull from the PRD** to bring in the stories from your spec, or add your own.
2. Give each one a size in story points and write its acceptance criteria as Given, When, Then.
3. Fix whatever the INVEST checks flag until the stories you need read Ready.

## How the method works

A user story says who wants something, what they want and why. Acceptance criteria say how you'll know it's done, written as Given, When, Then so anyone can test them.

Each story is checked against INVEST: it should stand on its own, say what rather than how, carry a reason, have a size, fit in a sprint and be testable. Ready stories are the ones a team can pull into a sprint without more questions.

The INVEST checks come from Bill Wake. This tool is my own version.

## Worked example

*Sample: online quotes for a local mover (made-up).* This example is made up, to show the method. Replace it with your own.

2 of 5 stories are ready for a sprint, worth 11 of 32 points. Stories over 8 points should be split first. 1 still needs acceptance criteria.

- Stories: 5
- Points: 32
- Ready for a sprint: 11 pts
- Need splitting: 1

### Points by priority

(A chart in the sample report.)

### INVEST checks

| # | Story | I | N | V | E | S | T |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | As a person booking a local move, I want to enter my move size and date and see a price, so that I can book without waiting for a call back. | Yes | Yes | Yes | Yes | Yes | Yes |
| 2 | As a person booking a local move, I want to pick a window for the crew to arrive, so that I can plan the day around it. | Yes | Yes | Yes | Yes | Yes | Yes |
| 3 | As a dispatcher, I want new online bookings to show on the crew board, so that no crew gets booked twice. | No | Yes | Yes | Yes | Yes | Yes |
| 4 | As a sales coordinator, I want each quote saved to the CRM through its API, so that I can follow up on quotes that didn't book. | Yes | No | Yes | Yes | Yes | Yes |
| 5 | As a customer, I want a text when the crew is close, so that I'm ready at the door. | Yes | Yes | Yes | Yes | No | No |

(Independent, Negotiable, Valuable, Estimable, Small and Testable. A story is ready when it passes all six.)

### Stories and acceptance criteria

> **1. As a person booking a local move, I want to enter my move size and date and see a price, so that I can book without waiting for a call back.**
> (Must · 8 points · Ready)

> **2. As a person booking a local move, I want to pick a window for the crew to arrive, so that I can plan the day around it.**
> (Must · 3 points · Ready)

> **3. As a dispatcher, I want new online bookings to show on the crew board, so that no crew gets booked twice.**
> (Should · 5 points · Almost)

> **4. As a sales coordinator, I want each quote saved to the CRM through its API, so that I can follow up on quotes that didn't book.**
> (Should · 3 points · Almost)

> **5. As a customer, I want a text when the crew is close, so that I'm ready at the door.**
> (Could · 13 points · Needs work)
> No acceptance criteria yet.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/stories · CC BY 4.0, credit required
