---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# KPI dashboard template

**What it's for:** See if each metric is on pace to hit its target, and which features people actually use.

**Also asked as:** are we on track to hit our numbers; metrics dashboard against targets; which features people actually use; weekly metrics check

**Who it's for:** Product managers and teams setting goals, checking what's working and reporting to stakeholders.

**Stage:** Measure, set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked.

**Use the live tool:** https://adamroorda.com/toolkit/kpi (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/kpi-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "kpi". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Track each metric against its target and its deadline. Status comes from pace, so you see trouble while there's still time to act.

## How to use it

1. Use **Add metric**, or bring metrics over from the PRD.
2. Set each target and deadline.
3. Read **Overall health** and the list, worst first.
4. Under **Feature usage**, paste your product's daily counts (date, feature, count) to see which features people use, which are growing, and which almost nobody touches.

## How the method works

Progress is how far you've come from baseline to target. Time gone is how much of the start-to-due window has passed. The tick on each bar marks where you'd be on a straight line.

Pace is progress divided by time gone. At 90% or better it's on track, 60% to 90% is at risk, and below that it's off track. A metric moving the wrong way is always off track.

Overall health averages each metric's pace, capped at 100, using the weights you set. Metrics from a PRD keep a note of where they came from.

Feature usage adds up each feature's uses over the latest period and the one before. Share is its part of all uses in the latest period, and the trend is growing or falling when it moved 10% or more. A feature under your floor, or with no uses at all, is barely used.

## Worked example

*Sample: sales and dispatch health (made-up numbers).* This example is made up, to show the method. Replace it with your own.

Overall health is 74 out of 100. 1 metric is off track: Median time to first reply.

- Off track: 1
- At risk: 1
- On track or hit: 2

(Health is the weighted pace across 4 metrics. 100 means every metric is at or ahead of where it should be by now.)

### North Star

North Star

#### Booked moves per week

**49.0** (now, target 55.0)

On track

### Every metric, worst first

(The bar is progress from baseline to target. The tick is how much of the time window has gone.)

Median time to first reply

Off track

190.0

Web leads missing from CRM

At risk

5.0

Booked moves per week

On track

49.0

Five-star review rate

On track

74.0

### Feature usage

(Last 7 days to 2026-12-29: 2,759 uses, +4% on the 7 days before. Share is each feature's part of all uses.)

Instant quote

Steady

1,041 uses · 37.7% of all · +4%

Crew arrival texts

Steady

625 uses · 22.7% of all · -1%

Online booking

Steady

541 uses · 19.6% of all · +2%

Photo quote

Growing

495 uses · 17.9% of all · +13%

Move checklist

Barely used

36 uses · 1.3% of all · -12%

Referral link

Barely used

21 uses · 0.8% of all · +0%

(Under 3% of uses: Move checklist, Referral link. Each one is worth a call: improve it, explain it better, or cut it.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/kpi · CC BY 4.0, credit required
