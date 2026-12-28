---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Kano analyzer template

**What it's for:** Sort features into must-haves, performance features and delighters.

**Also asked as:** which features are must haves and which delight; basic versus delighter features; what features customers expect; feature categories from a survey

**Who it's for:** Product managers, designers and researchers working out what customers need.

**Stage:** Discover, find the customer needs worth solving.

**Use the live tool:** https://adamroorda.com/toolkit/kano (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/kano-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "kano". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Find out which features people expect, which ones they want more of, and which would surprise them. Then send that straight into prioritization.

## How to use it

1. Use **Log one answer** per person, or pull features from the studio.
2. See **Where each feature lands**.
3. Use **Send to the studio** so the scores count in prioritization.

## How the method works

Each person answers two questions per feature: how they'd feel if it were there, and how they'd feel if it weren't. The pair of answers maps to a category using the standard Kano table. A feature's category is its most common answer.

Better is the share of people who'd be pleased by it: (Attractive + Performance) divided by all useful answers. Worse is the share who'd be upset without it: (Performance + Must-be) over the same total. Reverse and Questionable answers are left out of both.

Sending to the studio sets Customer value to 1 + 4 × the larger of Better and Worse, rounded. That way a must-have and a delighter can both score high, for different reasons.

## Worked example

*Sample: what customers think of the planned features (made-up survey).* This example is made up, to show the method. Replace it with your own.

1 feature is expected by customers: Dispatcher drag-and-drop crew board. Missing it will cost more than building it. Text customers a crew arrival window and Instant quote from inventory photos would delight people without being expected.

- Must-be: 1
- Performance: 1
- Attractive: 2
- Indifferent: 2

### Where each feature lands

(A chart in the sample report.)

(Numbers match the table below. Top right is worth investing in, bottom right is the cost of entry, top left is the surprise that sets you apart.)

### How people answered

(A chart in the sample report.)

### The numbers

| # | Feature | Category | Better | Worse | Suggested value |
| --- | --- | --- | --- | --- | --- |
| 1 | Auto-import web form leads into the CRM | Performance | 0.63 | -0.71 | 4 of 5 |
| 2 | Text customers a crew arrival window | Attractive | 0.67 | -0.36 | 4 of 5 |
| 3 | Instant quote from inventory photos | Attractive | 0.64 | -0.22 | 4 of 5 |
| 4 | Dispatcher drag-and-drop crew board | Must-be | 0.31 | -0.67 | 4 of 5 |
| 5 | Post-move review request | Indifferent | 0.25 | -0.18 | 2 of 5 |
| 6 | B2B portal for property managers | Indifferent | 0.36 | -0.22 | 2 of 5 |

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/kano · CC BY 4.0, credit required
