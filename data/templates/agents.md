---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Agent controls planner template

**What it's for:** Set who directs, approves and limits each AI agent crew, add guardrails, review gates and review thresholds with a named owner, work out when each crew acts alone or asks a person from its estimate or its track record, make sure personal data is screened before a crew sends anything outside, and check the team is ready to run them.

**Also asked as:** guardrails for AI agents; who approves what an agent does; human sign-off on agent actions; AI governance and review thresholds; when should the AI escalate to a human; human in the loop design

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/agents (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/agents-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "agents". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Decide who directs, approves and limits each AI agent crew on your team, so agents move fast and a person still owns every call.

## How to use it

1. List the roles on your team, with a chief of staff if one person coordinates the crews and sorts what needs a lead's call, then add a crew for each job your agents do. Say how far each crew goes without a person and what data it touches. Use cases you picked in the AI use-case picker show up at the bottom, ready to add as crews.
2. For each crew, pick who directs it, who approves its work, who sets its limits and who hears from it when it's stuck. Tick the powers it has, and write its review gate. If an automated judge scores its work, turn on its review threshold: the score that lets work skip a person, who owns that threshold and when to look at it again, the customer, money, safety or trust work that always goes to a person, and the spot checks and planted errors that show whether the judge and the reviewers are doing their jobs.
3. Fix what the checks flag, starting with the high risk crews, and watch the load on each role so no one becomes the bottleneck.

## How the method works

An escalation design is optional for each crew. Its risk is what a mistake costs times 0.6 plus how hard it is to undo times 0.4, from 1 to 5. At 4 or more a person approves every action first. Under 2.5 the crew acts alone and a person checks a sample afterward (10%, or the crew's spot-check share). In between, it acts alone only when it's at least 65% plus 6.5 points per point of risk sure, and the share that goes through alone is how far its accuracy clears that bar less 15 points, over a 20-point range. These numbers are starting points to adjust, not a standard. Once a person has checked 30 of a crew's actions, the design uses its track record instead of the estimate, at the low end of the likely range (a 95% Wilson bound), so a short lucky run can't buy autonomy. A serious mistake in the last 90 days keeps it asking a person below the confidence bar.

Each crew gets a risk level from three things: how far it goes without a person (drafts only, acts after each approval, or acts on its own), the data it touches, and the powers it has. Publishing, changing live systems and spending each count double, and starting other agents counts once.

Low risk crews need a director and an approver. Medium risk crews also need someone other than the director to approve their work, and a written review gate. High risk crews also need their limits and escalations owned by someone other than their director.

On top of that, every crew logs its assumptions and hands back when unsure, crews touching customer or restricted data have limits set by the data's owner, and no crew that acts on its own can start other agents. No one should direct or approve more than three crews, or work waits on them. A crew that holds customer or restricted data and can publish or send outside the team must also remove or mask personal details, like names, emails, phone numbers and account numbers, before anything leaves.

The verdict is ready to run when every crew and every check passes, close when two or fewer checks fail, and not ready otherwise.

Use cases from the AI use-case picker that are worth doing now or soon, and set to automate or assist, show up as crews to add. Automate becomes a crew that acts on its own inside its limits; assist becomes one that drafts for a person to act on. Each comes in with the data it touches and no one named yet, so the checks tell you what it still needs.

## Worked example

*Sample: agent crews for a small product team (made-up).* This example is made up, to show the method. Replace it with your own.

Not ready. 4 of 6 crews are ready to run, and 11 of 16 team checks pass.

- Verdict: Not ready
- Crews ready: 4 of 6
- Checks passing: 11 of 16
- High risk crews: 0

### Who does what

| Crew | Chief of staff | Product lead | Engineering lead | Design lead | Data owner | Security lead |
| --- | --- | --- | --- | --- | --- | --- |
| Test crew (Medium risk) | **E** |  | **D** **A** |  |  | **L** |
| Release notes crew (Medium risk) | **A** | **D** **L** **E** |  |  |  |  |
| Coordinator crew (Medium risk) | **D** | **A** **E** | **L** |  |  |  |
| Prototype crew (Medium risk) | **E** | **A** | **L** | **D** |  |  |
| Research crew (Low risk) |  | **D** **E** |  | **A** | **L** |  |
| Spec crew (Low risk) |  | **D** **L** **E** | **A** |  |  |  |

**D** directs · **A** approves · **L** sets limits · **E** gets escalations. Letters take the color of the crew's risk.

### Guardrails and gates

| Crew | How it works | Data | Powers | Review gate | Status |
| --- | --- | --- | --- | --- | --- |
| Test crew (Runs test cases on each build and files bugs) | Acts on its own inside its limits | Internal only | Drafting only | Not written yet | Fix 2 (Have someone other than its director approve its work; Write its review gate) |
| Release notes crew (Writes release notes and help-center updates) | Acts after a person approves each step | Public | Publish or send outside the team | Not written yet | Fix 4 (Write its review gate; Have it log its assumptions and sources; Its judge was wrong on 10% of spot checks, over 5%. Raise the threshold or fix the judge; Plant a few known errors to see whether reviewers catch them) |
| Coordinator crew (Routes work between the other crews, keeps the decision record and shared rules current, and flags what needs a person's call) | Acts after a person approves each step | Internal only | Start other agents | The product lead signs off on any new shared rule, and the chief of staff takes every open call to the lead who owns it | Ready |
| Prototype crew (Builds clickable prototypes from approved specs) | Acts after a person approves each step | Internal only | Start other agents | The product lead reviews each prototype against the spec | Ready |
| Research crew (Sorts interview notes and support tickets into themes) | Drafts only, a person acts | Customer personal data | Drafting only | The design lead checks each theme against its source quotes | Ready |
| Spec crew (Drafts specs and acceptance criteria from the ranked backlog) | Drafts only, a person acts | Internal only | Drafting only | The engineering lead signs off before a spec goes into a sprint | Ready |

### Review thresholds

| Crew | Judge checks | Threshold | Owner | Always a person | Judge wrong | Reviewers caught | Look again by |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Test crew | Whether a failed test is a real bug and not a flaky test | 85+ | Engineering lead | Customers, Money, Safety, Trust | 3.3% (of 60) | 90% (of 10) | 2027-02-06 |
| Release notes crew | Release notes match the tickets that shipped and promise nothing new | 80+ | Product lead | Customers, Money, Safety, Trust | 10% (of 20) | Not measured | 2027-01-22 |

Work at or above the threshold goes on without a person. Limits: the judge wrong on 5% or less of spot checks, reviewers catching 80% or more of planted errors.

### Escalation design

| Crew | Mode | Risk | Right | Confidence to act alone | Goes through alone | To a person each day |
| --- | --- | --- | --- | --- | --- | --- |
| Test crew | Acts alone, and a person checks a sample afterward | 2.0 | 91% (record, 115 of 120) | - | 100% | 30 |
| Release notes crew (Only 18 checked actions so far. The design rests on the 90% estimate until there are 30) | Acts alone above the confidence bar, asks a person below it | 3.4 | 90% (estimate) | 87% | 90% | 1 |

Risk is the cost of a mistake (60%) plus how hard it is to undo (40%), from 1 to 5. 4 or more means a person approves every action, under 2.5 means it acts alone with a 10% sample checked afterward, and between them it acts alone only above its confidence bar. Once a person has checked 30 of its actions, the design uses the low end of what its track record shows instead of the estimate, and a serious mistake in the last 90 days keeps it from acting alone. These cut-offs are starting points, not a standard.

### Roles and their load

| Role | Directs | Approves | Sets limits | Gets escalations | Total |
| --- | --- | --- | --- | --- | --- |
| Chief of staff (Runs the coordinator crew, keeps the decision record and shared rules, sorts what needs a person's call and takes it to the right lead) | 1 | 1 | 0 | 2 | 4 |
| Product lead (Owns what gets built and in what order) | 3 | 2 | 2 | 4 | 11 |
| Engineering lead (Owns how it's built and what agents can touch in the codebase) | 1 | 2 | 2 | 0 | 5 |
| Design lead (Owns how it looks and works for people) | 1 | 1 | 0 | 0 | 2 |
| Data owner (Decides who and what can use customer data) | 0 | 0 | 1 | 0 | 1 |
| Security lead (Sets limits on systems, keys and test environments) | 0 | 0 | 1 | 0 | 1 |

### Checks

- **Pass** Every crew has a director. Each crew has one person who gives it work and can stop it.
- **Pass** Every crew's work has an approver. Nothing a crew makes gets used without a person signing off.
- **Fix** Approval is separate from direction where it matters. “Test crew” is approved by the same person who directs it.
- **Fix** Anything that reaches outside has a review gate. Write the review gate for “Release notes crew”, since it can publish, spend or change live systems.
- **Pass** Sensitive data has its owner setting limits. Crews that touch customer or restricted data have limits set by someone other than their director.
- **Pass** No crew starts other agents on its own. Any crew that starts other agents waits for a person first.
- **Fix** Every crew logs its assumptions. Turn on assumption logging for “Release notes crew”.
- **Pass** Personal data is screened before it leaves. No crew can send customer or restricted data outside the team.
- **Pass** Every crew has an escalation path. Each crew knows who to go to when it's stuck or out of bounds.
- **Pass** No one is a bottleneck. No one directs or approves more than 3 crews.
- **Pass** Every review threshold has an owner. A named person answers for each threshold, so no one can say the machine approved it.
- **Pass** Thresholds get looked at again. Each threshold has a date to look at it again, so it doesn't drift once it's set.
- **Pass** High-stakes work always reaches a person. Work that touches customers, money, safety or trust goes to a person whatever the judge scores.
- **Fix** Spot checks measure the judge. Spot-check “Release notes crew”, or fix a judge that's wrong more than 5% of the time.
- **Fix** Reviewers catch planted errors. Plant known errors for “Release notes crew”, so you know reviewers aren't just signing off.
- **Pass** Acting alone rests on a track record. Every crew that acts alone has at least 30 checked actions behind it.

### From the AI use-case picker

| Use case | How | Hours a month | Crew |
| --- | --- | --- | --- |
| Draft replies to quote requests (· Sales) | Assist, a person checks | 36 | Needs a crew |
| Summarize customer calls into the CRM (· Customer care) | Assist, a person checks | 32 | Needs a crew |
| Route damage claims to the right adjuster (· Claims) | Assist, a person checks | 5 | Needs a crew |
| Build crew schedules from bookings (· Dispatch) | Assist, a person checks | 30 | Needs a crew |

Use cases the picker rates worth doing now or soon and sets to automate or assist. Each one needs a crew with people who direct and approve it.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/agents · CC BY 4.0, credit required
