---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Opportunity scoring template

**What it's for:** Rank customer needs by how important and how unmet they are.

**Also asked as:** which customer needs matter most and are unmet; rank needs from survey answers; importance and satisfaction gaps; biggest unmet need

**Who it's for:** Product managers, designers and researchers working out what customers need.

**Stage:** Discover, find the customer needs worth solving.

**Use the live tool:** https://adamroorda.com/toolkit/opportunity (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/opportunity-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "opportunity". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Find the needs that matter most and are served worst. Then send what customers said to the solution tree.

## How to use it

1. Use **Pull needs from the tree**, or add your own.
2. Enter the share who said **very important** and **very satisfied**.
3. Use **Send to the solution tree** so it ranks on survey numbers.
4. A need missing either share shows as **Needs data** and isn't scored until both are in.

## How the method works

Importance and satisfaction are each turned into a 0 to 10 number: 80% very important becomes 8. The score is importance plus the gap between importance and satisfaction, so a need that matters and isn't met can reach 20.

A need that's already well served doesn't lose points below its importance. It just stops gaining. Needs where satisfaction beats importance by more than a point are marked overserved.

The score comes from Tony Ulwick at Strategyn. This tool is my own version, and it isn't affiliated with or endorsed by them.

## Worked example

*Sample: what customers need from a moving company (made-up surveys).* This example is made up, to show the method. Replace it with your own.

2 needs score 10 or more. The biggest is "Get a reply before I book someone else" at 15.1 out of 20. 2 already beat what people need, a place to save effort. Check where the numbers came from for 1 need.

- Urgent: 1
- Underserved: 1
- Served: 2
- Overserved: 2
- Needs data: 0

### Where each need lands

(A chart in the sample report.)

(Numbers match the table. The shaded corner is where people care a lot and are poorly served.)

### Opportunity score

(A chart in the sample report.)

### The numbers

| # | Need | Important | Satisfied | Score | Zone |
| --- | --- | --- | --- | --- | --- |
| 1 | Get a reply before I book someone else | 88% ±10 | 25% ±13 | **15.1** | Urgent |
| 2 | Know the quote won't change on moving day | 80% ±12 | 35% ±15 | **12.5** | Underserved |
| 3 | Know when the crew will show up | 65% ±15 | 45% ±15 | **8.5** | Served |
| 4 | Book without a phone call | 48% ±15 | 30% ±14 | **6.6** | Served |
| 5 | See reviews from people like me | 40% ±15 | 62% ±15 | **4.0** | Overserved |
| 6 | Pay online after the move | 30% ±26 | 70% ±26 | **3.0** | Overserved |

### Where the numbers came from

| # | Need | Source | Check |
| --- | --- | --- | --- |
| 1 | Get a reply before I book someone else | 40 people, asked Dec 9, 2026 | None |
| 2 | Know the quote won't change on moving day | 40 people, asked Dec 9, 2026 | None |
| 3 | Know when the crew will show up | 40 people, asked Dec 9, 2026 | None |
| 4 | Book without a phone call | 40 people, asked Dec 9, 2026 | None |
| 5 | See reviews from people like me | 40 people, asked Dec 9, 2026 | None |
| 6 | Pay online after the move | 12 people, asked May 4, 2026 | **Only 12 people answered, so treat it as a hint; asked 8 months ago** |

(± is the 95% margin in percentage points for that many answers. Fewer than 30 answers, or a survey more than 6 months old, is flagged. It never changes a score.)

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/opportunity · CC BY 4.0, credit required
