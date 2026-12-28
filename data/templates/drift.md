---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Model drift tracker template

**What it's for:** Compare an AI feature's quality, fallbacks, overrides and speed with launch, and see whether to roll back, look into it or leave it.

**Also asked as:** has the model gotten worse; AI quality dropping since launch; more hallucinations lately; when to roll back a prompt or model; monitor the AI feature after launch; model drift

**Who it's for:** Product managers and teams setting goals, checking what's working and reporting to stakeholders.

**Stage:** Measure, set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked.

**Use the live tool:** https://adamroorda.com/toolkit/drift (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/drift-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "drift". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Catch an AI feature getting worse after launch, and know whether to roll back or retune.

## How to use it

1. Add each live AI feature.
2. Answer the questions one at a time: eval pass rate, fallbacks and overrides at launch and now, and how fast the slowest answers are against your target. The eval scorecard can fill in pass rates.
3. Read the drift index, the status and the main cause, then send warnings to the top of the backlog.

## How the method works

Compare each AI feature now with its baseline: eval pass rate, fallbacks, overrides and down votes, and speed. Only changes count, so a feature that has always had some down votes doesn't read as drift.

The drift index adds 3 points for each point the eval pass rate dropped, 2 for each point fallbacks rose, 1.5 for each point overrides rose, and 25 for running at twice the speed target (more beyond that), capped at 100. 50 and up, or an eval drop of 5 points or more, is critical. 25 and up is a warning.

The weights and cutoffs are starting points, not standards. Change them to fit your team.

Eval drop = max(0, pass rate at launch − now) × 100

Fallback rise = max(0, fallbacks now − at launch) × 100

Override rise = max(0, overrides now − at launch) × 100

Latency points = max(0, (slowest 5% − target) ÷ target × 25)

Drift index = min(100, eval drop × 3 + fallback rise × 2 + override rise × 1.5 + latency points)

Critical: index ≥ 50 or eval drop ≥ 5. Warning: index ≥ 25

## Worked example

*Sample: drift check on a moving company’s AI features (made-up).* This example is made up, to show the method. Replace it with your own.

1 AI feature needs a rollback: Website chat. 1 more to look into.

- AI features: 3
- Answered: 3 of 3

### Drift index for each AI feature

(A chart in the sample report.)

### 1. Draft replies to quote requests

**Healthy** No meaningful change from launch.

| Drift index | 5 of 100 |
| --- | --- |
| Status | Healthy |
| Main cause | Eval quality dropped |
| Eval drop | 1 points |
| Fallback rise | 1 points |
| Override rise | 0 points |

The answers

| Question | Answer |
| --- | --- |
| What share of eval tests passed at launch? | 94% |
| What share passes now? | 93% |
| At launch, what share of requests fell back? | 4% |
| What share falls back now? | 5% |
| At launch, what share of answers did people change or vote down? | 34% |
| What share do people change or vote down now? | 34% |
| How long do the slowest 5% of answers take now? | 4,200 |
| What's your target for that? | 5,000 |

### 2. Quote from inventory photos

**Warning** Look into it and retune. Main cause: more fallbacks.

| Drift index | 29.1 of 100 |
| --- | --- |
| Status | Warning |
| Main cause | More fallbacks |
| Eval drop | 2 points |
| Fallback rise | 7 points |
| Override rise | 4 points |

- Look at the new requests it can't handle. Add them to the test set, then widen the instructions or the sources.
- Roll back to the last good prompt or model, then rerun the golden test set to find what broke.
- Read the answers people changed or voted down this week, and add the patterns to the test set.

The answers

| Question | Answer |
| --- | --- |
| What share of eval tests passed at launch? | 88% |
| What share passes now? | 86% |
| At launch, what share of requests fell back? | 10% |
| What share falls back now? | 17% |
| At launch, what share of answers did people change or vote down? | 20% |
| What share do people change or vote down now? | 24% |
| How long do the slowest 5% of answers take now? | 9,000 |
| What's your target for that? | 8,000 |

### 3. Website chat

**Critical** Roll back and audit the test set. Main cause: eval quality dropped.

| Drift index | 30.5 of 100 |
| --- | --- |
| Status | Critical |
| Main cause | Eval quality dropped |
| Eval drop | 8 points |
| Fallback rise | 1 points |
| Override rise | 3 points |

- Roll back to the last good prompt or model, then rerun the golden test set to find what broke.

The answers

| Question | Answer |
| --- | --- |
| What share of eval tests passed at launch? | 91% |
| What share passes now? | 83% |
| At launch, what share of requests fell back? | 8% |
| What share falls back now? | 9% |
| At launch, what share of answers did people change or vote down? | 12% |
| What share do people change or vote down now? | 15% |
| How long do the slowest 5% of answers take now? | 2,500 |
| What's your target for that? | 3,000 |

### How it’s worked out

- Eval drop = max(0, pass rate at launch − now) × 100
- Fallback rise = max(0, fallbacks now − at launch) × 100
- Override rise = max(0, overrides now − at launch) × 100
- Latency points = max(0, (slowest 5% − target) ÷ target × 25)
- Drift index = min(100, eval drop × 3 + fallback rise × 2 + override rise × 1.5 + latency points)
- Critical: index ≥ 50 or eval drop ≥ 5. Warning: index ≥ 25

(The weights and cutoffs are starting points, not standards.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/drift · CC BY 4.0, credit required
