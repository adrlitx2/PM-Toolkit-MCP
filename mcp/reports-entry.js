// Every tool's report code (the site's "Report with charts" export), for the MCP server. Bundled by tools/build-mcp.mjs.
import * as t_interviews from "../app/interviews.jsx";
import * as t_aifit from "../app/aifit.jsx";
import * as t_dataready from "../app/dataready.jsx";
import * as t_aicost from "../app/aicost.jsx";
import * as t_rai from "../app/rai.jsx";
import * as t_aitrust from "../app/aitrust.jsx";
import * as t_drift from "../app/drift.jsx";
import * as t_personas from "../app/personas.jsx";
import * as t_journey from "../app/journey.jsx";
import * as t_problems from "../app/problems.jsx";
import * as t_jobs from "../app/jobs.jsx";
import * as t_vpc from "../app/vpc.jsx";
import * as t_opportunity from "../app/opportunity.jsx";
import * as t_ost from "../app/ost.jsx";
import * as t_kano from "../app/kano.jsx";
import * as t_competitors from "../app/competitors.jsx";
import * as t_swot from "../app/swot.jsx";
import * as t_bmc from "../app/bmc.jsx";
import * as t_stakeholders from "../app/stakeholders.jsx";
import * as t_risk from "../app/risk.jsx";
import * as t_aiuse from "../app/aiuse.jsx";
import * as t_timeaudit from "../app/timeaudit.jsx";
import * as t_prioritize from "../app/prioritize.jsx";
import * as t_pricing from "../app/pricing.jsx";
import * as t_market from "../app/market.jsx";
import * as t_roi from "../app/roi.jsx";
import * as t_decisions from "../app/decisions.jsx";
import * as t_roadmap from "../app/roadmap.jsx";
import * as t_prd from "../app/prd.jsx";
import * as t_stories from "../app/stories.jsx";
import * as t_backlog from "../app/backlog.jsx";
import * as t_deps from "../app/deps.jsx";
import * as t_sprint from "../app/sprint.jsx";
import * as t_agents from "../app/agents.jsx";
import * as t_velocity from "../app/velocity.jsx";
import * as t_estimate from "../app/estimate.jsx";
import * as t_update from "../app/update.jsx";
import * as t_survey from "../app/survey.jsx";
import * as t_review from "../app/review.jsx";
import * as t_evals from "../app/evals.jsx";
import * as t_launch from "../app/launch.jsx";
import * as t_northstar from "../app/northstar.jsx";
import * as t_okr from "../app/okr.jsx";
import * as t_funnel from "../app/funnel.jsx";
import * as t_experiments from "../app/experiments.jsx";
import * as t_kpi from "../app/kpi.jsx";
import * as t_retro from "../app/retro.jsx";
export const REPORTS = {
  personas: t_personas.report,
  journey: t_journey.report,
  problems: t_problems.report,
  jobs: t_jobs.report,
  vpc: t_vpc.report,
  opportunity: t_opportunity.report,
  ost: t_ost.report,
  kano: t_kano.report,
  competitors: t_competitors.report,
  swot: t_swot.report,
  bmc: t_bmc.report,
  stakeholders: t_stakeholders.report,
  risk: t_risk.report,
  aiuse: t_aiuse.report,
  interviews: t_interviews.report,
  aifit: t_aifit.report,
  dataready: t_dataready.report,
  aicost: t_aicost.report,
  rai: t_rai.report,
  aitrust: t_aitrust.report,
  drift: t_drift.report,
  timeaudit: t_timeaudit.report,
  prioritize: t_prioritize.report,
  pricing: t_pricing.report,
  market: t_market.report,
  roi: t_roi.report,
  decisions: t_decisions.report,
  roadmap: t_roadmap.report,
  prd: t_prd.report,
  stories: t_stories.report,
  backlog: t_backlog.report,
  deps: t_deps.report,
  sprint: t_sprint.report,
  agents: t_agents.report,
  velocity: t_velocity.report,
  estimate: t_estimate.report,
  update: t_update.report,
  survey: t_survey.report,
  review: t_review.report,
  evals: t_evals.report,
  launch: t_launch.report,
  northstar: t_northstar.report,
  okr: t_okr.report,
  funnel: t_funnel.report,
  experiments: t_experiments.report,
  kpi: t_kpi.report,
  retro: t_retro.report,
};
export { LOGO } from "../app/lib/report.js";
