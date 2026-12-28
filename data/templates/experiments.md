---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Experiment planner template

**What it's for:** Write the hypothesis, size the test, see how long it runs and read the result without fooling yourself.

**Also asked as:** A/B test plan; how long should the test run; test a hypothesis; read a test result honestly

**Who it's for:** Product managers and teams setting goals, checking what's working and reporting to stakeholders.

**Stage:** Measure, set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked.

**Use the live tool:** https://adamroorda.com/toolkit/experiments (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/experiments-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "experiments". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Know how long a test has to run before you start it, and know whether a result is real before you ship it.

## How to use it

1. Write what you'll change, for whom, and what should happen, and pick one success metric.
2. Enter today's rate, the smallest lift worth finding and your daily visitors to see how long it runs.
3. Add results as they come in and wait for the full sample before calling it.

## How the method works

Sample size uses the standard two-proportion formula: your baseline rate, the baseline raised by the smallest lift you care about, two-sided at the confidence you pick, with the power you pick. Runs for is twice that sample divided by daily visitors, rounded up to whole weeks.

Results use a two-proportion z-test. The range is the lift's confidence interval at the same confidence. A test that hasn't reached its sample shows its progress, not a winner, because early peeks are how teams ship noise.

## Worked example

*Sample: tests for a local moving company (made-up numbers).* This example is made up, to show the method. Replace it with your own.

3 experiments, 1 clear winner and 1 running. “Show a price range on the first screen” lifted quote form completion by +20.8%.

- Experiments: 3
- Winners: 1
- Running: 1
- Checks: 5 of 6

### Results

(The dot is the lift. The bar is the range it probably falls in. A range that crosses zero is not a result yet.)

### The plan

| Experiment | Metric | Per arm | Runs for | Result |
| --- | --- | --- | --- | --- |
| Show a price range on the first screen | Quote form completion | 5,691 | 19 days | The change wins |
| One invoice for office moves | Office quote to booking rate | 1,683 | 23 days | 36% of the sample |
| Text the crew's arrival time | Five-star review rate | 3,783 | 127 days | Not started |

### Hypotheses

- **Show a price range on the first screen.** We believe showing a price range on the first screen of the quote form for visitors who start a quote will make them finish the form more often.
- **One invoice for office moves.** We believe offering a single invoice for the whole office move for office managers getting a quote will make them book more often.
- **Text the crew's arrival time.** We believe texting customers when the crew is 20 minutes away for booked customers will make them leave five-star reviews more often.

### Checks

- **Pass** Every hypothesis names a change, who and a result. Each one says what changes, for whom, and what should happen.
- **Pass** Every test tracks one metric. Each test has its success metric named up front.
- **Pass** Every test has its numbers to plan with. Each test has a baseline, a lift worth finding and its traffic.
- **Fix** Every test can finish in eight weeks. “Text the crew's arrival time” would take 19 weeks. Test a bigger change or a busier step.
- **Pass** No result called before its sample. Every finished test reached its planned sample.
- **Pass** Running tests have a start date. Every live test says when it started.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/experiments · CC BY 4.0, credit required
