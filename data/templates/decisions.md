---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Decision log template

**What it's for:** Record each call with its options, a weighted score, who decided, why, and when to check it was right.

**Also asked as:** record why we decided; decision record; keep track of calls we made; revisit a past decision

**Who it's for:** Product managers and leads choosing what to build and making the case for it.

**Stage:** Decide, pick what to build, with people, risk and return in view.

**Use the live tool:** https://adamroorda.com/toolkit/decisions (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/decisions-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "decisions". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Write down what you decided and why, so nobody argues the same call twice and you know when to check it was right.

## How to use it

1. Phrase the decision as a choice and list the real options.
2. Weight what matters and rate each option 1 to 5. The score shows how close the call is.
3. Pick one, say why, and set a revisit date or a metric to judge it by.

## How the method works

Each option's score is the weighted average of its 1 to 5 ratings, scaled to 100. Weights don't need to add up to 100; only their sizes relative to each other matter.

The lead test doubles each criterion's weight in turn and reruns the scores. If the winner changes, the call depends on that weight, so it's worth agreeing on it before deciding. A decision is due for a revisit once its revisit date has passed.

## Worked example

*Sample: decisions at a local moving company (made-up).* This example is made up, to show the method. Replace it with your own.

4 decisions, 2 made and 1 still open. “Build the CRM import or use an off-the-shelf connector” is due for a revisit.

- Decisions: 4
- Decided: 2
- Hard to undo: 2
- Due for a revisit: 1

### The log

| Date | Decision | Owner | Status | Picked |
| --- | --- | --- | --- | --- |
| Dec 22, 2026 | Price the property manager portal per building or per move | Founder | Proposed | Not yet |
| Nov 30, 2026 | Launch photo quotes to everyone or to apartments first | Founder | Decided | Apartments first |
| Oct 19, 2026 | Build the CRM import or use an off-the-shelf connector | Product | Decided · revisit due | Off-the-shelf connector |
| Aug 30, 2026 | Ask for reviews by email | Operations | Reversed | Email |

### Price the property manager portal per building or per move

(Dec 22, 2026 · Founder · Proposed · Hard to undo)

Property managers expect their own pricing. Once a building signs, changing how we charge is hard.

| Option | Weighted score |  |
| --- | --- | --- |
| Per building, monthly |  | 76 |
| Per move |  | 68 |

(Weighed on Easy to sell (40), Margin (40), Simple to bill (20). “Per building, monthly” leads by 8 points, and the lead holds even if any one criterion's weight doubles.)

### Launch photo quotes to everyone or to apartments first

(Nov 30, 2026 · Founder · Decided · Hard to undo)

Photo quotes come out wrong for full houses. A bad first quote costs the move and the review.

| Option | Weighted score |  |
| --- | --- | --- |
| Apartments first **· picked** |  | 74 |
| Everyone at once |  | 70 |
| Wait for better accuracy |  | 52 |

(Weighed on Reach (30), Risk to revenue (40), How fast we learn (30). “Apartments first” leads by 4 points. Doubling the weight on reach would make “Everyone at once” win, so agree that weight first.)

**Why:** A wrong quote on a big house costs more than a slower rollout.

### Build the CRM import or use an off-the-shelf connector

(Oct 19, 2026 · Product · Decided · Easy to undo)

Web leads go missing between the quote form and the CRM. Sales wants them in the CRM the moment a form is sent.

| Option | Weighted score |  |
| --- | --- | --- |
| Off-the-shelf connector **· picked** |  | 82 |
| Build it in-house |  | 60 |
| Ask the CRM vendor |  | 52 |

(Weighed on Time to ship (35), Cost over a year (25), Fits our fields (25), Upkeep (15). “Off-the-shelf connector” leads by 22 points, and the lead holds even if any one criterion's weight doubles.)

**Why:** Fastest to ship, and the two fields it can't map are covered by a review with sales before launch.

### Ask for reviews by email

(Aug 30, 2026 · Operations · Reversed · Easy to undo)

We wanted more reviews without adding work for crews.

| Option | Weighted score |  |
| --- | --- | --- |
| Text message |  | 80 |
| Email **· picked** |  | 70 |

(Weighed on Cost (50), Response rate (50). “Text message” leads by 10 points. Doubling the weight on cost would make “Email” win, so agree that weight first.)

**Why:** Email was free and already set up.

**What happened:** Few people opened it, so we moved review requests to a text after the move.

### Checks

- **Pass** Every option is rated on every criterion. Each score rests on a weight and a rating for every criterion.
- **Pass** Every decision has an owner and a date. Anyone can see who decided and when.
- **Fix** Hard-to-undo calls weigh at least three options. “Price the property manager portal per building or per move” is a one-way door with too few options or criteria. Add a third option before deciding.
- **Pass** Picks that beat the score say why. Where judgment overruled the score, the reason is written down.
- **Pass** Every decision has a way to check it. Each decision has a revisit date or a metric to judge it by.
- **Fix** Nothing is past its revisit date. Look again at “Build the CRM import or use an off-the-shelf connector”.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/decisions · CC BY 4.0, credit required
