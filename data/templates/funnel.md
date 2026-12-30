---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# AARRR funnel template

**What it's for:** Count each stage from first visit to referral, find the step that leaks most and see what fixing it is worth.

**Also asked as:** where do we lose users; conversion from visit to paying; activation and retention drop-off; growth funnel leaks

**Who it's for:** Product managers and teams setting goals, checking what's working and reporting to stakeholders.

**Stage:** Measure, set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked.

**Use the live tool:** https://adamroorda.com/toolkit/funnel (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/funnel-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "funnel". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See where people drop off between finding you and telling a friend, which step to fix first, and how many more customers fixing it would bring.

## How to use it

1. Write who counts at each stage, then enter this period's and last period's counts.
2. Set a conversion target for each step.
3. Read the leakiest step, try the what-if and link the work aimed at it.

## How the method works

Each step's conversion is the count at that stage divided by the count at the stage before. End to end is the last stage divided by the first.

The leakiest step is the one furthest below its target. The what-if raises one step by the points you choose, keeps every other step's conversion the same, and counts how many more people reach Revenue and Referral.

Bar widths use a log scale, because the first stage is often a hundred times the last. Read the numbers for size, and the widths for shape.

AARRR comes from Dave McClure. This tool is my own version.

## Worked example

*Sample: a local mover’s monthly funnel (made-up numbers).* This example is made up, to show the method. Replace it with your own.

Retention leaks the most: 62% convert against a 70% target. Five points better there would mean about 16 more at the Revenue step this month.

- End to end: 0.3%
- Leakiest step: Retention
- Checks: 4 of 5

### This month

(A chart in the sample report.)

(Bar widths use a log scale so the small stages stay visible. Read the numbers, not the widths.)

### Every step

| Step | Now | Last | Target |
| --- | --- | --- | --- |
| Activation | **7.0%** | 6.9% | 8% |
| Retention | **62%** | 66% | 70% |
| Revenue | **38%** | 36% | 45% |
| Referral | **21%** | 17% | 25% |

### Checks

- **Pass** Every stage is defined. Each stage says who counts.
- **Pass** Each stage is a subset of the one before. Counts shrink down the funnel, so each step reads as a conversion.
- **Pass** Every step has a target. Each step after Acquisition has a conversion target.
- **Fix** The leakiest step has work behind it. Retention is the step to fix. Link an OKR or roadmap item to it.
- **Pass** Last period is filled in. Every stage can be compared with last period.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/funnel · CC BY 4.0, credit required
