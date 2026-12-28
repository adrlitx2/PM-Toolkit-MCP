---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# PRD generator template

**What it's for:** Draft a requirements doc from your numbers and check it's ready, with an optional AI spec that exports as JSON for an agent team.

**Also asked as:** write a spec; requirements document; one-pager engineering and design can build from; write up what it has to do; hand the developers something clear; design doc with requirements and success metrics; spec for an AI feature an agent team can build from

**Who it's for:** Product managers, engineering leads and delivery teams turning a decision into a plan.

**Stage:** Plan, turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan.

**Use the live tool:** https://adamroorda.com/toolkit/prd (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/prd-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "prd". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Pick an initiative and its numbers come with it. Fill in the problem, metrics, stories and risks, and the readiness score tells you what's missing.

## How to use it

1. Pick an **Initiative**. Its rank and numbers come with it.
2. Fill in the problem, requirements, risks and launch.
3. Watch **Readiness** to see what's missing, then send metrics to the KPI dashboard.

## Worked example

*Auto-import web form leads into the CRM.* This example is made up, to show the method. Replace it with your own.

Every web lead lands in the CRM within a minute, with the move details filled in. Readiness is 100 of 100.

- Rank: #1
- Score: 97
- Effort: 3.0 wk
- Roadmap: Now
- Status: In review

### Ready to build?

- ✓ Problem in plain words (15)
- ✓ Evidence behind it (10)
- ✓ Who it's for (10)
- ✓ One clear goal (10)
- ✓ Metrics with a baseline and target (15)
- ✓ What's out of scope (10)
- ✓ Stories with acceptance criteria (15)
- ✓ Risks with a plan (10)
- ✓ Launch plan (5)

### The problem

#### Problem

Leads from the website form get typed into the CRM by hand, often hours later. Some never make it in, and the slowest replies lose the job to a faster mover.

#### Who it's for

Sales coordinators who work the inbound queue, and the customers waiting on a quote.

#### Evidence

Made-up sample: in a two-week spot check, 1 in 12 web leads had no CRM record and the median first reply took 4 hours.

#### Goal

Every web lead lands in the CRM within a minute, with the move details filled in.

### How we'll know

Web leads missing from CRM

8 → 0 %

Median time to first reply

240 → 30 min

### Scope

#### In scope

Form-to-CRM sync, duplicate check by phone and email, alert when a sync fails.

#### Out of scope

Phone leads. Third-party lead marketplaces.

#### Non-goals

Changing the quote form itself. Auto-replying to customers.

### Requirements

Must

#### 1. As a sales coordinator, I want new web leads to appear in the CRM on their own, so that I can call while the customer is still shopping.

Given a submitted web form When the form posts Then a CRM lead exists within 60 seconds with name, phone, email, move date and sizes

Should

#### 2. As a sales coordinator, I want duplicates merged by phone or email, so that two people don't call the same customer.

Given an existing lead with the same phone or email When a new form arrives Then the new details are added to that lead and no new lead is made

### Risks

| # | Risk | Score | Plan |
| --- | --- | --- | --- |
| 1 | CRM API rate limits during evening spikes | **9** | Queue and retry with an alert after 5 minutes |
| 2 | Form fields don't map cleanly to CRM fields | **8** | Field map reviewed with sales before build |

### Launch

- Target date: Not set
- Owner: Product

#### Rollout

One week in parallel with manual entry, then manual entry stops

#### Communication

Short walkthrough at the sales stand-up

#### Open questions

Who gets the alert when a sync fails after hours?

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/prd · CC BY 4.0, credit required
