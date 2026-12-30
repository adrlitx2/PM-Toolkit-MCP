---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Launch checklist template

**What it's for:** Check a release is ready, call go or no-go from the blockers and roll it out in steps.

**Also asked as:** are we ready to launch; go or no-go; release readiness checklist; staged rollout plan

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/launch (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/launch-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "launch". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See whether a release is ready to go out, what still blocks it, and how it reaches customers a step at a time.

## How to use it

1. Set launch day, then add the standard list and any open risks from the risk matrix.
2. Give each item an owner and a date, and mark the ones the release can't go without as blockers.
3. Plan the rollout in steps, each with what would make you stop.

## How the method works

Readiness is the share of items done, with blockers weighted three to one. Items marked not needed are left out.

The AI eval gate is done only when the AI eval scorecard says ready to ship. Until then it stays in progress and blocks the launch.

The call is go once every blocker is done. It's at risk when a blocker is late or due after launch day, or when launch day has passed with blockers open. Rollout steps sort by their share, smallest first.

## Worked example

*Sample: photo quotes for apartments at a moving company (made-up).* This example is made up, to show the method. Replace it with your own.

Launch date at risk: 53% ready, 4 blockers open, 1 item late. 10 days to launch.

- Readiness: 53%
- Open blockers: 4
- Late items: 1
- Launch: Jan 9

**Launch date at risk.** A blocker is late or due after launch day.

### By area

| Area | Done |  | Open blockers |
| --- | --- | --- | --- |
| Product | 1 of 2 |  | 1 |
| Quality | 2 of 3 |  | 1 |
| Support | 0 of 2 |  | 1 |
| Marketing | 0 of 1 |  | 0 |
| Legal and privacy | 0 of 1 |  | 1 |
| Operations | 2 of 2 |  | 0 |
| Measurement | 1 of 1 |  | 0 |

### Open blockers

| Item | Owner | Due | Status |
| --- | --- | --- | --- |
| Offer a video walk-through when photos are missing (Medium risk · owner Product · next review Jan 13) | Product | Due Jan 3 | In progress |
| Sales team trained on reading a photo quote | Sales lead | Late by 2 days | In progress |
| Privacy notice says photos are deleted 90 days after the move | No owner | Due Jan 4 | Not started |
| AI evals meet the launch bar | Product | Due Jan 2 | In progress |

### The checklist

| Area | Item | Owner | Due | Status |
| --- | --- | --- | --- | --- |
| Product | Quotes land within 10% of the final price on 50 test apartments **· blocker** | Product | Dec 18 | Done |
| Product | Offer a video walk-through when photos are missing **· blocker** | Product | Jan 3 | In progress |
| Quality | Tested on the three oldest phones in our booking data **· blocker** | Engineering | Dec 24 | Done |
| Quality | Quotes over three bedrooms go to a person **· blocker** | Sales lead | Dec 27 | Done |
| Support | Sales team trained on reading a photo quote **· blocker** | Sales lead | Dec 28 | In progress |
| Support | Help page on taking room photos | Support | Jan 7 | Not started |
| Marketing | Email to past apartment customers | Marketing | Jan 13 | Not started |
| Legal and privacy | Privacy notice says photos are deleted 90 days after the move **· blocker** |  | Jan 4 | Not started |
| Operations | Crew leads see the photos before the move | Operations | Jan 6 | Done |
| Operations | Switch to turn photo quotes off without a release **· blocker** | Engineering | Dec 29 | Done |
| Measurement | Booked moves and quote accuracy tracked from launch day **· blocker** | Product | Jan 5 | Done |
| Quality | AI evals meet the launch bar **· blocker** | Product | Jan 2 | In progress |
| Marketing | Press release | Marketing |  | Not needed |

### Rollout

| Step | Share |  | From | Stop if |
| --- | --- | --- | --- | --- |
| Staff and friends | 1% |  | Jan 9 | Any quote more than 20% off the final price |
| One in ten apartment quotes | 10% |  | Jan 16 | Five-star reviews on these moves drop below 70% |
| All apartment quotes | 100% |  | Jan 30 |  |

### Checks

- **Fix** Every open blocker has an owner and a due date. Add them to “Privacy notice says photos are deleted 90 days after the move”.
- **Pass** Blockers are due before launch day. The plan finishes before the release does.
- **Pass** The rollout grows in steps with a reason to stop. Each step says what would make you stop before it goes wider.
- **Pass** Support hears before customers do. Someone owns telling the people who answer customers.
- **Pass** Success has a number. You'll know whether it worked, not just whether it shipped.
- **Pass** Launch day is set. Every due date can be checked against it.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/launch · CC BY 4.0, credit required
