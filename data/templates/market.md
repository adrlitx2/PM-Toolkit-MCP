---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Market sizing template

**What it's for:** Size the market bottom-up into TAM, SAM and SOM, rank the segments to start with, and check feature ROI against it.

**Also asked as:** how big is the market; how many customers could buy this and what is it worth; addressable opportunity and revenue ceiling; back-of-envelope market size; how many customers or companies could use it

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/market (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/market-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "market". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Count the customers in each segment, see what you can serve and win, and pick the segment to go after first.

## How to use it

1. Split the market into segments: groups of buyers with the same need and the same way to reach them.
2. For each, enter how many customers there are, what one is worth a year, and the share you can serve and win. Name where each count comes from.
3. Start with the top-ranked segment, then tie features to segments in Feature ROI to check the plan fits the market.

## How the method works

For each segment, TAM is customers × what one is worth a year. SAM keeps the share you can serve today, and SOM keeps the share of that you can win over your horizon. The totals add the segments up.

The revenue ramp starts slow and reaches the full SOM in the last year. The segment score turns size (each segment's SOM against the largest) and your 1 to 5 ratings into 0 to 100, averaged by your weights.

Feature ROI reads these segments. Tie a feature to a segment there and it flags any feature that claims to reach more customers than the segment has, and checks that the plan's yearly value fits inside what you can win.

## Worked example

*Sample: a moving company’s market in one metro area (made-up).* This example is made up, to show the method. Replace it with your own.

Bottom-up, the market is $279M a year. You can serve $198M of it and could win about $5.8M within 3 years. Start with “Local household moves”.

- TAM: $279M
- SAM: $198M
- SOM: $5.8M
- Start with: Local household moves

### Your market, a year

(A chart in the sample report.)

### What you can win, by segment

(A chart in the sample report.)

### Revenue toward SOM

(A chart in the sample report.)

### Where to start

| # | Segment | Score |  | Growing | Easy to reach | Fits what you sell |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Local household moves | 84 |  | 3 | 4 | 5 |
| 2 | Property managers | 63 |  | 4 | 3 | 4 |
| 3 | Long-distance household moves | 54 |  | 3 | 3 | 3 |
| 4 | Senior moves | 54 |  | 5 | 3 | 4 |
| 5 | Office moves | 32 |  | 2 | 2 | 3 |

### The numbers

| Segment | Customers | Worth a year | Serve | Win | Source |
| --- | --- | --- | --- | --- | --- |
| Local household moves | 85,000 | $1.4k | 60% | 3% | Households that move a year × share that hire movers |
| Property managers | 2,500 | $18k | 70% | 4% | Licensed property management firms in the area |
| Long-distance household moves | 12,000 | $5.5k | 100% | 2% | Out-of-area moves a year from the county's figures |
| Senior moves | 6,000 | $2.2k | 60% | 5% | Not given |
| Office moves | 4,000 | $9.0k | 60% | 3% | Businesses that relocate a year |

### Checks

- **Pass** Every segment has its numbers. Each segment has a count, a value and both shares.
- **Fix** Every count has a source. Say where the customer count for “Senior moves” comes from.
- **Pass** The share you plan to win is realistic. No segment plans to win more than 15% of what you can serve.
- **Pass** No one segment carries the plan. What you can win is spread across segments.
- **Pass** Top-down agrees with bottom-up. The two totals are within 2× of each other.
- **Pass** Every segment has a value per customer. Each segment says what a customer is worth.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/market · CC BY 4.0, credit required
