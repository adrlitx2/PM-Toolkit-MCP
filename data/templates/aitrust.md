---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# AI UX trust audit template

**What it's for:** Check an AI screen for six patterns that help people trust it the right amount, and get the missing ones in the order to add them.

**Also asked as:** will people trust the AI; AI UX patterns; does the AI screen show sources and confidence; make the AI feature less of a black box; trust in AI answers; AI design review

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/aitrust (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/aitrust-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "aitrust". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Make sure people can tell when to trust an AI screen and when to check it.

## How to use it

1. Add each screen where people see AI output.
2. Answer six yes or no questions, one at a time, about what the screen shows and lets people do.
3. Read the trust score, the tier and the missing patterns in the order to add them, then send the gaps to the backlog.

## How the method works

Mark which of six trust patterns each AI screen has. The trust score is the share in place, out of 100: 83 and up is calibrated (five or six patterns), 50 to 82 is partial, and under 50 is a black box risk.

Missing patterns are listed in the order to add them, starting with saying it's AI and giving people a way out. That order and the cutoffs are starting points, not a standard.

Trust score = patterns in place ÷ 6 × 100, rounded

Calibrated ≥ 83, partial 50 to 82, black box risk < 50

## Worked example

*Sample: trust patterns on a moving company’s AI screens (made-up).* This example is made up, to show the method. Replace it with your own.

3 AI screens checked: 1 calibrated, 1 partial and 1 at risk of reading as a black box.

- AI screens: 3
- Answered: 3 of 3

### Trust score for each AI screen

(A chart in the sample report.)

### 1. Quote reply drafts for the sales team

**Calibrated** 5 of 6 patterns. Add next: Shows how sure it is.

| Trust score | 83 of 100 |
| --- | --- |
| Tier | Calibrated |
| Patterns in place | 5 of 6 |

- Flag answers the model is unsure about.

The answers

| Question | Answer |
| --- | --- |
| Does the screen say the answer was made by AI? | Yes |
| When the AI can't help, does the screen offer another way? | Yes |
| Can people edit or undo what the AI did in one step? | Yes |
| Does it show where the answer came from? | Yes |
| Does it say when it isn't sure? | No |
| Can people say whether the answer helped? | Yes |

### 2. Instant quote from photos, for customers

**Partial** 3 of 6 patterns. Add next: A way out.

| Trust score | 50 of 100 |
| --- | --- |
| Tier | Partial |
| Patterns in place | 3 of 6 |

- Add a fallback: say when it can't help and offer another way.
- Show the sources behind each answer.
- Add a quick way to say whether the answer helped, and read it weekly.

The answers

| Question | Answer |
| --- | --- |
| Does the screen say the answer was made by AI? | Yes |
| When the AI can't help, does the screen offer another way? | No |
| Can people edit or undo what the AI did in one step? | Yes |
| Does it show where the answer came from? | No |
| Does it say when it isn't sure? | Yes |
| Can people say whether the answer helped? | No |

### 3. Website chat

**Black box risk** 2 of 6 patterns. Add next: Says it's AI.

| Trust score | 33 of 100 |
| --- | --- |
| Tier | Black box risk |
| Patterns in place | 2 of 6 |

- Label AI-made answers where people read them.
- Let people edit or undo the AI's work in one step.
- Show the sources behind each answer.
- Flag answers the model is unsure about.

The answers

| Question | Answer |
| --- | --- |
| Does the screen say the answer was made by AI? | No |
| When the AI can't help, does the screen offer another way? | Yes |
| Can people edit or undo what the AI did in one step? | No |
| Does it show where the answer came from? | No |
| Does it say when it isn't sure? | No |
| Can people say whether the answer helped? | Yes |

### How it’s worked out

- Trust score = patterns in place ÷ 6 × 100, rounded
- Calibrated ≥ 83, partial 50 to 82, black box risk < 50

(The weights and cutoffs are starting points, not standards.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/aitrust · CC BY 4.0, credit required
