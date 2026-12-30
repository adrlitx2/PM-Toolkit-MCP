# Adam Roorda's PM Toolkit: MCP server

An MCP server for a free product management toolkit. An AI assistant can use it to find the right method for a task, read how the method works, and run it on your own data, for example ranking a backlog with RICE, sizing a market, pricing from survey answers, or planning a sprint.

The hosted server is at **https://adamroorda.com/mcp**: free, read-only, no key and no account. This repo is its source, so you can read how every score is worked out or run your own copy.

- Toolkit: https://adamroorda.com/toolkit
- Server page: https://adamroorda.com/mcp

## Connect

Add it to any MCP client as a remote server over Streamable HTTP:

```json
{
  "mcpServers": {
    "pm-toolkit": { "type": "http", "url": "https://adamroorda.com/mcp" }
  }
}
```

## What it does

Four tools:

- `list_tools`: finds the right toolkit tool for a task, by stage or by keyword (`query`).
- `get_template`: returns a tool's Markdown template: what it's for, how its method works, and a worked example with made-up numbers.
- `get_sample_input`: shows the data `run_tool` needs: each field with what it means, and the made-up example a tool opens with. `fields_only` leaves out the example. For five tools (`risk`, `prioritize`, `prd`, `roadmap` and `pricing`) it starts with a guide: first ask for any data the person already has, then what to ask them, one question at a time, why each answer matters, and how to mark a guess.
- `run_tool`: runs a tool's method on your data and returns the structured result, a chart image (PNG) and the full report as HTML. With `check_only`, it checks the data first and says in plain words what to fix, without running the tool.

Nothing you send is stored. Every answer carries the credit line and license.

## Tools in this repo (47)

**Discover** (find the customer needs worth solving)

- `interviews`: Stakeholder interviews
- `personas`: Personas
- `journey`: Customer journey map
- `problems`: Problem statements
- `jobs`: Jobs to be done
- `vpc`: Offer fit check
- `opportunity`: Opportunity scoring
- `ost`: Opportunity solution tree
- `kano`: Kano analyzer
- `competitors`: Competitor matrix
- `swot`: SWOT
- `aifit`: AI capability and fit
- `dataready`: Data readiness

**Decide** (pick what to build, with people, risk and return in view)

- `bmc`: Business bets
- `stakeholders`: Stakeholder map
- `risk`: Risk matrix
- `aiuse`: AI use-case picker
- `prioritize`: Prioritization studio
- `pricing`: Pricing
- `market`: Market sizing
- `roi`: Feature ROI
- `aicost`: AI unit economics
- `rai`: Responsible AI audit
- `review`: Product review brief
- `decisions`: Decision log

**Plan** (turn the rank into a roadmap, a spec, stories, sprints, an agent team and a launch plan)

- `roadmap`: Roadmap builder
- `prd`: PRD generator
- `stories`: User story builder
- `estimate`: Story point estimator
- `backlog`: Backlog manager
- `velocity`: Velocity and release forecast
- `deps`: Dependency mapper
- `sprint`: Sprint planning
- `agents`: Agent controls planner
- `evals`: AI eval scorecard
- `aitrust`: AI UX trust audit
- `launch`: Launch checklist

**Measure** (set the goals, see whether they're working, report up, hear back, check where your week goes and look back on how the team worked)

- `northstar`: North Star tree
- `okr`: OKR builder
- `funnel`: AARRR funnel
- `experiments`: Experiment planner
- `kpi`: KPI dashboard
- `drift`: Model drift tracker
- `update`: Stakeholder update
- `survey`: Feedback survey builder
- `timeaudit`: Time audit
- `retro`: Retro

The hosted server also runs the agent team builder, which is not part of this repo.

## Run your own copy

Needs Node 20 or later.

```sh
npm install
npm start          # http://localhost:3000/mcp
```

`PORT` sets the port. The report code is prebuilt in `mcp/reports.bundle.mjs`. After changing anything in `app/`, rebuild it with [Bun](https://bun.sh): `npm run build`.

## How it's laid out

- `mcp/server.mjs`: the MCP endpoint (JSON-RPC over HTTP POST, with a per-visitor rate limit kept in memory only).
- `mcp/runners.mjs`: how each tool's input is checked and run.
- `app/lib/`: each tool's method. The live tool pages on adamroorda.com use the same files, so the two give the same answers.
- `app/*.jsx`: each tool's report, bundled into `mcp/reports.bundle.mjs`.
- `mcp/guides.mjs`: what an assistant should ask a person for, tool by tool.
- `mcp/fields.mjs`: what each field means, and the check of someone's data before a tool runs.
- `mcp/find.mjs`: the keyword search.
- `mcp/charts.mjs`: draws chart images.
- `data/`: the tool list and the Markdown templates.

## License

CC BY 4.0. Reuse it however you like, with credit: "Adam Roorda's PM Toolkit, adamroorda.com". See `LICENSE`.
