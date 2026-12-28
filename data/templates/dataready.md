---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Data readiness template

**What it's for:** Find out whether the data behind an AI idea is there, current and allowed, how often odd cases come up and how many examples that takes.

**Also asked as:** is our data ready for AI; do we have enough training data; cold start risk; how many examples do we need; data quality before building a model; edge cases in our data

**Who it's for:** Product managers, designers and researchers working out what customers need.

**Stage:** Discover, find the customer needs worth solving.

**Use the live tool:** https://adamroorda.com/toolkit/dataready (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/dataready-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "dataready". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See whether the data behind an AI idea is good enough to build on, and what to fix first.

## How to use it

1. Add each data source an AI idea depends on, or pull the ideas from the AI use-case picker.
2. Answer four questions for each, one at a time: coverage, freshness, sensitivity and how often odd cases come up.
3. Read the readiness score, the cold-start risk, how many examples you need and what to fix first, then send readiness back to the picker.

## How the method works

Rate the data on coverage, freshness, sensitivity and how often odd cases come up, each from 1 to 5. Readiness is their weighted average on a 0 to 100 scale, with sensitivity and odd cases counted the other way round, since more of either makes the data harder to use.

Cold-start risk follows coverage: high at 2 or less, medium at 3, low at 4 or 5. The example count is how many rows you'd need to see about 30 odd cases, at the middle of the rate each rating stands for.

The weights and cutoffs are starting points, not standards. Change them to fit your team.

Readiness = (coverage × 0.40 + freshness × 0.25 + (6 − sensitivity) × 0.20 + (6 − odd cases) × 0.15) ÷ total weight × 20

Cold-start risk: high if coverage ≤ 2, medium if 3, low if 4 or 5

Examples to start with = 30 ÷ share of odd cases (0.5%, 3%, 8%, 15% or 25%)

Ready from 70 with coverage 3+, ready with gaps from 50

## Worked example

*Sample: data behind a moving company’s AI ideas (made-up).* This example is made up, to show the method. Replace it with your own.

4 data sources checked: 2 ready, 1 ready with gaps and 1 not ready.

- Data sources: 4
- Answered: 4 of 4

### Readiness for each data source

(A chart in the sample report.)

### 1. Past quotes and final invoices

**Ready** Low cold-start risk. You'd need about 1,000 examples to see 30 odd cases.

| Readiness | 76 of 100 |
| --- | --- |
| Cold-start risk | Low |
| Examples to start with | About 1,000 |
| To fix first | Nothing |

The answers

| Question | Answer |
| --- | --- |
| How much of the real work does your data cover? | 4 · Most cases |
| How current is it? | 4 · Updated daily |
| How sensitive is it? | 3 · Customer details |
| How often do odd cases come up? | 2 · About 1 in 30 |

### 2. Customer emails asking for quotes

**Ready with gaps** Medium cold-start risk. You'd need about 375 examples to see 30 odd cases.

| Readiness | 56 of 100 |
| --- | --- |
| Cold-start risk | Medium |
| Examples to start with | About 375 |
| To fix first | 1 |

- Get sign-off on using this data, and mask personal details before the model sees them.

The answers

| Question | Answer |
| --- | --- |
| How much of the real work does your data cover? | 3 · The common cases |
| How current is it? | 3 · Updated monthly |
| How sensitive is it? | 4 · Personal and private |
| How often do odd cases come up? | 3 · About 1 in 12 |

### 3. Inventory photos from past moves

**Not ready** High cold-start risk. You'd need about 200 examples to see 30 odd cases.

| Readiness | 40 of 100 |
| --- | --- |
| Cold-start risk | High |
| Examples to start with | About 200 |
| To fix first | 4 |

- Collect and mark more past examples, odd cases included, before you build.
- Set up a regular sync, so answers don't come from old data.
- Get sign-off on using this data, and mask personal details before the model sees them.
- Write down how each common odd case should be handled, so they can be tested.

The answers

| Question | Answer |
| --- | --- |
| How much of the real work does your data cover? | 2 · A few examples |
| How current is it? | 2 · Updated now and then |
| How sensitive is it? | 4 · Personal and private |
| How often do odd cases come up? | 4 · About 1 in 7 |

### 4. Crew schedules and job times

**Ready** Low cold-start risk. You'd need about 375 examples to see 30 odd cases.

| Readiness | 82 of 100 |
| --- | --- |
| Cold-start risk | Low |
| Examples to start with | About 375 |
| To fix first | Nothing |

The answers

| Question | Answer |
| --- | --- |
| How much of the real work does your data cover? | 4 · Most cases |
| How current is it? | 5 · Synced in real time |
| How sensitive is it? | 2 · Internal |
| How often do odd cases come up? | 3 · About 1 in 12 |

### How it’s worked out

- Readiness = (coverage × 0.40 + freshness × 0.25 + (6 − sensitivity) × 0.20 + (6 − odd cases) × 0.15) ÷ total weight × 20
- Cold-start risk: high if coverage ≤ 2, medium if 3, low if 4 or 5
- Examples to start with = 30 ÷ share of odd cases (0.5%, 3%, 8%, 15% or 25%)
- Ready from 70 with coverage 3+, ready with gaps from 50

(The weights and cutoffs are starting points, not standards.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/dataready · CC BY 4.0, credit required
