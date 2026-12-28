---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# AI use-case picker template

**What it's for:** Score where AI would help most on value and readiness, pick how much to automate and see the hours saved.

**Also asked as:** where should we use AI; which tasks could AI automate; AI opportunities by value and readiness; hours AI could save the team

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/aiuse (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/aiuse-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "aiuse". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Find the places AI would help most, decide how much to hand the model, and send the best picks to prioritization.

## How to use it

1. List the tasks teams do today that AI could take on, with how often they happen and how long each takes.
2. Rate each one 1 to 5 on value, what models can do, data, the cost of a mistake and whether people will use it. Say what data it touches and who approves it.
3. Start with the top right of the chart, and send those picks to the prioritization studio in one click.

## How the method works

Fit turns each 1 to 5 rating into 0 to 100 and averages them by your weights. Readiness is the plain average of three ratings: models can do it today, the data is ready, and mistakes are cheap.

The suggestion starts with the data: if it isn't ready, fix that first. Where a mistake is costly or the data is restricted, a person checks each answer. It suggests full automation only when mistakes are cheap, the task suits today's models and no customer personal data is involved.

Hours saved are times a month × minutes each, counted at 80% when automated and 40% when a person checks. Sending to the studio sets reach from times a month, impact from value and confidence from readiness.

## Worked example

*Sample: where AI could help a moving company (made-up).* This example is made up, to show the method. Replace it with your own.

3 of 6 use cases are ready to start. The top pick is “Draft replies to quote requests”, and the plan saves about 107 hrs a month.

- Use cases: 6
- Start here: 3
- Hours saved a month: 107
- Top pick: Draft replies to quote requests

### Ranked by fit

| # | Use case | Fit |  | Zone | How | Hours a month |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Draft replies to quote requests (· Sales) | 80 |  | Start here | Assist, a person checks | 36 |
| 2 | Summarize customer calls into the CRM (· Customer care) | 73 |  | Start here | Assist, a person checks | 32 |
| 3 | Write job posts for movers (· People) | 66 |  | Nice to have | Automate | 4 |
| 4 | Instant quote from inventory photos (· Sales) | 56 |  | Plan for it | Fix the data first | 0 |
| 5 | Route damage claims to the right adjuster (· Claims) | 55 |  | Start here | Assist, a person checks | 5 |
| 6 | Build crew schedules from bookings (· Dispatch) | 49 |  | Plan for it | Assist, a person checks | 30 |

### Value against readiness

(A chart in the sample report.)

Readiness is the average of whether models can do it today, whether the data is ready, and how cheap a mistake is. Dot size is hours saved.

### Ratings

| Use case | Business value | Models can do it today | Data is ready | Mistakes are cheap | People will use it | Data it touches |
| --- | --- | --- | --- | --- | --- | --- |
| Draft replies to quote requests | 4 | 5 | 4 | 4 | 4 | Customer personal data |
| Summarize customer calls into the CRM | 3 | 5 | 4 | 4 | 4 | Customer personal data |
| Write job posts for movers | 1 | 5 | 5 | 5 | 4 | Public |
| Instant quote from inventory photos | 5 | 3 | 2 | 2 | 3 | Customer personal data |
| Route damage claims to the right adjuster | 3 | 4 | 3 | 3 | 3 | Restricted (legal, HR, payments) |
| Build crew schedules from bookings | 5 | 2 | 3 | 1 | 2 | Internal only |

### Checks

- **Pass** Every use case is fully rated. Each use case has all five ratings.
- **Pass** At least one place to start now. 3 use cases are high value and ready.
- **Pass** A person checks where mistakes are costly. Nothing sensitive runs without a person checking.
- **Pass** The top picks have their data ready. The top three have data good enough to start.
- **Pass** Hours saved are counted. Each use case needs how often it happens and how long it takes today.
- **Fix** Restricted data has an owner's sign-off. Name who approves AI use of legal, HR or payment data on each restricted use case.
- **Pass** Every use case has a team. Each use case has a team to own it.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/aiuse · CC BY 4.0, credit required
