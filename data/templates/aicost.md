---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# AI unit economics template

**What it's for:** Work out what each run of an AI feature costs in tokens and human review, the monthly bill at your volume and how much of the value is left.

**Also asked as:** what will the AI feature cost to run; token costs at our volume; LLM cost per user; inference cost and margin; does the AI feature pay for itself; cost of human review on AI output

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/aicost (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/aicost-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "aicost". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Know what an AI feature costs to run before it ships, and whether the value it brings covers it.

## How to use it

1. Add each AI feature, with your provider's current prices to hand.
2. Answer the questions one at a time: users, runs, tokens in and out, prices, cache, human reviews and the value it brings each month.
3. Read the cost per run, the monthly bill, what's left of the value and the break-even volume, then send the monthly cost to Feature ROI.

## How the method works

Each run costs its input tokens, less any prompt-cache discount, plus its output tokens, plus a share of a human review when runs are escalated. Runs a month are users times runs per user.

Net a month is the value it brings minus the AI cost. The value left after AI cost is that net as a share of the value. The break-even volume is the most runs a month before the AI cost passes the value, if the value stays the same.

Enter your provider's current prices. The tool assumes none.

Input cost per run = input tokens ÷ 1,000,000 × input price × (1 − cache hits × cache discount)

Output cost per run = output tokens ÷ 1,000,000 × output price

Review cost per run = share sent to a person × cost per review

AI cost a month = users × runs per user × (input + output + review per run)

Net = monthly value − AI cost; value left = net ÷ value × 100

Break-even runs = monthly value ÷ cost per run

## Worked example

*Sample: running cost of two AI features at a moving company (made-up prices and volumes).* This example is made up, to show the method. Replace it with your own.

2 AI features cost $2,921 a month to run and leave $4,479 a month after AI cost. 1 costs more than it brings in.

- AI features: 2
- Answered: 2 of 2
- AI cost a month: $2,921
- Net a month: $4,479

### Value left after AI cost for each AI feature

(A chart in the sample report.)

### 1. Draft replies to quote requests

**Pays for itself** 900 runs a month at $0.4138 each.

| Cost per run | $0.4138 |
| --- | --- |
| AI cost a month | $372 |
| Net a month | $5,028 |
| Value left after AI cost | 93% |
| Runs a month before cost passes value | 13,048 |

- Human review is 97% of the cost of each run. Fewer escalations save more than a cheaper model.

The answers

| Question | Answer |
| --- | --- |
| How many people use it in a month? | 12 |
| How many times does each person run it in a month? | 75 |
| How many tokens go in on an average run? | 3,500 |
| How many tokens come back on an average run? | 600 |
| What does your model charge per million input tokens? | $3 |
| What does it charge per million output tokens? | $15 |
| What share of input is served from a prompt cache? | 60% |
| How much cheaper is cached input? | 90% |
| What share of runs does a person review? | 10% |
| What does one human review cost? | $4 |
| What is it worth in a month? | $5,400 |

### 2. Quote from inventory photos

**Costs more than it brings in** 800 runs a month at $3.1856 each.

| Cost per run | $3.1856 |
| --- | --- |
| AI cost a month | $2,549 |
| Net a month | -$549 |
| Value left after AI cost | -27% |
| Runs a month before cost passes value | 627 |

- Human review is 99% of the cost of each run. Fewer escalations save more than a cheaper model.

The answers

| Question | Answer |
| --- | --- |
| How many people use it in a month? | 400 |
| How many times does each person run it in a month? | 2 |
| How many tokens go in on an average run? | 9,000 |
| How many tokens come back on an average run? | 900 |
| What does your model charge per million input tokens? | $3 |
| What does it charge per million output tokens? | $15 |
| What share of input is served from a prompt cache? | 20% |
| How much cheaper is cached input? | 90% |
| What share of runs does a person review? | 35% |
| What does one human review cost? | $9 |
| What is it worth in a month? | $2,000 |

### How it’s worked out

- Input cost per run = input tokens ÷ 1,000,000 × input price × (1 − cache hits × cache discount)
- Output cost per run = output tokens ÷ 1,000,000 × output price
- Review cost per run = share sent to a person × cost per review
- AI cost a month = users × runs per user × (input + output + review per run)
- Net = monthly value − AI cost; value left = net ÷ value × 100
- Break-even runs = monthly value ÷ cost per run

(The weights and cutoffs are starting points, not standards.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/aicost · CC BY 4.0, credit required
