---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Feature ROI template

**What it's for:** Put a dollar return and a payback month on each feature.

**Also asked as:** is this feature worth building; dollar return and payback; business case for a feature; what does each feature earn back

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/roi (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/roi-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "roi". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Put a dollar figure on each feature, using the numbers you've already entered elsewhere, and see when it pays for itself.

## How to use it

1. Use **Pull features from the studio**.
2. Set **Your assumptions**, then add what each person reached is worth.
3. Check **Cash over time** and where ROI disagrees with the studio.

## How the method works

Monthly value is reach per quarter divided by 3, times adoption, times value per person. It's then discounted twice: by the studio's confidence, and by the worst risk on that initiative in the risk matrix (a score of 25 takes half off).

Tie a feature to a segment from market sizing and its reach a year (reach per quarter × 4) is checked against the customers that segment has to serve. The plan's yearly value at full use is checked against the market you can win.

Build cost is effort times the cost of a person-week. Shipping takes effort divided by the team size, in months, and value starts after that. ROI is value minus all costs, divided by all costs, over the months you choose.

## Worked example

*Sample: return on the moving company’s planned tools (made-up numbers).* This example is made up, to show the method. Replace it with your own.

"Auto-import web form leads into the CRM" returns the most for what it costs, 761% over 24 months after confidence and risk.

- Best ROI: 761%
- Fastest payback: Month 3.5
- Build cost, all: $136,000
- No payback in 24 months: 3

### Cash over 24 months

(A chart in the sample report.)

### Return on what it costs

(A chart in the sample report.)

### Against the market

At full use the plan adds $96,192 a year. Market sizing puts what you can win at $5.8M a year.

### The numbers

| # | Feature | Build | Value a month | Confidence | Worst risk | ROI |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Auto-import web form leads into the CRM | $12,000 | $4,920 | 80% | 9 | **761%** |
| 2 | Post-move review request | $4,000 | $520 | 100% | – | **168%** |
| 3 | Text customers a crew arrival window | $8,000 | $1,159 | 100% | 4 | **148%** |
| 4 | Dispatcher drag-and-drop crew board | $24,000 | $365 | 80% | 12 | **-65%** |
| 5 | Instant quote from inventory photos | $40,000 | $560 | 50% | 20 | **-75%** |
| 6 | B2B portal for property managers | $48,000 | $492 | 50% | 9 | **-79%** |

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/roi · CC BY 4.0, credit required
