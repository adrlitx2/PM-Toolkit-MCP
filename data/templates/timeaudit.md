---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Time audit template

**What it's for:** See where your week goes across admin, delivery, strategy and customer time, against a mix you set, and the admin hours AI could take back.

**Also asked as:** where does my week go; how much of my time is meetings, admin and reporting; break down my working hours; time on strategy versus overhead; what could I hand off; I never get time with customers

**Who it's for:** Product managers and teams setting goals, checking what's working and reporting to stakeholders.

**Stage:** Measure, set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked.

**Use the live tool:** https://adamroorda.com/toolkit/timeaudit (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/timeaudit-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "timeaudit". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

See where your week actually goes, set the mix you want, and find the admin hours AI could take back.

## How to use it

1. List what fills a normal week, with the hours and the kind of work each is: admin, delivery, strategy or customer time.
2. Add the hidden costs, like unplanned meetings and rework, then set the mix you want. There's no standard split, so pick what fits your role.
3. Mark which activities AI could help with, then send them to the AI use-case picker or hand them to an agent team.

## How the method works

Each kind's share is its hours over all the hours you logged, lost time included. The gap is that share minus your target, in points, and in hours it's the gap times the hours logged.

Hours back count 80% of an activity when AI could do most of it and 40% when AI drafts and you check, the same rates as the AI use-case picker. The after view moves those hours to the kind furthest under its target.

The target is the mix you choose. There's no standard split, so set what fits your role and check it again each quarter.

## Worked example

*Sample: a product manager’s week (made-up).* This example is made up, to show the method. Replace it with your own.

Admin takes 30% of the week against a 15% target, and customer time is 9% against 25%. AI could take back about 12.4 hrs a week, enough to move toward your customer time target.

- Hours logged a week: 44.0
- Admin share: 30%
- Hours AI could take back: 12.4 a week
- Lost to hidden costs: 7.0 a week

### Your week against your target

(A chart in the sample report.)

Shares are of the hours logged, lost time included. The target is the mix you chose, not a rule.

### By kind

| Kind | Hours a week | Share | Target | Gap | After AI help |
| --- | --- | --- | --- | --- | --- |
| Admin | 13.0 | 30% | 15% | +15 pts | 10% |
| Delivery | 17.0 | 39% | 40% | -1 pts | 31% |
| Strategy | 3.0 | 7% | 20% | -13 pts | 7% |
| Customer time | 4.0 | 9% | 25% | -16 pts | 35% |

The after column moves the 12.4 hours AI could take back into customer time, the kind furthest under its target.

### Activities

| Activity | Kind | Hours a week | AI help | Hours back |
| --- | --- | --- | --- | --- |
| Status updates and reports | Admin | 4.0 | AI could do most of it | 3.2 |
| Email and chat triage | Admin | 5.0 | AI drafts, I check | 2.0 |
| Chasing approvals | Admin | 2.0 | AI could do most of it | 1.6 |
| Meeting notes and follow-ups | Admin | 2.0 | AI could do most of it | 1.6 |
| Sprint ceremonies | Delivery | 5.0 | Stays with me | 0.0 |
| Specs and backlog | Delivery | 8.0 | AI drafts, I check | 3.2 |
| Unblocking the team | Delivery | 4.0 | Stays with me | 0.0 |
| Roadmap and goals | Strategy | 3.0 | Stays with me | 0.0 |
| Customer calls | Customer time | 2.0 | Stays with me | 0.0 |
| Usage and feedback review | Customer time | 2.0 | AI drafts, I check | 0.8 |

### Hidden costs

| Cost | Hours a week |
| --- | --- |
| Unplanned meetings | 3.0 |
| Context switching | 2.0 |
| Rework from unclear asks | 2.0 |

### Checks

- **Pass** Your target mix adds up to 100%. The four targets add up to the whole week.
- **Fix** Admin is within your target. Admin is 30% of the week against your 15%, about 6.4 hours over.
- **Fix** Customer time meets your target. Customer time is 9% against your 25%, about 7 hours short.
- **Fix** Strategy meets your target. Strategy is 7% against your 20%, about 5.8 hours short.
- **Pass** Hidden costs are counted. 7 hours a week go to unplanned meetings, switching and rework.
- **Pass** Every activity has its hours. Each activity says how many hours it takes.
- **Pass** The week adds up. 44 of your 45 hours are accounted for.
- **Pass** Admin work has an AI plan. 4 of 4 admin activities could get AI help.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/timeaudit · CC BY 4.0, credit required
