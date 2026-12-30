// The guides for the rest of the toolkit, by stage. guides.mjs explains the parts and adds the first five.
const FILL = "I'll pull the answers out of it, so you only fill in what's missing.";
// Question 1 is always the same: what could they already have that answers most of this?
const have = (what, into, pull, more = {}) => ({ ask: `Do you already have ${what}? Paste it or attach it, however rough.`, why: FILL, into, pull, ...more });
const q = (ask, why, into, more = {}) => ({ ask, why, into, ...more });
const RATE = "Suggest a rating for each from what they've told you.";
const TEST_SELF = "If they have no numbers yet, don't make any up.";

export const MORE = {
  // Discover
  interviews: {
    questions: [
      have("anything I can work from, like interview notes, call transcripts, a list of people to talk to or a page about the idea", "idea, topic, people[], points[]", "one people[] row per person interviewed, with source \"real\"; one points[] row per distinct thing heard, and its id in points of everyone who said it. Whoever does the daily work is role user, whoever pays is buyer, whoever sets it up is admin. Use a role or a first initial in name, never a full name."),
      q("What's the idea, in a sentence, and what work do you want to ask people about?", "People answer better about the last time they did the work than about an idea.", "idea, topic (it finishes \"the last time you had to ...\")", { need: true, guess: "Suggest the topic from the idea." }),
      q("Who buys it, who sets it up and who uses it every day, and how should the people in each group differ?", "The three want different things, so each gets four to six people and its own questions.", "plan.buyer, plan.admin, plan.user { target, vary }", { guess: "Suggest five for each and two ways they should differ." }),
      q("Which questions do you want to ask each group?", "Asking what happened last time gets facts. Asking what they'd like gets guesses.", "guide.buyer[], guide.admin[], guide.user[] { step, text, follow }", { guess: "Offer to draft four for each group, starting with \"Tell me about the last time ...\"." }),
      q("Who have you talked to so far, and what did each one say?", "It shows which group has been heard enough and where they pull apart.", "people[] { id, role buyer, admin or user, source, about, points }, points[] { id, text, vs }", { noGuess: "Never invent a person or an answer. With no interviews yet, send people and points as empty lists and use the plan. If they ask you to play a person for practice, mark that row source \"simulated\" and say it isn't research." }),
    ],
    optional: "title. points[].vs links two points that pull opposite ways.",
    mark: "Put it in the text, like \"5 people (guess)\" in vary, or \"Drafted question\" in step.",
  },
  personas: {
    questions: [
      have("anything about your users, like interview notes, survey answers, support tickets or usage numbers", "items[] and their details", "group people by what they're trying to do and what gets in their way, not by age or job alone. Say how many people each group rests on. Leave out real names."),
      q("Which kinds of people use it, or should? Give each a short name and a role.", "A name makes it easy to ask \"would this help them?\"", "items[] { name, role }", { need: true, guess: "Suggest two to four groups from what they've said." }),
      q("What is each one trying to get done, and what gets in the way?", "Goals and pains are what the product has to answer.", "goals, pains (one per line)", { need: true, guess: "Suggest two of each and ask which are wrong." }),
      q("From 1 to 5, how big is each group, how valuable, how easy to reach, and how much research is behind it?", "Those four decide who to design for first, and show who rests on a guess.", "share, value, reach, ev", { need: true, guess: `${RATE} With no research, ev is 1.` }),
    ],
    optional: "occupation, context, devices, quote (only their real words), age, gender, location, title.",
    mark: "Put \"(guess)\" after the goal or pain, and keep ev at 1 or 2.",
  },
  journey: {
    questions: [
      have("anything that shows what customers go through, like interview notes, support tickets, reviews or a process map", "stages[] and their details", "put what people did in time order, and give each complaint to the stage where it happened."),
      q("Whose journey is it, and what are they trying to get done?", "One person and one goal keep the map honest.", "persona { name, role }, goal", { need: true, guess: "Suggest the most common customer they've mentioned." }),
      q("What are the steps from start to finish, and what do they do at each one?", "Five to seven steps is enough to see where it breaks.", "stages[] { name, doing, touch }", { need: true, guess: "Suggest the steps and ask what's missing." }),
      q("At each step, how does it feel from 1 (awful) to 5 (great), and how much does the step matter from 1 to 5?", "The step that feels worst and matters most is the one to fix first.", "feel, imp", { need: true, guess: RATE }),
      q("What goes wrong at the low points, and how do you know?", "It gives you the first thing to fix, and shows whether it's proven.", "pain, need, ev (1 a guess to 5 research and data agree)", { guess: "Suggest the likely pain and set ev to 1." }),
    ],
    optional: "thinking, idea, owner, title.",
    mark: "Set ev to 1 for that stage and put \"(guess)\" in its pain.",
  },
  problems: {
    questions: [
      have("anything about the problem, like customer quotes, support tickets, call notes or a request someone sent", "items[]", "turn each request for a feature into the problem behind it, and keep where it came from in source."),
      q("Who has the problem, and what are they trying to do when it hits?", "A problem needs a person and a moment, or everyone pictures a different one.", "who, need, when", { need: true, guess: "Suggest a sentence and let them fix it." }),
      q("Why does it matter to them, and what do they do about it today?", "If they've found a way around it, that shows how much it hurts.", "why, today", { need: true, guess: "Suggest a reason, marked as a guess." }),
      q("From 1 to 5, how many people does it hit, how much does it hurt, how proven is it, and how well does it fit your goal?", "Those ratings rank the problems before anyone picks a solution.", "size, sev, ev, fit", { need: true, guess: `${RATE} With no evidence, ev is 1.` }),
      q("How will you know it's solved?", "One number now saves an argument later.", "metric", { guess: "Suggest a measure, without inventing today's value." }),
    ],
    optional: "source, status, idea (one to test), title.",
    mark: "Keep ev at 1 or 2 and start source with \"Guess:\".",
  },
  jobs: {
    questions: [
      have("anything from customers, like interview notes, reviews, sales calls or reasons people left", "items[]", "look for when it came up, what they wanted to do and what they hoped would happen. Each of those is one job."),
      q("When does the need come up, what do people want to do, and what result are they after?", "That's a job story: when this happens, I want to do that, so I can get this.", "situation, motivation, outcome", { need: true, guess: "Suggest two or three stories and ask which ring true." }),
      q("What do they use for it today?", "The real rival is often a spreadsheet or doing nothing.", "today", { guess: "Suggest the likely one." }),
      q("From 1 to 5, how important is each job, how well is it served today, and how often does it come up?", "Important and badly served is where there's room for you.", "imp, sat, freq", { need: true, guess: RATE }),
      q("What pushes people to switch, and what holds them back?", "It tells you what to promise and which worry to answer.", "push, hold", { guess: "Suggest one of each." }),
    ],
    optional: "step (define, locate, prepare, confirm, execute, monitor, modify, conclude) and kind (functional, emotional, social): set these yourself. title.",
    mark: "Put \"(guess)\" at the end of the outcome.",
  },
  vpc: {
    questions: [
      have("anything about your customers and your offer, like interview notes, reviews, a sales page or a pitch", "goal, offer, needs[], answers[]", "customer words become needs; what the page or pitch says you do becomes answers."),
      q("Who's the customer, and what are they trying to get done?", "One customer at a time, or the answers blur together.", "title, goal", { need: true, guess: "Suggest the customer they've mentioned most." }),
      q("What bothers them about it today, and what would they be glad to have? Rate each from 1 to 5 for how much it matters.", "It ranks what your offer has to answer.", "needs[] { id, kind problem or wish, text, v }", { need: true, guess: `Suggest four to six. ${RATE}` }),
      q("What do you offer, and which of those needs does each part answer?", "A need with no answer is a gap. A part that answers nothing may not be worth keeping.", "offer, answers[] { text, links }", { need: true, guess: "Suggest the matches and ask what's wrong." }),
      q("How sure are you that each part works: a guess, some evidence, or proven?", "A strong claim with no proof is the next thing to test.", "answers[].ev (1, 2 or 3)", { need: true, guess: "Use 1 for anything they can't back up." }),
    ],
    optional: "promise: the offer in one line.",
    mark: "Set ev to 1, and put \"(guess)\" after a need they haven't heard from a customer.",
  },
  opportunity: {
    questions: [
      have("survey results where customers rated how important each need is and how satisfied they are today", "items[] { name, imp, sat, n, asked }", "imp is the percent who said very important, and sat is the percent who said very satisfied: the top answers only. From 1 to 5 answers, count the 4s and 5s, and say so. n is how many people answered each need, and asked is the date the survey went out.", { noGuess: "If they have no survey, don't make up percentages. Help them list the needs, give them the two questions to send, and offer to run it when the answers are in." }),
      q("Which customer needs do you want to compare? Say what people want to get done, not features.", "A need stays true when the product changes.", "items[].name", { need: true, guess: "Suggest wording that starts with what the customer wants." }),
      q("For each need, what percent said it's very important, and what percent are very satisfied today?", "Important and unmet is where to look first.", "imp, sat (0 to 100)", { need: true, noGuess: "Leave a share out if nobody has asked. The need is listed as missing data, not scored." }),
      q("How many people answered, and when did the survey go out?", "Fewer than 30 answers, or a survey more than 6 months old, gets flagged, so you know how far to trust each share.", "items[].n, items[].asked (YYYY-MM-DD)", { noGuess: "Leave them out if they don't know. The need is still scored, and the source shows as not given." }),
    ],
    optional: "title: who answered.",
    mark: "Put it in the name, like \"Pay online (rough counts)\". Only for numbers read off by hand.",
  },
  ost: {
    questions: [
      have("a goal, research notes or a list of ideas", "outcome, metric, opps[]", "customer needs become opps, features and ideas become sols under the need they answer. An idea with no need behind it is worth pointing out."),
      q("What's the one result you want to move, and what's the number today?", "One outcome at the top keeps every idea honest.", "outcome, metric (as text, with today's number and the target)", { need: true, guess: "Suggest wording, without inventing today's number." }),
      q("Which customer needs stand in the way? From 0 to 10, how important is each, and how satisfied are people today?", "It picks which branch to work on first.", "opps[] { name, importance, satisfaction }", { need: true, guess: `Suggest two or three needs. ${RATE}` }),
      q("What could you do about each need? Give each idea an impact from 1 to 5, how sure you are in percent, and effort in weeks of one person's work.", "Comparing two or three ideas for a need beats falling for the first.", "sols[] { name, impact, conf, effort }", { need: true, guess: "Suggest the numbers. With no test behind it, conf is 50 or less." }),
      q("What has to be true for the top idea to work, and how could you check it cheaply?", "A small test now is cheaper than building the wrong thing.", "exps[] { kind Desirable, Viable, Feasible or Usable, assumption, test, pass, state }", { guess: "Suggest one small test with a clear pass mark, state \"Planned\"." }),
    ],
    optional: "none.",
    mark: "Put \"(guess)\" after the name of the need or idea.",
    gap: "An idea with no test yet gets an empty exps list.",
  },
  kano: {
    questions: [
      have("answers to a Kano survey, where people said how they'd feel with and without each feature", "items[].c, respondents", "pair each person's two answers, sort the pair into M, O, A, I, R or Q with the standard Kano table, and count them. Show the counts.", { noGuess: "If they have no answers, don't make up counts and don't run the tool. Write the two questions for each feature (how would you feel if it had this, and if it didn't), and offer to run it when the answers are in." }),
      q("Which features did you ask about?", "Each one is sorted on its own.", "items[].name", { need: true, guess: "Suggest clearer names if a feature is vague." }),
      q("For each feature, how many people landed in each group: must-have, more is better, delighter, don't care, don't want it, or mixed-up answers?", "The biggest group says what the feature is to them.", "items[].c { M, O, A, I, R, Q }", { need: true, noGuess: "Counts come only from real answers." }),
    ],
    optional: "respondents, title (who answered and when).",
    mark: "Nothing here is guessed, so there's nothing to mark.",
  },
  competitors: {
    questions: [
      have("a comparison, sales notes, reviews or a list of rivals", "criteria[], players[]", "reasons customers give for choosing become criteria; what's said about each company becomes its scores. Say how old the notes are."),
      q("Who do customers compare you with? Include doing nothing if that's common.", "Three or four real rivals say more than ten.", "players[] { id, name }, with us: true on their own product", { need: true, guess: "Suggest rivals only if you know them, and ask them to confirm." }),
      q("What do customers weigh when they choose, and how much does each thing count? Split 100 between them.", "It stops a small feature from looking as big as the price.", "criteria[] { id, name, w }", { need: true, guess: "Suggest four to six and an even split to adjust." }),
      q("From 1 (far behind) to 5 (best), how does each company do on each one, you included?", "The gaps on the heaviest ones are what to close.", "players[].s, keyed by criterion id", { need: true, guess: "Suggest scores only from what they've shared. Don't score a rival from your own memory without saying it may be out of date." }),
    ],
    optional: "x and y: the ids of the two criteria for the chart; use the two heaviest. players[].note, title.",
    mark: "Put it in the company's note, like \"Price and support scores are guesses\".",
    gap: "Leave a score out if nobody knows it.",
  },
  swot: {
    questions: [
      have("anything about where you stand, like a strategy page, customer feedback, sales numbers or notes on rivals", "s[], w[], o[], t[]", "things you control go in strengths and weaknesses; things happening around you go in opportunities and threats."),
      q("What are you good at that customers notice, and what lets them down?", "These are the parts you control.", "s[], w[] { name, w }", { need: true, guess: "Suggest two of each from what they've said." }),
      q("What's changing around you that could help, and what could hurt?", "These come from outside, whatever you do.", "o[], t[] { name, w }", { need: true, guess: "Suggest two of each and say they're guesses." }),
      q("From 1 to 5, how much does each one matter, and how likely is each threat?", "The weights decide whether to grow, fix, defend or protect.", "w on every row, l on threats", { need: true, guess: RATE }),
      q("What would you do about the biggest ones?", "A SWOT with no next move is only a list.", "moves { so, wo, st, wt }", { guess: "Suggest one move for each pair and let them pick." }),
    ],
    optional: "title.",
    mark: "Put \"(guess)\" after the name.",
  },
  aifit: {
    questions: [
      have("a description of the task, like a process doc, a few real examples or what someone asked for", "items[]", "real examples show how open-ended the task is and what it has to read."),
      q("What's the task, and what were you planning to build?", "Naming the plan lets the check say if something simpler would do.", "name, planned (rules, ml, genai or agent)", { need: true, guess: "Leave planned out if they have no plan yet." }),
      q("Could you write the task down as fixed rules, or does it take judgment? And how bad is a wrong answer?", "Clear rules don't need AI, and costly mistakes need a person.", "ambiguity (1 strict rules to 5 open-ended), error_tolerance (1 no room for error to 5 minor errors are fine)", { need: true, guess: RATE }),
      q("What does it have to read, and does it only sort things or take steps in other systems?", "Long documents and several steps are what push it toward bigger AI.", "context_complexity (1 tidy fields to 5 documents and images), action_autonomy (1 read or sort to 5 several steps in other tools)", { need: true, guess: RATE }),
      q("How many past examples do you have where you know the right answer?", "Around 1,000 marked examples makes a simpler model possible.", "data_volume (a count, 0 if none)", { need: true, noGuess: "Ask for a rough count. Use 0 if they have none." }),
    ],
    optional: "settings, title.",
    mark: "Put it in the name, like \"Sort refund emails (ratings are guesses)\".",
  },
  dataready: {
    questions: [
      have("a sample of the data, a list of fields or notes on where it comes from", "items[]", "check how far back it goes, what's blank and whether the right outcome is recorded. Look only at what the ratings need, and don't repeat personal details."),
      q("What should the AI do, and which data would it learn from or read?", "Readiness depends on the job, so the same data can be ready for one and not another.", "name", { need: true, guess: "Suggest a short name for the idea." }),
      q("From 1 to 5, how much of the real work does the data cover, and how current is it?", "Gaps and old records are the usual reasons it gets things wrong.", "data_coverage (1 none to 5 everything, odd cases too), data_freshness (1 old to 5 live)", { need: true, guess: RATE }),
      q("How sensitive is it, and how often do odd cases come up?", "Sensitive data needs rules first, and odd cases decide how many examples to collect.", "privacy_sensitivity (1 public to 5 regulated), edge_case_frequency (1 under 1% to 5 more than 1 in 5)", { need: true, guess: `${RATE} Health and financial details are 5.` }),
    ],
    optional: "settings, title.",
    mark: "Put it in the name, like \"Quote photos (odd cases are a guess)\".",
  },

  // Decide
  bmc: {
    questions: [
      have("a business plan, a pitch, a canvas or a spreadsheet with money in and out", "blocks", "sort what it says into the nine blocks, and put monthly amounts on revenue and costs. Turn yearly amounts into months."),
      q("Who pays you, and what do they get from you?", "Everything else rests on this.", "blocks.segments[], blocks.vp[] { text }", { need: true, guess: "Suggest a sentence for each." }),
      q("How do you reach them and keep them, and what do you need to deliver it: people, work, partners?", "These are the parts that quietly break a plan.", "blocks.channels[], relationships[], resources[], activities[], partners[]", { guess: "Suggest one line for each block they skip." }),
      q("What money comes in each month, and what goes out?", "It shows whether the plan adds up.", "blocks.revenue[], blocks.costs[] { text, amt }", { need: true, noGuess: "Don't make up amounts. A rough figure from them is fine, marked as a guess; otherwise leave amt out." }),
      q("For each of these, is it a guess, partly shown or proven, and from 1 to 5 how much does the business depend on it?", "Important and unproven is what to test first.", "ev (1, 2 or 3), imp", { need: true, guess: `${RATE} Use ev 1 for anything they can't back up.` }),
      q("How could you check the riskiest one this month?", "A small test beats a longer plan.", "test on that row (rows in segments and vp have it; for another block, put it in the text)", { guess: "Suggest one test." }),
    ],
    optional: "title.",
    mark: "Set ev to 1. For an amount, put \"(guess)\" in the text.",
  },
  stakeholders: {
    questions: [
      have("a list of people, an org chart, meeting notes or an email thread about the work", "people[]", "who decides, who does the work, who can block it and what each has said. Use roles or first names, and leave out private remarks about a person."),
      q("What's the work or decision, and who has a say in it?", "People who can stop it are easy to forget.", "people[] { name, role }, initiatives.items[] { id, name } for the work", { need: true, guess: "Suggest roles they may have missed." }),
      q("From 1 to 5, how much influence does each one have, and how interested are they?", "It shows who to manage closely and who only needs updates.", "inf, int", { need: true, guess: RATE }),
      q("Where does each one stand on it: opposed, skeptical, neutral, supportive or a champion?", "It shows where support is thin and who to talk to first.", "st, keyed by the initiative's id (-2, -1, 0, 1 or 2)", { guess: "Suggest it only from what the person said or did. Leave it out if nobody knows, and say so with the answer: a blank isn't neutral." }),
      q("What would each doubter need to see to come on board?", "It gives you something to bring to the next talk.", "moves", { guess: "Suggest one thing for each." }),
    ],
    optional: "prev and prevOn: their stance at the last check, and its date. title.",
    mark: "Put it in moves, like \"Stance is a guess\".",
  },
  aiuse: {
    questions: [
      have("a list of tasks, a process doc, a week's calendar or a time log", "items[]", "repeated work with a count or a time next to it. Turn weekly counts into months (times 4.3)."),
      q("Which tasks are you thinking of handing to AI, and which team does each?", "Small, named tasks can be compared. \"Use AI in support\" can't.", "items[] { name, team }", { need: true, guess: "Suggest three to five tasks from what they've said." }),
      q("How often is each one done in a month, and how many minutes does it take?", "It turns into the hours you could get back.", "volume, minutes", { need: true, guess: "Suggest a range and use the middle if they agree." }),
      q("From 1 to 5, how valuable is each task, how well could today's AI do it, and how likely are people to use it?", "Value alone isn't enough if nobody would use it.", "value, feas, adopt", { need: true, guess: RATE }),
      q("What data does each one touch, how ready is that data from 1 to 5, and is a mistake costly (1) or cheap (5)?", "It decides how much to automate and where a person checks.", "sens (public, internal, customer or restricted), data, safe", { need: true, guess: `${RATE} When unsure, pick the more careful one.` }),
    ],
    optional: "effort (weeks of one person's work), mode (leave blank for a suggestion), weights, title.",
    mark: "Put \"(guess)\" after the task's name, and say which numbers.",
  },
  market: {
    questions: [
      have("customer counts, sales by type of customer, a market report or your price list", "items[]", "counts of customers by group and what one pays in a year. Keep the source and its date, and don't treat a report's big total as customers you can reach."),
      q("Which groups of customers could buy this?", "Adding up groups you can name is easier to defend than one big number.", "items[].name", { need: true, guess: "Suggest two to four groups." }),
      q("How many customers are in each group, and where does the count come from?", "It's the number people will question first.", "customers, source", { need: true, noGuess: "Don't make up a count. If you can search the web, offer to look one up and name the source; otherwise tell them where to look." }),
      q("What does one customer pay you in a year?", "Count times price is the size of the market.", "value (dollars a year)", { need: true, guess: "Work it out from their price, and show how." }),
      q("What percent could you serve today, and what percent of those could you win in a few years?", "It takes the big number down to one you can plan on.", "serve, win, years", { need: true, guess: "Suggest a careful share, 1 to 5 percent for win if they're new, and mark it." }),
      q("From 1 to 5, how fast is each group growing, how easy is it to reach and how well does it fit?", "It picks where to start.", "growth, access, fit", { guess: RATE }),
    ],
    optional: "topDown (a report's yearly total, to compare), weights, title.",
    mark: "Start source with \"Guess:\" and say which number.",
  },
  roi: {
    questions: [
      have("a list of features with estimates, usage numbers or a business case", "items[]", "people reached, weeks of work and anything about money. Turn monthly reach into quarters (times 3) and team weeks into weeks of one person's work."),
      q("Which features are you weighing, and how many people would each reach in a quarter?", "Return starts with who it touches.", "items[] { name, reach }", { need: true, guess: "Work it out from their user count, and show how." }),
      q("What's it worth in a month for each person who uses it, and what percent would use it?", "This is the number the answer depends on most.", "value (dollars), adopt (percent)", { need: true, guess: "Work out value from time or cost saved, and show how. Suggest a careful adopt share." }),
      q("How many weeks of one person's work is each, and what would it cost to run each month?", "Return is what's left after the cost.", "effort, run (dollars)", { need: true, guess: "Suggest effort from the size of the feature. Use 0 for run only if they say it costs nothing." }),
      q("What does a week of one person's time cost you, and how sure are you of these numbers, in percent?", "It turns the work into money and tones down hopeful numbers.", "weekCost (dollars), conf", { need: true, guess: "Suggest conf from how many numbers are guesses. Ask for weekCost." }),
    ],
    optional: "months to look ahead (24 if they don't say) and team, how many people build: send 1 if they don't say. Tell them what you used. title.",
    mark: "Lower conf, and put \"(guess)\" after the feature's name.",
  },
  aicost: {
    questions: [
      have("a usage report, a bill from your AI provider or a price list", "items[]", "runs a month, tokens in and out for each run, and the price per million tokens. Divide totals by runs to get averages, and show how."),
      q("Which AI feature is it, how many people use it in a month, and how often does each one run it?", "Cost grows with runs, not with users.", "name, monthly_active_users, runs_per_user_month", { need: true, guess: "Suggest runs from what the feature does. Ask for users." }),
      q("How long is what goes in and what comes back on a typical run?", "Providers charge for both, and 750 words is about 1,000 tokens.", "avg_input_tokens, avg_output_tokens", { need: true, guess: "Work it out from the number of words, and show how." }),
      q("What does your provider charge per million tokens, in and out?", "Prices change often, so use today's price list.", "input_cost_per_1m, output_cost_per_1m (dollars)", { need: true, noGuess: "Don't quote a price from memory. Ask for it, or look at the provider's own price page if you can and give the date." }),
      q("What share of runs does a person check, and what does one check cost?", "Human review often costs more than the AI.", "hitl_escalation_rate (0 to 1), hitl_cost_per_review (dollars)", { need: true, guess: "Work out the cost from minutes and hourly pay. Use 0 only if nobody checks." }),
      q("What is the feature worth to you in a month?", "It shows how much is left after the bill.", "monthly_value_generated (dollars)", { need: true, noGuess: "Leave it out if they don't know. Offer to work it out from hours saved." }),
    ],
    optional: "cache_hit_rate and cache_discount (0 to 1, use 0 if nothing is cached), settings, title.",
    mark: "Put it in the name, like \"Reply drafts (tokens are a guess)\".",
  },
  rai: {
    questions: [
      have("a security review, a privacy review, a provider contract or test results", "items[]", "only count a control as done and checked when the document shows a test or a signature. A plan to do it is not done."),
      q("What does the AI feature do, and does it touch finance, health, legal matters, children or critical systems?", "Those raise the bar it has to pass.", "name, regulatory_domain (no_ai, general, finance_health_legal or minors_critical_infra)", { need: true, guess: "Pick the stricter one when it could be either, and say so." }),
      q("Is personal data hidden before the AI sees it, and does your contract stop the provider from keeping or training on your data?", "Once data has left, you can't take it back.", "pii_redaction, zero_data_retention_contract (0 not done, 1 partly, 2 done and checked)", { need: true, noGuess: "Use 0 when they don't know, and say that's why." }),
      q("Is it protected from people tricking it with hidden instructions, and are harmful answers filtered out?", "These are the two ways it goes wrong in public.", "prompt_injection_defense, output_moderation_filter (0, 1 or 2)", { need: true, noGuess: "Use 0 when they don't know, and say that's why." }),
      q("Has it been tested for treating some groups of people worse than others?", "It's easy to miss and hard to explain later.", "protected_class_bias_eval (0, 1 or 2)", { need: true, noGuess: "Use 0 when they don't know, and say that's why." }),
    ],
    optional: "settings, title.",
    mark: "Nothing here is guessed. Put \"(not known, counted as not done)\" in the name when that happened. Say that it's a planning aid, not legal advice.",
  },
  review: {
    questions: [
      have("a draft, meeting notes, a doc about the options or an email asking for the decision", "question, options[], risks[], facts[]", "the decision often hides near the end. Bring it to the top as a question."),
      q("What decision do you need, from whom and by when?", "Leaders read the question first, and may read nothing else.", "question, audience, decideBy, meeting", { need: true, guess: "Suggest it as one question with a clear answer." }),
      q("What are the options, with the good and bad of each? Include doing nothing if it's real.", "One option isn't a choice, and hidden downsides cost trust.", "options[] { id, name, pros, cons, impact, effort, risk }", { need: true, guess: `Suggest a downside for any option without one. ${RATE}` }),
      q("Which one do you recommend, and why?", "They want your view to react to.", "rec (the option's id), why", { need: true, guess: "Say which one their own ratings favor, and let them decide." }),
      q("What could go wrong with it, and what do you need from the room?", "It turns a meeting into a decision.", "risks[] { text, plan }, needs[] { text }", { guess: "Suggest one risk and one ask." }),
    ],
    optional: "context, facts[] { label, value } (real numbers only), door (two easy to undo, one hard to undo), out, title.",
    mark: "Put \"(guess)\" after the words it belongs to, in cons, plan or facts.",
  },
  decisions: {
    questions: [
      have("notes from the meeting, a chat thread or a doc where it was discussed", "items[]", "what was chosen, by whom, when and why, and the options that lost. Keep the reasons in their words."),
      q("What's the decision, who makes it, and is it made or still open?", "Six months from now, this is what people will ask.", "name, owner, status (proposed, decided or reversed), date", { need: true, guess: "Suggest a short name." }),
      q("What were the options?", "The ones you passed on explain the one you chose.", "options[] { id, name }", { need: true, guess: "Suggest doing nothing if they name only one." }),
      q("What mattered in choosing, and how much? Split 100 between them.", "It shows whether one thing decided it.", "criteria[] { id, name, w }", { need: true, guess: "Suggest three or four and a split." }),
      q("From 1 to 5, how does each option do on each of those?", "It shows how close the call is.", "options[].s, keyed by criterion id", { need: true, guess: RATE }),
      q("Which one was picked and why, and when will you check it was right?", "A date to look back is how you learn from it.", "chosen (the option's id), why, revisit", { guess: "Suggest a date one to three months out. Never fill in chosen or why for them." }),
    ],
    optional: "door (two easy to undo, one hard to undo), context, outcome (once known), title.",
    mark: "Put it in context, like \"Ratings are guesses\".",
  },

  // Plan
  stories: {
    questions: [
      have("a spec, a feature request, a design or notes about what to build", "items[]", "one story for each thing a person can do. Split anything with \"and\" in it."),
      q("Who is it for, what do they want to do, and why?", "The why lets the team find a simpler way.", "as, want, so", { need: true, guess: "Draft the stories and ask what's wrong or missing." }),
      q("How will you check each one works? Given a starting point, when they do something, then what happens?", "It settles \"done\" before anyone builds.", "ac[] { given, when, then }", { need: true, guess: "Draft one or two checks for each story, including one where something goes wrong." }),
      q("How big is each one in story points, and is it a must, should, could or won't?", "Anything over 8 points is worth splitting.", "pts, pri", { guess: "Suggest a priority. Leave pts out if the team hasn't sized it." }),
      q("Does any of them have to wait for something else?", "A hidden wait is what stalls a sprint.", "dep (blank if nothing)", { guess: "Suggest it if one story clearly needs another." }),
    ],
    optional: "title.",
    mark: "Put \"(drafted)\" at the end of want for a story you wrote.",
  },
  estimate: {
    questions: [
      have("a list of stories, or votes the team has already given", "people[], items[]", "one row per story, and each person's vote under their id."),
      q("Which stories are you sizing, and who votes?", "The people who'll do the work should size it.", "items[] { id, title }, people[] { id, name }", { need: true, guess: "Roles are fine in place of names." }),
      q("What did each person vote for each story? Use 0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100 or ? for unsure.", "Votes far apart mean people picture different work, so talk before you agree.", "items[].votes, keyed by person id", { need: true, noGuess: "Never vote for anyone. If nobody has voted, give them a short message that asks the team to vote on their own first." }),
      q("After talking, what size did you agree on?", "The agreed size goes to the backlog.", "final", { noGuess: "Leave it out until they've agreed." }),
    ],
    optional: "note, title.",
    mark: "Nothing here is guessed, so there's nothing to mark.",
  },
  backlog: {
    questions: [
      have("a backlog export or a list of tickets", "items[]", "keep their order. Map their labels to type and priority, and say how you mapped them."),
      q("What's on the list, in the order you'd do it?", "The order decides which sprint each one lands in.", "items[] { title, type Story, Bug, Tech debt, Spike or Improvement }", { need: true, guess: "Suggest the type from the title." }),
      q("How many points does the team finish in a sprint?", "It's where the list gets cut into sprints.", "velocity", { need: true, noGuess: "Ask for points finished in the last three sprints and use the average. If they don't track points, say the forecast needs them." }),
      q("How big is each one in points, and is it a must, should, could or won't?", "An item with no size can't be placed.", "pts, pri", { need: true, guess: "Suggest a priority. Suggest a size only by comparing with one they've sized, and mark it." }),
      q("Which ones at the top are clear enough to start?", "The next two sprints should be ready before anything else.", "ready (true or false), value (1 to 5)", { guess: "Use false when they're not sure." }),
    ],
    optional: "title.",
    mark: "Put \"(size is a guess)\" after the title.",
    leaveOut: "items[].stId, even when a check lists it",
  },
  velocity: {
    questions: [
      have("a sprint report or a list of points finished per sprint", "sprints[]", "points planned and finished in each sprint, oldest first. Leave out a sprint that isn't over."),
      q("How many points did the team finish in each recent sprint, and how many were planned?", "Three to six sprints give a pace you can trust.", "sprints[] { name, committed, done, added }", { need: true, noGuess: "Don't make up a sprint. With fewer than three, say the forecast is rough." }),
      q("How many points are left before the release?", "Work left divided by pace gives the date.", "remaining", { need: true, noGuess: "Ask for a rough total. If some of it isn't sized, ask how many items and suggest an average from their finished ones, marked as a guess." }),
      q("How long is a sprint, and when does the next one start?", "It turns sprints into dates.", "weeks, start", { need: true, guess: "Suggest two weeks if they're not sure, and ask for the date." }),
    ],
    optional: "window: how many recent sprints to average (3 if they don't say; tell them). title.",
    mark: "Put it in the title, like \"Relaunch forecast (points left are a guess)\".",
  },
  deps: {
    questions: [
      have("a project plan, a ticket list or notes about what's blocked", "nodes[], edges[]", "words like \"after\", \"needs\", \"waiting for\" and \"blocked by\" each make one edge."),
      q("What are the pieces of work, and which team does each?", "Work across teams is where waits hide.", "nodes[] { id, title, team }", { need: true, guess: "Suggest short names." }),
      q("What has to finish before each one can start?", "It finds the longest chain, and that sets your date.", "edges[] { from: the one that finishes first, to: the one that waits }", { need: true, guess: "Suggest the order and ask what's wrong." }),
      q("Does anything depend on another company or team? When is it due, and who's on it?", "Outside work with no date is the biggest risk to the plan.", "ext (true), when, roam (Owned, Accepted, Mitigated, Resolved or blank)", { guess: "Leave when blank if there's no date. That's worth knowing." }),
    ],
    optional: "title.",
    mark: "Put \"(order is a guess)\" after the title of the one that waits.",
  },
  sprint: {
    questions: [
      have("a backlog, a ticket list or last sprint's results", "backlog.items[], backlog.velocity", "items in order with sizes, and the points finished last time."),
      q("Who's on the team, how many working days is the sprint, and who's off when?", "Days off shrink what you can promise.", "team[] { role, off }, len", { need: true, guess: "Use 10 days for two weeks. Roles are fine in place of names." }),
      q("How many points does the team usually finish?", "Last time's result beats a hopeful plan.", "backlog.velocity", { need: true, noGuess: "Ask for the last two or three sprints and average them. Don't make it up." }),
      q("What's on the list, in order, with a size for each? Which ones are ready to start?", "Unready work is what gets carried over.", "backlog.items[] { id, title, type (Story, Bug, Tech debt, Spike or Improvement), pts, pri (Must, Should, Could or Won't), ready }", { need: true, guess: "Suggest type and priority. Suggest a size only by comparing with one they've sized, and mark it." }),
      q("What should be true at the end of the sprint?", "One goal helps the team drop the right thing when it gets tight.", "goal", { guess: "Suggest one from the top items." }),
    ],
    optional: "picked: ids to commit; leave it out to fill from the top. burn: points left at each stand-up, only once the sprint has started; otherwise an empty list. title.",
    mark: "Put \"(size is a guess)\" after the item's title.",
  },
  agents: {
    questions: [
      have("a description of your AI agents, a workflow, a policy or an org chart", "roles[], crews[]", "what each agent does, what it can touch and who is named as responsible."),
      q("What does each AI agent or group of agents do?", "Controls fit a job, not \"AI\" in general.", "crews[] { name, job }", { need: true, guess: "Suggest a short name for each job." }),
      q("How far does each go on its own: it drafts, it acts after someone approves, or it acts alone within limits? And what data does it touch?", "The more it can do alone, the more it needs around it.", "auto (draft, review or act), data (public, internal, customer or restricted)", { need: true, guess: "Pick the more careful one when unsure." }),
      q("Can it send things outside the team, change live systems, spend money or start other agents?", "Those four powers are what make a mistake expensive.", "publish, prod, spend, spawn (true or false)", { need: true, noGuess: "Ask about each. A power you leave out counts as no, so if nobody knows, say so with the answer." }),
      q("Who directs each one, who approves its work, who sets its limits, and who hears when it's stuck?", "A named person for each is what the check looks for.", "roles[] { id, name }, then dir, app, lim, esc (a role's id)", { need: true, guess: "Suggest roles, with a different person approving than directing." }),
      q("What does a person check before its work goes out, and does it log what it assumed and stop when unsure?", "It's how you find out what went wrong, and why.", "gate, log, handback, screen (true if it removes personal details first)", { need: true, guess: "Draft the gate as one sentence. Ask about the rest." }),
    ],
    optional: "reach, roles[].about, judge (an automated reviewer), hitl (when to ask a person), title.",
    mark: "Put \"(suggested)\" at the end of gate or after the role's name.",
    gap: "Leave a role blank if nobody has it yet. The check lists it.",
  },
  evals: {
    questions: [
      have("test results, example questions with good answers, or complaints about the AI's answers", "criteria[], cases[]", "each example is a case; each kind of mistake suggests something to measure. Leave out customers' details."),
      q("What does the AI feature do, and what must it get right or never do?", "Those are the bars it has to clear.", "criteria[] { id, name, kind cases }", { need: true, guess: "Suggest three or four, including one thing it must never do." }),
      q("What pass rate would you accept for each, and how much does each matter from 1 to 5?", "Setting the bar before the results keeps it honest.", "bar (percent), weight", { need: true, guess: "Suggest a bar: 90 or more where a mistake costs money or trust." }),
      q("What have you tested: what went in, what should have come out, and did it pass?", "The call to ship or hold comes only from these.", "cases[] { critId, input, expect, result pass, fail or untested }", { need: true, noGuess: "Never mark a case as passed without their result. Offer to draft cases as untested." }),
      q("Which of them should block launch if they fail even once?", "Some mistakes can't be averaged away.", "critical (true or false)", { guess: "Suggest the ones that hurt someone, leak data or lose money." }),
      q("How many kinds of request will it get, and how risky is a mistake: low, medium or high?", "It sizes the test set you need.", "golden { intents, risk, method exact_match, llm_as_judge or hybrid }", { guess: "Suggest risk from what a mistake costs, and hybrid for method." }),
    ],
    optional: "criteria of kind lower or higher with target and actual, for speed or cost. minN, the tests each bar needs: send 5 if they don't say, and tell them. title.",
    mark: "Put \"(bar is a guess)\" after the criterion's name, even once they've agreed to it, and \"Drafted\" in a case's note.",
  },
  aitrust: {
    questions: [
      have("a screenshot, a link or a description of the AI screen", "items[]", "answer the six yes or no questions from what's on the screen, and say which ones you couldn't see."),
      q("Which screen is it, and what does the AI do there?", "One screen at a time gives you a list you can act on.", "name", { need: true, guess: "Suggest a short name." }),
      q("Does it say the answer came from AI, show where it came from, and say when it isn't sure?", "People trust it too much or too little without these.", "discloses_ai_generation, shows_source_citations, displays_confidence_or_uncertainty (1 yes, 0 no)", { need: true, noGuess: "Ask them to look at the screen. Leave out an answer they don't know." }),
      q("Can people fix or undo what it did in one step, say whether it helped, and get another way when it can't?", "A mistake that's easy to fix costs far less trust.", "has_one_click_edit_or_undo, captures_thumbs_up_down_feedback, has_graceful_fallback_ui (1 yes, 0 no)", { need: true, noGuess: "Ask them to look at the screen. Leave out an answer they don't know." }),
    ],
    optional: "settings, title.",
    mark: "Nothing here is guessed, so there's nothing to mark.",
  },
  launch: {
    questions: [
      have("a launch plan, a checklist or a project tracker", "items[], stages[]", "each task with its owner, date and status. \"Almost\" and \"waiting\" are doing, not done."),
      q("What are you launching, and on what day?", "Every date on the list is checked against it.", "title, launch", { need: true, noGuess: "Ask for the date. If there's none yet, a target date from them is fine." }),
      q("What has to be ready, who owns each thing, and is it to do, in progress or done?", "An item with no owner is the one that slips.", "items[] { name, area (Product, Quality, Support, Marketing, Legal and privacy, Operations or Measurement), owner, due, status todo, doing, done or na }", { need: true, guess: "Suggest items they may have missed: support, privacy, a way to undo, how you'll measure it. Never mark one done for them." }),
      q("Which of those would stop the launch if they weren't done?", "The go or no-go call comes from these.", "blocker (true or false)", { need: true, guess: "Suggest them and ask." }),
      q("Will you roll it out in steps? What share of people at each step, and what would make you stop?", "A small first step keeps a bad day small.", "stages[] { name, share, start, stop }", { guess: "Suggest 5, 25 and 100 percent, with one clear reason to stop." }),
    ],
    optional: "note on an item.",
    mark: "Put \"(suggested)\" in the item's note, or after the step's name.",
    leaveOut: "items[].riskId unless they've run the risk matrix",
  },

  // Measure
  northstar: {
    questions: [
      have("a metrics dashboard, a goals doc or a list of what you measure", "kpi.metrics[]", "each number with today's value, the target and the dates. Point out the one closest to customers getting value."),
      q("What's the one number that shows customers getting value from you?", "Revenue shows what you got. This shows what they got.", "a row in kpi.metrics[] { id, name }, and its id in nsId; why", { need: true, guess: "Suggest one or two that count something customers finished." }),
      q("Where is it now, where did it start, and where should it be by when?", "It shows whether you're on pace.", "that row's baseline, current, target, start, due, dir (up or down)", { need: true, noGuess: "Don't make up a value. If they don't track it yet, leave the numbers out and say it's the first thing to measure." }),
      q("Which three to five things can your team move that push that number up, and how strongly does each push it, from 1 to 5?", "You can't move the big number directly.", "inputs[] { name, kind Breadth, Depth, Frequency or Efficiency, weight 1 to 5 }", { need: true, guess: `Suggest them, set kind yourself. ${RATE}` }),
      q("Do you measure any of those today? What are the numbers?", "An input nobody measures can't tell you anything.", "more rows in kpi.metrics[], and the row's id in that input's kpiId", { noGuess: "Leave kpiId blank for one they don't measure." }),
    ],
    optional: "title.",
    mark: "Put \"(suggested)\" after the input's name.",
  },
  okr: {
    questions: [
      have("last quarter's goals, a strategy page or a list of projects", "objectives[]", "a project is a task, not a result. Ask what it should change and use that."),
      q("What period is this for, and what one to three things do you want to be true at the end?", "Fewer goals get more done.", "start, end, objectives[].text", { need: true, guess: "Suggest wording that says what changes, not what you'll do." }),
      q("How would you see each one in numbers? Give two to four for each: where it is now and where it should be.", "A number settles whether you got there.", "krs[] { name, unit, baseline, target }", { need: true, noGuess: "You can suggest what to measure and a target, marked as a guess. Never make up today's number; leave baseline out until they have it. If the period hasn't started, today's number is both baseline and current." }),
      q("Where is each number now?", "It shows progress against how much time has gone.", "current (the same as baseline when the period hasn't started)", { need: true, noGuess: "Ask for it." }),
      q("From 1 to 10, how confident are you of reaching each, and who owns it?", "A 5 is a good stretch. All 10s mean the goals are too safe.", "conf, owner", { need: true, guess: "Suggest 5 for a new stretch goal." }),
    ],
    optional: "title.",
    mark: "Put \"(target is a guess)\" after the key result's name.",
  },
  funnel: {
    questions: [
      have("an analytics export or a report with counts for each step", "stages[]", "match their steps to the five stages in order and say how you matched them. Use counts of people, not visits, when both are there."),
      q("What counts as each stage for you: finding you, getting a first taste, coming back, paying, and telling others?", "Everyone has to count the same thing.", "stages[].def, exactly five rows in that order", { need: true, guess: "Suggest a plain definition for each." }),
      q("How many people reached each stage, and in what period?", "The biggest drop is where to look first.", "stages[].now, period", { need: true, noGuess: "Don't make up a count. Leave out a stage they don't track." }),
      q("What were the counts in the period before?", "It shows whether the leak is new.", "stages[].last, prev", { noGuess: "Leave it out if they don't have it." }),
      q("Do you have a target for any step?", "It turns a number into good or bad.", "stages[].target (percent of the stage before)", { guess: "Leave it out unless they have one." }),
    ],
    optional: "title.",
    mark: "Put \"(rough count)\" after the stage's definition.",
  },
  experiments: {
    questions: [
      have("a test plan, results from a test or numbers from your analytics", "items[]", "for a finished test: visitors and conversions on each side, and the dates. For a new one: today's rate and daily visitors."),
      q("What will you change, for whom, and what do you expect to happen?", "Writing it down first stops you from finding a win that isn't there.", "name, change, who, result", { need: true, guess: "Draft it as one sentence and let them fix it." }),
      q("Which number decides it, and what's the rate today, in percent?", "One number, picked before you start.", "metric, baseline", { need: true, noGuess: "Suggest which number to use, but ask for today's rate." }),
      q("What's the smallest improvement worth having, and how many visitors a day would see the test?", "Small improvements need far more people, so this sets how long it runs.", "mde (percent of today's rate, so 20 means 5% to 6%), traffic (a day, both versions)", { need: true, guess: "Suggest 10 to 20 for mde. Ask for traffic." }),
      q("Has it started? If it has, how many people saw each version, and how many did it?", "It won't call a winner until enough people have seen it.", "status (planned, running or done), start, nA, cA (now), nB, cB (new)", { noGuess: "Never make up results. Leave them out for a planned test." }),
    ],
    optional: "conf (95) and power (80): use these if they don't say, and tell them. title.",
    mark: "Put \"(smallest lift is a guess)\" after the name.",
  },
  kpi: {
    questions: [
      have("a dashboard, a spreadsheet or last week's report with your numbers", "metrics[]", "each number with its unit, its value at the start, now, and past readings oldest first."),
      q("Which numbers do you track, and is up or down good for each?", "Three to seven is plenty to act on.", "metrics[] { name, unit, dir up or down }", { need: true, guess: "Set the direction yourself when it's obvious." }),
      q("Where did each start, where is it now, and what's the target?", "It shows how far you've come.", "baseline, current, target", { need: true, noGuess: "Don't make up a value. Leave out a number they don't have, and leave the metric out if it has no current value." }),
      q("When did you start counting, and when should you reach the target?", "On pace means comparing progress with time gone.", "start, due", { need: true, guess: "Suggest the quarter's start and end." }),
      q("Who owns each, and which one matters most?", "A number with an owner gets fixed.", "owner, north (true on one), weight (1 to 5)", { guess: "Leave owner blank if nobody has it. Suggest weights." }),
    ],
    optional: "history, source, usage { period, floor, rows of [date, feature, count] } when they want to see which features people use. title.",
    mark: "Put \"Guess\" in source and say which number.",
  },
  drift: {
    questions: [
      have("test results or monitoring numbers from launch and from now", "items[]", "match each number from launch with the same one today. Turn percents into fractions: 92% is 0.92."),
      q("Which AI feature is it, and what share of its tests passed at launch and now?", "A drop on the same tests is the clearest sign.", "name, baseline_eval_pass_rate, current_eval_pass_rate (0 to 1)", { need: true, noGuess: "Don't make up a rate. If nobody has run the tests again, leave now out and say that's the first step." }),
      q("How often did it give up or hand off at launch, and how often now?", "People feel this before the tests show it.", "baseline_fallback_rate, current_fallback_rate (0 to 1)", { need: true, noGuess: "Leave out what they don't have." }),
      q("How often did people change or reject its answers at launch, and how often now?", "It's the users' own score.", "baseline_override_rate, user_override_or_downvote_rate (0 to 1)", { need: true, noGuess: "Leave out what they don't have." }),
      q("How long do the slowest answers take now, and what's your limit?", "Slow can hurt as much as wrong.", "p95_latency_ms, target_latency_ms (1,000 is a second)", { guess: "Suggest a limit only if they have none, and mark it." }),
    ],
    optional: "settings, title.",
    mark: "Put it in the name, like \"Reply drafts (speed limit is a guess)\".",
  },
  update: {
    questions: [
      have("last month's update, a metrics report, project notes or a list of what shipped", "any of the fields below", "what changed since last time. Leave out anything marked private, and ask before you include a customer's name."),
      q("Who is it for, which period does it cover, and is it on track, at risk or off track overall?", "Investors and your own team need different updates.", "audience (Investors, Leadership, Board, Team or Customers), period, overall", { need: true, noGuess: "Ask for the status. It's their call." }),
      q("If they read one sentence, what should it be?", "Many will read only that.", "headline", { need: true, guess: "Draft it from their biggest win or problem." }),
      q("What went well, and what didn't?", "Bad news they hear from you builds trust.", "wins[] { text }, misses[] { text }", { need: true, noGuess: "Don't make up a win or hide a miss they mentioned." }),
      q("Which numbers matter, this period and last?", "The change says more than the number.", "metrics[] { name, unit, dir, prev, current, target }", { noGuess: "Real numbers only. Leave out what they don't have." }),
      q("What's at risk, what needs deciding, and what do you want from the reader?", "A clear ask is the part people act on.", "risks[] { text, level, plan }, decisions[] { text, by, due } for what the reader has to decide, asks[] { text, who } for other help (put the date in text), next[] { text }", { guess: "Suggest one ask from what they've said." }),
    ],
    optional: "sender, title.",
    mark: "Take guesses out of an update other people will read, or put \"(estimate)\" after the number.",
  },
  survey: {
    questions: [
      have("a draft survey or answers you've already collected", "questions[], responses[]", "one row per person, with answers under each question's id. Use the kind of person in who, never a name or an email."),
      q("Who are you asking, and what do you want to learn?", "One goal keeps it short enough to finish.", "audience (Investors, Advisors, Leadership, Customers or Team), goal", { need: true, guess: "Suggest the goal as one sentence." }),
      q("Which questions do you want to ask?", "Eight or fewer, each about one thing.", "questions[] { id, type nps, scale, choice or open, text, options }", { need: true, guess: "Draft four or five: one score, one rating, one open question. Point out any that lead people to an answer." }),
      q("What answers have you got so far, and how many people did you ask?", "Scores and themes come only from real answers.", "responses[] { who, a }, sent", { noGuess: "Never make up an answer. With none yet, send an empty list and use it to check the questions." }),
      q("Which topics do you expect people to bring up?", "It groups the written answers.", "themes[] { name, words }", { guess: "Suggest three or four, with the words people would use." }),
    ],
    optional: "title.",
    mark: "Put \"(suggested)\" after a theme's name.",
  },
  timeaudit: {
    questions: [
      have("your calendar for a normal week, a time log or a list of what you did", "items[]", "add up hours by kind of work. Leave out private events and the names of people in meetings."),
      q("What do you do in a normal week, and about how many hours does each take?", "Rough hours are enough to see the pattern.", "items[] { name, hours }, week (total hours)", { need: true, guess: "Suggest hours for what they name and check they add up to their week." }),
      q("What eats time without being on the calendar, like interruptions or switching between things?", "It's often a day a week.", "lost[] { name, hours }", { guess: "Suggest one or two, marked as a guess." }),
      q("What mix would you like between admin, building and delivery, strategy, and time with customers? Split 100.", "Your week only looks wrong next to the one you want.", "target { admin, delivery, strategy, discovery (time with customers) }", { need: true, guess: "Suggest 15, 40, 20 and 25 and let them change it." }),
      q("Which of these could AI do, or draft for you to check?", "It adds up the hours you could get back.", "items[].ai (auto, assist or none)", { guess: "Suggest it for each and tell them it's your guess. Anything about people's jobs or pay is none. Admin work left blank counts as assist." }),
    ],
    optional: "items[].kind (admin, delivery, strategy or discovery): set it yourself and show them. title.",
    mark: "Put \"(rough)\" after the name.",
  },
  retro: {
    questions: [
      have("notes from the retro, sticky notes, a chat thread or the sprint's numbers", "notes[], actions[]", "sort each note into its column and count votes. Leave out who said what."),
      q("Which sprint or project is it, and how many points were planned and finished?", "The plan against the result sets the scene without blame.", "title, date, committed, done", { need: true, guess: "Leave the points out if they don't use them." }),
      q("What went well, what didn't, and what would you try next?", "Good things are worth keeping on purpose.", "format \"wwi\", notes[] { col 0 well, 1 didn't, 2 try next, text }", { need: true, noGuess: "Use only what the team said. Reword blame into what happened." }),
      q("How many votes did each note get?", "Votes pick the one or two things to fix.", "votes", { noGuess: "Leave it out if nobody voted, and ask which two matter most." }),
      q("How did people feel about it, from 1 to 5? Tell me how many picked each number.", "A tired team shows up here before it shows in the work.", "mood (five counts, from 1 to 5)", { noGuess: "Use five zeros if nobody was asked." }),
      q("What will you change, who owns it, and by when?", "Two or three actions with an owner beat ten without.", "actions[] { text, owner, due, prev, done }", { need: true, guess: "Suggest up to three from the top notes. Ask who owns each." }),
    ],
    optional: "format ssc (start, stop, continue) or 4l (liked, learned, lacked, longed for), prevMood, ai (time saved by AI agents).",
    mark: "Put \"(suggested)\" at the end of the action.",
  },
};
