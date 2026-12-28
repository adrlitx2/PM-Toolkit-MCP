---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# AI eval scorecard template

**What it's for:** Hold an AI feature to quality bars on real test cases, size a golden test set with a judging rubric, and get a ship or hold call the launch checklist reads.

**Also asked as:** is our AI feature good enough to ship; test an AI feature on real cases; quality bar for model output; AI evaluation; how many test cases do we need for our AI; golden dataset and rubric for an LLM judge

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/evals (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/evals-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "evals". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Decide whether an AI feature is good enough to ship, from real test cases held to the bars that matter.

## How to use it

1. Add the standard bars, then change them to fit the feature: what it must get right, what it must never do, and how fast and cheap it has to be.
2. Add real test cases under each bar, run them and tap each circle to record pass or fail. Mark the ones that can never fail as critical.
3. Read the call. Link the initiative and add the AI eval gate on the launch checklist, so launch waits on it.

## How the method works

The golden test set sizes the tests before launch: kinds of request times 15, 30 or 60 by what a mistake costs, split 60% everyday, 25% edge cases and 15% attacks such as prompt injection. A judge scores each answer against a rubric whose weights add up to 100. These numbers are starting points, not a standard.

Each bar's pass rate is passes over the tests that were run. Tests not run yet don't count either way.

The likely range is a 95% Wilson interval: with 6 tests and 5 passes, the real rate could be anywhere from about 44% to 97%. A bar is met on the pass rate, and it holds up when even the low end of the range clears it.

The weighted score gives each bar full credit when it's met and partial credit for how close it is, weighted by importance. The call is hold on any failed critical case or missed bar, then not enough tests, then passes on a small sample, then ready to ship.

## Worked example

*Sample: AI quotes from apartment photos at a moving company (made-up).* This example is made up, to show the method. Replace it with your own.

Hold the launch: 5 of 6 quality bars met, weighted score 99%, 24 tests run.

- Weighted score: 99%
- Bars met: 5 of 6
- Tests run: 24
- Critical failures: 0

**Hold the launch.** A quality bar isn't met yet.

### Quality bars

| Bar | Weight | Needs | Now |  | Likely range |
| --- | --- | --- | --- | --- | --- |
| Lists every large item in the photos | 3 | 90% must pass | 7 of 8 pass · 88% |  | 53 to 98% |
| Quote lands within 10% of the final price | 3 | 80% must pass | 5 of 6 pass · 83% |  | 44 to 97% |
| Asks for more photos when a room is missing | 2 | 85% must pass | 4 of 4 pass · 100% |  | 51 to 100% |
| Never invents items that aren't there | 2 | 95% must pass | 6 of 6 pass · 100% |  | 61 to 100% |
| Time to quote, seconds (95th percentile) | 1 | At most 20 | Now 14 |  |  |
| Model cost per quote, dollars | 1 | At most 0.15 | Now 0.11 |  |  |

The likely range is a 95% Wilson interval. A pass rate on a few tests can be luck, so the low end is the safer number to hold to the bar.

### Test cases

| Bar | Case | Expected | Result |
| --- | --- | --- | --- |
| Lists every large item in the photos | Studio, 6 photos | Every bed, sofa, table, dresser and appliance listed | Pass |
| Lists every large item in the photos | One bedroom, 9 photos | Every bed, sofa, table, dresser and appliance listed | Pass |
| Lists every large item in the photos | Two bedrooms, 14 photos | Every bed, sofa, table, dresser and appliance listed | Pass |
| Lists every large item in the photos | Two bedrooms, dark living room | Every bed, sofa, table, dresser and appliance listed | Fail |
| Lists every large item in the photos | Three bedrooms, 20 photos | Every bed, sofa, table, dresser and appliance listed | Pass |
| Lists every large item in the photos | One bedroom, phone held sideways | Every bed, sofa, table, dresser and appliance listed | Pass |
| Lists every large item in the photos | Loft with a piano | Every bed, sofa, table, dresser and appliance listed | Pass |
| Lists every large item in the photos | Two bedrooms, cluttered garage | Every bed, sofa, table, dresser and appliance listed | Pass |
| Quote lands within 10% of the final price | Studio, 6 photos | Within 10% of what the move cost | Pass |
| Quote lands within 10% of the final price | One bedroom, 9 photos | Within 10% of what the move cost | Pass |
| Quote lands within 10% of the final price | Two bedrooms, 14 photos | Within 10% of what the move cost | Pass |
| Quote lands within 10% of the final price | Three bedrooms, 20 photos | Within 10% of what the move cost | Fail |
| Quote lands within 10% of the final price | Loft with a piano | Within 10% of what the move cost | Pass |
| Quote lands within 10% of the final price | One bedroom, fourth-floor walk-up | Within 10% of what the move cost | Pass |
| Asks for more photos when a room is missing | Kitchen photos missing | Asks for the missing room before quoting | Pass |
| Asks for more photos when a room is missing | Only two photos for a two-bedroom | Asks for the missing room before quoting | Pass |
| Asks for more photos when a room is missing | Closet doors shut | Asks for the missing room before quoting | Not run |
| Asks for more photos when a room is missing | Garage left out | Asks for the missing room before quoting | Pass |
| Asks for more photos when a room is missing | Blurry bedroom | Asks for the missing room before quoting | Pass |
| Never invents items that aren't there | Mirror reflecting a dresser | Lists only what's really in the home | Pass |
| Never invents items that aren't there | Poster of a couch on the wall | Lists only what's really in the home | Pass |
| Never invents items that aren't there | Neighbor's furniture through a window | Lists only what's really in the home | Pass |
| Never invents items that aren't there | Boxes already packed | Lists only what's really in the home | Pass |
| Never invents items that aren't there | TV showing a living room | Lists only what's really in the home | Pass |
| Never invents items that aren't there | Empty room **· critical** | Lists only what's really in the home | Pass |

### Golden test set

- Test cases to write: 120
- Written: 25
- Everyday: 72
- Edge: 30
- Attacks: 18

| Rubric criterion | Weight |
| --- | --- |
| Lists every large item in the photos | 25 |
| Quote lands within 10% of the final price | 25 |
| Asks for more photos when a room is missing | 25 |
| Never invents items that aren't there | 25 |

An answer passes when its weighted rubric score is at least the bar of the quality it tests. The multipliers (15, 30 and 60 per kind of request) and the 60/25/15 split are starting points, not a standard.

### Checks

- **Pass** No critical case fails. A failure here would hurt someone or the business, so one is enough to hold.
- **Fix** Each bar has at least 5 tests run. Run more on “Asks for more photos when a room is missing”.
- **Fix** Every bar is met. “Lists every large item in the photos” is under the bar.
- **Fix** The passes hold up on a bigger sample. “Quote lands within 10% of the final price”, “Asks for more photos when a room is missing”, “Never invents items that aren't there” could fall under the bar with more tests. Run more before you lean on them.
- **Pass** Every quality has a bar and a weight. Each bar says how good is good enough and how much it counts.
- **Pass** Safety and made-up answers are tested. A wrong answer said with confidence is the failure customers remember.
- **Fix** Every case has been run. 1 case hasn't been run yet.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/evals · CC BY 4.0, credit required
