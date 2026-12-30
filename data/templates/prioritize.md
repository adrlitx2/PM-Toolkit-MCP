---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Prioritization studio template

**What it's for:** Blend RICE, ICE and weighted scoring into one rank.

**Also asked as:** what do we build first; stack rank the ideas, bets or tickets; score and order the backlog; which improvements give the most for the effort; defensible weighted ordering of candidates; pick the top projects from a long list

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/prioritize (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/prioritize-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "prioritize". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

One list, three scoring methods, one rank. Enter each number once and every method uses it. Change a weight and watch the order move.

## How to use it

1. Edit a row, or use **Add initiative**. Sample data is already in.
2. Set the weights under **How much each method counts**.
3. Read the rank and the impact vs. effort map. Use Export to share it.
4. Missing a number? The item isn't scored on the methods that need it, sits below the fully scored items and lists what's missing, so a guess never lifts it.
5. Mark reach, impact and effort as a **Guess** or a **Fact**. It's a fact when you can point to where it came from.
6. Check **How firm this ranking is**. If too few items are fully scored, the top picks are too close to call, or a number behind the top two is a guess, the rank shows as Provisional and says what would make it firm.

## How the method works

Each method is scaled so the top initiative on that method scores 100. The final score blends them by the shares above, which add up to 100%.

The weighted matrix turns each 1 to 5 rating into 0 to 100 and averages them by weight. Delivery risk counts backwards, so riskier work scores lower.

MoSCoW is set from rank unless you pick one: top quarter Must, next quarter Should, then Could, and the last fifth Won't.

The WSJF check comes from SAFe's Weighted Shortest Job First. Cost of delay adds customer value, urgency, and the risk an initiative removes or the work it unlocks, each rated 1 to 5. Divide it by effort, and the highest number goes first. SAFe rates each part against the smallest item on a Fibonacci-like scale; here your 1 to 5 ratings and person-weeks stand in. It doesn't move the blended rank. It flags work that's cheap to do and costly to wait on.

RICE comes from Intercom, ICE from Sean Ellis and MoSCoW from Dai Clegg. Blending them is my own version.

## Worked example

*Sample: a moving company’s lead and dispatch tools (made-up numbers).* This example is made up, to show the method. Replace it with your own.

Auto-import web form leads into the CRM ranks first with a blended score of 97 out of 100.

- Initiatives: 6
- Top pick: Auto-import web form leads into the CRM
- Ranking: Firm
- Top score: 97
- Blend: 40 / 20 / 40

### How firm this ranking is

**Firm: all 6 items are fully scored, the top pick is 25.8 points clear of the next, and the numbers behind those two are facts. 8 numbers further down aren't backed by a fact yet.**

### Ranking

Each bar shows how much of the score came from each method.

### Why this order

| # | Initiative | Evidence | Why |
| --- | --- | --- | --- |
| #1 | Auto-import web form leads into the CRM | Complete | 41% of its score comes from RICE: reach 900, high impact, 80% confidence, 3 person-weeks. |
| #2 | Text customers a crew arrival window | Complete | 41% of its score comes from RICE: reach 700, medium impact, 100% confidence, 2 person-weeks. |
| #3 | Post-move review request | Complete | 53% of its score comes from RICE: reach 650, low impact, 100% confidence, 1 person-week. |
| #4 | Dispatcher drag-and-drop crew board | Complete | 74% of its score comes from the weighted matrix: customer value 4 of 5, strategic fit 4 of 5. |
| #5 | Instant quote from inventory photos | Complete | 74% of its score comes from the weighted matrix: customer value 5 of 5, strategic fit 4 of 5. Within 5 points of #4, so it's a close call. |
| #6 | B2B portal for property managers | Complete | 86% of its score comes from the weighted matrix: customer value 4 of 5, strategic fit 3 of 5. |

### Impact against effort

(A chart in the sample report.)

### What the matrix cares about

(A chart in the sample report.)

### MoSCoW

- Must: 2
- Should: 1
- Could: 2
- Won't: 1

### Cross-check: WSJF

Weighted Shortest Job First, from SAFe: cost of delay (customer value + urgency + risk reduction or opportunity, each 1 to 5) divided by effort in person-weeks. It doesn't change the blended rank.

| WSJF order | Initiative | Cost of delay | Effort | WSJF | Blend rank |
| --- | --- | --- | --- | --- | --- |
| #1 | Post-move review request | 5 | 1.0 wk | **5.00** | #3 |
| #2 | Text customers a crew arrival window | 9 | 2.0 wk | **4.50** | #2 |
| #3 | Auto-import web form leads into the CRM | 12 | 3.0 wk | **4.00** | #1 |
| #4 | Dispatcher drag-and-drop crew board | 10 | 6.0 wk | **1.67** | #4 |
| #5 | Instant quote from inventory photos | 11 | 10.0 wk | **1.10** | #5 |
| #6 | B2B portal for property managers | 10 | 12.0 wk | **0.83** | #6 |

- Auto-import web form leads into the CRM is #3 by WSJF but #1 in the blend: it's big for what delay costs.
- Post-move review request is #1 by WSJF but #3 in the blend: waiting on it costs a lot for its size.

### The numbers

| # | Initiative | Reach | Impact | Conf. | Effort | RICE | ICE | Matrix | WSJF | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Auto-import web form leads into the CRM | 900 (fact) | 2 (fact) | 80% | 3.0 wk (fact) | 480 | 267 | 91 | 4.00 | **97** |
| 2 | Text customers a crew arrival window | 700 (fact) | 1 (fact) | 100% | 2.0 wk (fact) | 350 | 200 | 66 | 4.50 | **71** |
| 3 | Post-move review request | 650 (fact) | 0.5 (guess) | 100% | 1.0 wk (fact) | 325 | 133 | 36 | 5.00 | **52** |
| 4 | Dispatcher drag-and-drop crew board | 60 (fact) | 2 (guess) | 80% | 6.0 wk (fact) | 16 | 107 | 66 | 1.67 | **36** |
| 5 | Instant quote from inventory photos | 400 (guess) | 3 (guess) | 50% | 10.0 wk (guess) | 60 | 50 | 63 | 1.10 | **34** |
| 6 | B2B portal for property managers | 120 (guess) | 2 (guess) | 50% | 12.0 wk (guess) | 10 | 33 | 50 | 0.83 | **23** |

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/prioritize · CC BY 4.0, credit required
