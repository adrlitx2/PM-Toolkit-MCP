---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Risk matrix template

**What it's for:** Rate each risk before and after its plan.

**Also asked as:** what could go wrong; risk register; likelihood and impact of each risk; mitigation plan; when to review each risk; which risks are getting worse

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/risk (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/risk-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "risk". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See which risks could sink a plan, what each fix buys you, and how much risk each initiative carries.

## How to use it

1. Use **Pull risks from PRDs**, or add your own.
2. Rate each risk today and after its plan, then flip the grid to **After the plans**.
3. Use **Send to the studio** to update each initiative's delivery risk.

## How the method works

Each risk gets a likelihood and an impact from 1 to 5. The score is the two multiplied, so 25 is the worst. Rate it twice: as things are today, and as they'd be once the plan is done. Switch the grid to "After the plans" to see what the plans buy you. Give each risk an owner, a date they'll look at it again, and which way it's heading. A review date that has passed shows as overdue.

Sending to the studio uses today's score, not the hoped-for one, so a plan only lowers delivery risk once you've done it and re-rated it.

## Worked example

*Sample: risks on the moving company’s planned tools (made-up).* This example is made up, to show the method. Replace it with your own.

1 risk is high today. The biggest is "Photo quotes come out wrong for full houses". With the plans in place, none would stay high. 1 review is overdue. 2 risks are rising.

- High: 1
- Medium: 5
- Low: 1
- High after plans: 0

### Before and after the plans

(Left: today. Right: once each plan is done. Numbers match the table.)

### How much each plan lowers the score

(A chart in the sample report.)

### The numbers

| # | Risk | Initiative | Before | After | Plan |
| --- | --- | --- | --- | --- | --- |
| 1 | Photo quotes come out wrong for full houses | Instant quote from inventory photos | **20** | **9** | Reduce: A person checks any quote over three bedrooms |
| 2 | Customers won't photograph every room | Instant quote from inventory photos | **12** | **6** | Avoid: Offer a video walk-through instead |
| 3 | Dispatchers keep using the whiteboard | Dispatcher drag-and-drop crew board | **12** | **6** | Reduce: Design it with two dispatchers, run both for two weeks |
| 4 | CRM API rate limits during evening spikes | Auto-import web form leads into the CRM | **9** | **4** | Reduce: Queue and retry, alert after 5 minutes |
| 5 | Property managers expect their own pricing | B2B portal for property managers | **9** | **9** | Accept: Decide pricing after five pilot buildings |
| 6 | Form fields don't map cleanly to CRM fields | Auto-import web form leads into the CRM | **8** | **4** | Reduce: Review the field map with sales before build |
| 7 | Arrival texts go to a wrong number | Text customers a crew arrival window | **4** | **2** | Reduce: Confirm the mobile number at booking |

### When each owner looks again

| # | Risk | Owner | Next review | Trend |
| --- | --- | --- | --- | --- |
| 1 | Photo quotes come out wrong for full houses | Sales lead | **Dec 27, overdue** | ↑ Rising |
| 2 | Customers won't photograph every room | Product | Jan 12 | → Steady |
| 3 | Dispatchers keep using the whiteboard | Operations | Jan 3 | ↑ Rising |
| 4 | CRM API rate limits during evening spikes | Engineering | Jan 5 | → Steady |
| 5 | Property managers expect their own pricing | Founder | Jan 28 | → Steady |
| 6 | Form fields don't map cleanly to CRM fields | Product | Jan 1 | ↓ Falling |
| 7 | Arrival texts go to a wrong number | Sales | Jan 19 | ↓ Falling |

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/risk · CC BY 4.0, credit required
