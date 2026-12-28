---
author: Adam Roorda
source: https://adamroorda.com
license: CC BY 4.0 (credit required)
---

> Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.

# Retro template

**What it's for:** Vote on what to change, check in on how the team feels, check time saved by AI agents and carry a few owned actions into the next sprint.

**Also asked as:** look back on the last sprint; what went well and what didn't; blameless review with owned actions; lessons learned session; postmortem of the iteration; team talks about what went wrong without blame

**Who it's for:** Product managers and teams setting goals, checking what's working and reporting to stakeholders.

**Stage:** Measure, set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked.

**Use the live tool:** https://adamroorda.com/toolkit/retro (free, runs in your browser, no account)

**Sample report with charts:** https://adamroorda.com/toolkit/samples/retro-report

**Run it from an AI assistant:** add the MCP server https://adamroorda.com/mcp and call run_tool with tool_id "retro". It returns the result, a chart image and the full report, with the credit line (setup: https://adamroorda.com/toolkit/mcp)

## Why use it

Look back at the sprint, agree on what to change, and check next time that it actually changed.

## How to use it

1. Pick a format, then add notes and vote on the ones that matter most.
2. Turn the most-voted problems into two or three actions, each with an owner and a date.
3. Start the next retro when you're done. It opens with these actions, so the team sees whether they happened.

## How the method works

The check-in average is each rating times how many people gave it, divided by the number of people. Last time's average is saved when you start the next retro.

Starting the next retro clears the notes, keeps any action that isn't done, and moves this retro's actions under “From last retro”, so the next one starts by checking them. Sprint numbers come from sprint planning: committed points, and committed minus what's left on the burndown.

## Worked example

*Sample: retro for sprint 1 of online quotes (made-up).* This example is made up, to show the method. Replace it with your own.

The top problem was “Two stories weren't ready when the sprint started”. 2 new actions, and 1 of 2 from last time done.

- Points done: 13 of 18
- Team check-in: 3.0 of 5
- Last retro's actions: 1 of 2 done
- New actions: 2

### What got the most votes

(A chart in the sample report.)

### Went well

- QA helped write the stories, so fewer surprises in testing (· 4 votes)
- The quote page shipped on day 8 (· 3 votes)
- Pairing on the CRM field map (· 1 vote)

### Didn't go well

- Two stories weren't ready when the sprint started (· 5 votes)
- The back-end developer was out two days and nobody re-planned (· 3 votes)
- Waited three days for the text vendor's answer (· 2 votes)

### Try next

- Refine the top of the backlog a week ahead (· 4 votes)
- Check who's out during sprint planning (· 2 votes)
- Ask outside vendors on day one (· 1 vote)

### Actions

| Action | Owner | Due | Done |
| --- | --- | --- | --- |
| Hold a 30-minute refinement every Wednesday | Product | Dec 31 | Not yet |
| Email outside vendors on the first day of the sprint | Engineering | Dec 27 | Not yet |

### From last retro

| Action | Done |
| --- | --- |
| Write acceptance criteria before sprint planning | Yes |
| Keep standup to 15 minutes | Not yet |

### AI and agents

- Hours saved this sprint: 52
- Estimate: 70
- Against the estimate: 74%

#### What agents handled well

- The research agent's summaries cut the prep for planning

#### Misfires and escalations

- The router sent two bug reports to the spec writer
- The release notes agent stopped at its token budget twice

**Token or cost overruns:** None. The month is well under the estimate

#### Workflow changes

- Name bug reports in the test runner's description so the router sends them there
- Raise the release notes agent's token budget to 40,000

### Checks

- **Fix** Last retro's actions got done. 1 of 2 done. Talk about “Keep standup to 15 minutes” before adding more.
- **Pass** Every new action has an owner and a date. Nobody leaves wondering who's doing what.
- **Pass** Three new actions at most. Few enough that they'll actually happen.
- **Pass** The top problem has an action. “Two stories weren't ready when the sprint started” got the most votes and has an action.
- **Pass** Everyone checked in. Add the team in sprint planning to count check-ins.
- **Pass** Something good is on the board. The team names what worked, so it keeps happening.

---

Made with Adam Roorda's PM Toolkit · https://adamroorda.com/toolkit/retro · CC BY 4.0, credit required
