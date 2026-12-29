---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Responsible AI audit template

**What it's for:** Rate five safety controls and see whether an AI feature can launch, with a stricter bar for finance, health, legal, children and critical systems.

**Also asked as:** is the AI safe to launch; responsible AI checklist; prompt injection and PII protection; AI compliance gate; bias checks on AI output; AI governance review

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/rai (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/rai-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "rai". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Check the safety basics before an AI feature launches, with a bar that rises with what it touches.

## How to use it

1. Add each AI feature that's close to launch.
2. Say what it touches, then rate five controls one at a time: personal data masking, prompt injection defense, bias testing, data retention and output filtering.
3. Read pass or block and the controls left to finish. To hold a launch until it passes, add the responsible AI gate in the launch checklist.

## How the method works

Rate five controls as not done (0), partly done (1) or done and checked (2). The governance score is the total out of 10, as a percentage.

The bar depends on what the product touches: 70 for general use, 90 for finance, health or legal (with personal data masked and checked), and 100 for children or critical systems. Every AI feature also needs at least some prompt injection defense, whatever its score.

If there's no AI in it, say so in the first question. The other questions don't apply, and it isn't blocked.

The bars are starting points, not legal advice or a standard. Check what applies to your product with someone who knows the rules where you operate.

Governance score = sum of the five controls (0 to 2 each) ÷ 10 × 100

General use: score ≥ 70 and prompt injection defense at least partly done

Finance, health or legal: score ≥ 90, personal data masking done and checked, injection defense at least partly done

Children or critical systems: score = 100

## Worked example

*Sample: launch gate for a moving company’s AI features (made-up).* This example is made up, to show the method. Replace it with your own.

2 of 3 AI features are blocked from launch. Damage claim triage: Finance, health or legal needs personal data masked and checked.

- AI features: 3
- Answered: 3 of 3
- Blocked: 2

### Governance score for each AI feature

(A chart in the sample report.)

### 1. Draft replies to quote requests

**Pass** Meets the bar of 70 for general use.

| Governance score | 80 of 100 |
| --- | --- |
| Bar | 70 |
| Launch | Pass |
| Controls to finish | 2 |

- Partly done: Add prompt injection defenses and try to break them before launch.
- Partly done: Test answers across protected groups and fix any gaps.

The answers

| Question | Answer |
| --- | --- |
| What does the product touch? | General use |
| Is personal data masked before the model sees it? | Done and checked |
| Is it protected against prompt injection? | Partly done |
| Has it been tested for unfair treatment of protected groups? | Partly done |
| Does your contract say the provider doesn't keep or train on your data? | Done and checked |
| Are harmful or off-limits answers filtered before people see them? | Done and checked |

### 2. Damage claim triage

**Block launch** Finance, health or legal needs personal data masked and checked.

| Governance score | 90 of 100 |
| --- | --- |
| Bar | 90 |
| Launch | Blocked |
| Controls to finish | 1 |

- Partly done: Mask personal data before it reaches the model, and test that it holds.

The answers

| Question | Answer |
| --- | --- |
| What does the product touch? | Finance, health or legal |
| Is personal data masked before the model sees it? | Partly done |
| Is it protected against prompt injection? | Done and checked |
| Has it been tested for unfair treatment of protected groups? | Done and checked |
| Does your contract say the provider doesn't keep or train on your data? | Done and checked |
| Are harmful or off-limits answers filtered before people see them? | Done and checked |

### 3. Website chat about moving dates

**Block launch** Every product needs at least some prompt injection defense.

| Governance score | 80 of 100 |
| --- | --- |
| Bar | 70 |
| Launch | Blocked |
| Controls to finish | 1 |

- Add prompt injection defenses and try to break them before launch.

The answers

| Question | Answer |
| --- | --- |
| What does the product touch? | General use |
| Is personal data masked before the model sees it? | Done and checked |
| Is it protected against prompt injection? | Not done |
| Has it been tested for unfair treatment of protected groups? | Done and checked |
| Does your contract say the provider doesn't keep or train on your data? | Done and checked |
| Are harmful or off-limits answers filtered before people see them? | Done and checked |

### How it’s worked out

- Governance score = sum of the five controls (0 to 2 each) ÷ 10 × 100
- General use: score ≥ 70 and prompt injection defense at least partly done
- Finance, health or legal: score ≥ 90, personal data masking done and checked, injection defense at least partly done
- Children or critical systems: score = 100

(The weights and cutoffs are starting points, not standards.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/rai · CC BY 4.0, credit required
