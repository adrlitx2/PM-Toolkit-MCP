---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# AI capability and fit template

**What it's for:** Rate a problem on four things and get the simplest approach that fits it: rules in code, classic machine learning, generative AI or an agent.

**Also asked as:** do we even need AI for this; should this be rules, machine learning or an LLM; is an agent overkill; which AI approach fits this problem; are we over-engineering with AI; AI or plain code

**Who it's for:** Product managers, designers and researchers working out what customers need.

**Stage:** Discover, find the customer needs worth solving.

**Use the live tool:** https://adamroorda.com/toolkit/aifit (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/aifit-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "aifit". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Find out whether a problem needs AI at all, and which kind, before anyone builds an agent for something a rule could do.

## How to use it

1. Add each problem you're thinking of using AI for, or pull them from the AI use-case picker.
2. Answer five questions for each, one at a time: how open-ended it is, how much room there is for error, what it reads, what it does and how many marked examples you have.
3. Read the approach that fits, the biggest risk and whether what you planned is more than the problem needs. Change the weights if your team weighs things differently.

## How the method works

Rate the problem on four things from 1 to 5: how open-ended it is, how much room there is for a wrong answer, what it has to read and what it has to do. The AI fit score is their weighted average on a 0 to 100 scale.

The score picks the simplest approach that fits. Below 40, rules in code. Below 65 with at least 1,000 marked examples and nothing more than sorting, classic machine learning. From 65 up, when it has to take steps in other tools, an agent. Everything else, generative AI grounded in your own sources.

When there's no room for error, the problem never goes to an agent: either rules, if the task fits them, or a draft that a person approves. The weights and cutoffs are starting points, not standards. Change them to fit your team.

Score = (open-ended × 0.30 + room for error × 0.25 + what it reads × 0.25 + what it does × 0.20) ÷ total weight × 20

No room for error and open-ended 2 or less: rules

Score under 40: rules

Score under 65, 1,000+ examples, what it does 2 or less: classic machine learning

Score 65+, what it does 4+, some room for error: agent

Otherwise: generative AI

## Worked example

*Sample: which approach fits five moving company problems (made-up).* This example is made up, to show the method. Replace it with your own.

5 problems rated: 1 fit rules, 1 classic machine learning, 2 generative AI and 1 an agent. 2 planned builds are more than the problem needs.

- Problems: 5
- Answered: 5 of 5

### AI fit score for each problem

(A chart in the sample report.)

### 1. Price a move from the inventory list

**Deterministic code or a rules engine** The task is clear enough for rules, which cost less and never guess.

| Approach | Deterministic code or a rules engine |
| --- | --- |
| AI fit score | 31 of 100 |
| Biggest risk | A wrong answer is costly |
| Over-engineered | Yes |

- Over-engineered: you planned generative AI with retrieval, and deterministic code or a rules engine fits the problem.

The answers

| Question | Answer |
| --- | --- |
| How open-ended is the task? | 2 · Mostly rules |
| How much room is there for a wrong answer? | 2 · Very little |
| What does it have to read to do the job? | 1 · Tidy table fields |
| What does it have to do with the answer? | 1 · Read or sort only |
| How many past examples have the right answer marked? | 4,000 |
| What were you planning to build? | Generative AI |

### 2. Draft replies to quote requests

**Generative AI with retrieval** Judgment on text, with answers grounded in your own sources.

| Approach | Generative AI with retrieval |
| --- | --- |
| AI fit score | 71 of 100 |
| Biggest risk | Answers that vary from one run to the next |
| Over-engineered | No |

The answers

| Question | Answer |
| --- | --- |
| How open-ended is the task? | 4 · A lot of judgment |
| How much room is there for a wrong answer? | 4 · Quite a lot |
| What does it have to read to do the job? | 3 · Mixed fields and text |
| What does it have to do with the answer? | 3 · Draft for a person |
| How many past examples have the right answer marked? | 2,500 |
| What were you planning to build? | Generative AI |

### 3. Rebook crews when a job runs long

**An autonomous agent workflow** Open-ended work that takes several steps in other tools.

| Approach | An autonomous agent workflow |
| --- | --- |
| AI fit score | 74 of 100 |
| Biggest risk | Acting wrongly in other systems |
| Over-engineered | No |

The answers

| Question | Answer |
| --- | --- |
| How open-ended is the task? | 4 · A lot of judgment |
| How much room is there for a wrong answer? | 3 · Some |
| What does it have to read to do the job? | 3 · Mixed fields and text |
| What does it have to do with the answer? | 5 · Several steps in other tools |
| How many past examples have the right answer marked? | 300 |
| What were you planning to build? | An AI agent |

### 4. Flag damage claims that look like fraud

**Predictive or classic machine learning** Enough marked examples to train a model that only reads and sorts.

| Approach | Predictive or classic machine learning |
| --- | --- |
| AI fit score | 42 of 100 |
| Biggest risk | A wrong answer is costly |
| Over-engineered | Pick what you planned to check |

The answers

| Question | Answer |
| --- | --- |
| How open-ended is the task? | 3 · Some judgment |
| How much room is there for a wrong answer? | 2 · Very little |
| What does it have to read to do the job? | 2 · Short text fields |
| What does it have to do with the answer? | 1 · Read or sort only |
| How many past examples have the right answer marked? | 1,800 |
| What were you planning to build? | Not decided |

### 5. Approve refunds on cancelled moves

**Generative AI with retrieval** No room for error, so even open-ended work stays a draft that a person approves before anything happens.

| Approach | Generative AI with retrieval |
| --- | --- |
| AI fit score | 69 of 100 |
| Biggest risk | A wrong answer is costly |
| Over-engineered | Yes |

- A person approves every output before it's used, because there's no room for error.
- Over-engineered: you planned an autonomous agent workflow, and generative AI with retrieval fits the problem.

The answers

| Question | Answer |
| --- | --- |
| How open-ended is the task? | 4 · A lot of judgment |
| How much room is there for a wrong answer? | 1 · None at all |
| What does it have to read to do the job? | 4 · Long documents |
| What does it have to do with the answer? | 5 · Several steps in other tools |
| How many past examples have the right answer marked? | 600 |
| What were you planning to build? | An AI agent |

### How it’s worked out

- Score = (open-ended × 0.30 + room for error × 0.25 + what it reads × 0.25 + what it does × 0.20) ÷ total weight × 20
- No room for error and open-ended 2 or less: rules
- Score under 40: rules
- Score under 65, 1,000+ examples, what it does 2 or less: classic machine learning
- Score 65+, what it does 4+, some room for error: agent
- Otherwise: generative AI

(The weights and cutoffs are starting points, not standards.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/aifit · CC BY 4.0, credit required
