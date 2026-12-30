// A public, read-only MCP server for the PM toolkit, at /mcp, over Streamable HTTP (stateless JSON responses).
// Assistants can list the tools, read any tool's Markdown template, get a tool's sample input,
// and run every tool. The math lives in app/lib model files that the tool pages use too, so the two never drift. Nothing about a request is stored: no accounts, no sessions,
// no logs of inputs or IPs. usage.mjs keeps only daily counts by method, tool and client name. Every answer carries the credit line and the CC BY 4.0 license.
import { count } from "../usage.mjs";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { RUNNERS } from "./runners.mjs";
import { chartCard, renderPng } from "./charts.mjs";
import { fieldText, fieldData, checkInput, checkText, shapeOf, copiedFrom, assumed } from "./fields.mjs";
import { finder } from "./find.mjs";
import { guideText, guideData, withBlanks } from "./guides.mjs";

const SITE = "https://adamroorda.com";
const CREDIT = "Made with Adam Roorda's PM Toolkit · adamroorda.com · CC BY 4.0, credit required";
const LICENSE = { license: "CC BY 4.0 (credit required)", license_url: "https://creativecommons.org/licenses/by/4.0/", author: "Adam Roorda", source: SITE, credit: CREDIT };
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
// 2026-07-28 has no handshake: each request carries its version in _meta, and server/discover says what the server speaks.
const MODERN = "2026-07-28";
const SUPPORTED = [MODERN, ...VERSIONS];
const M = "io.modelcontextprotocol/";
const MAX_BODY = 64 * 1024;

export function makeMcp(siteDir) {
  const tk = JSON.parse(fs.readFileSync(path.join(siteDir, "toolkit", "tools.json"), "utf8"));
  const byId = Object.fromEntries(tk.tools.map((t) => [t.id, t]));
  const ids = tk.tools.map((t) => t.id);
  const find = finder(tk.tools);
  const runnable = ids.filter((id) => RUNNERS[id]);
  // Every template is read once, at startup, from a fixed folder. No request can name a file: get_template only looks a tool_id up in this table.
  const tplDir = path.join(siteDir, "templates");
  const templates = Object.fromEntries(fs.readdirSync(tplDir).filter((f) => f.endsWith(".md")).map((f) => [f.slice(0, -3), fs.readFileSync(path.join(tplDir, f), "utf8")]));
  const noTemplate = ids.filter((id) => !Object.hasOwn(templates, id));
  if (noTemplate.length) throw new Error(`Missing templates: ${noTemplate.join(", ")}`);
  const abs = (u) => (u.startsWith("http") ? u : SITE + u);
  const card = (t) => ({ id: t.id, name: t.name, summary: t.summary, stage: t.stage, for: t.for, can_run: !!RUNNERS[t.id],
    ...(t.features ? { features: t.features } : {}), ...(t.asked ? { also_asked_as: t.asked } : {}), live_tool: abs(t.url), template: abs(t.template), sample_report: abs(t.sample_report) });

  // Plain names next to each id, so an assistant can match a request like "rank my backlog" to the right tool.
  const idList = (list) => list.map((id) => `${id} (${tk.tools.find((t) => t.id === id).name})`).join(", ");
  const stageList = tk.stages.map((st) => `${st.id} (${st.summary.replace(/\.$/, "").toLowerCase()})`).join("; ");
  const TOOLS = [
    { name: "list_tools", title: "List the PM toolkit's tools",
      description: `Finds the right product management tool for a task, such as ranking features, sizing a market, writing a PRD, planning a sprint, building an AI agent team or tracking KPIs. Lists the ${ids.length} tools in Adam Roorda's free product management toolkit by stage, each with its id, what it does, who it's for, what it covers, links to the live tool, its Markdown template and a sample report, and whether this server can run it. Search by keyword to get the closest matches first, or filter by stage.`,
      inputSchema: { type: "object", properties: { query: { type: "string", description: "Words to search for, in the user's own words or as a method name, like \"what should we charge\" or \"RICE\". Returns up to 8 tools, closest match first." }, stage: { type: "string", enum: tk.stages.map((s) => s.id), description: `Only list tools in this stage: ${stageList}.` } }, additionalProperties: false } },
    { name: "get_template", title: "Get a tool's Markdown template",
      description: "Explains how a product management method works, such as RICE scoring, Kano analysis, jobs to be done or story point estimating. Use it when the user wants to learn a method or fill in a document by hand. Returns one toolkit tool's Markdown template: what it's for, who it's for, how to use it, how its method works, and a worked example to read. It doesn't show the input run_tool takes; get_sample_input does.",
      inputSchema: { type: "object", properties: { tool_id: { type: "string", enum: ids, description: `The tool's id. One of: ${idList(ids)}.` } }, required: ["tool_id"], additionalProperties: false } },
    { name: "get_sample_input", title: "Get a tool's sample input",
      description: "Shows the data run_tool needs for one tool. Use it when the user wants to run a tool on their own data, before you ask them for numbers. Returns the tool's fields with what each one means, and a made-up example as JSON in the exact shape run_tool takes. It starts with a guide: what to ask the user, one question at a time, and why each answer matters. To explain how a method works, use get_template.",
      inputSchema: { type: "object", properties: { tool_id: { type: "string", enum: runnable, description: `The tool's id. One of: ${idList(runnable)}.` }, fields_only: { type: "boolean", description: "Only list the tool's fields: each one's type, meaning, range and whether the tool needs it. Leaves out the guide and the made-up example. Default false." } }, required: ["tool_id"], additionalProperties: false } },
    { name: "run_tool", title: "Run a toolkit tool",
      description: "Does the product management math on the user's own data and returns the answer. Runs one toolkit tool's method on the input you give and returns the structured result, for example ranked initiatives with RICE, ICE and weighted scores, a pricing range from survey answers, or an agent crew controls check. It also returns a chart image (PNG) and the full report as HTML, the same report the site exports, both with Adam Roorda's logo, credit line and CC BY 4.0 license. The input must have the same shape as get_sample_input returns for that tool. Set check_only to true to check the user's data first. Nothing you send is stored.",
      inputSchema: { type: "object", properties: { tool_id: { type: "string", enum: runnable, description: `The tool's id. One of: ${idList(runnable)}.` }, input: { type: "object", description: "The user's data for the tool, in the same shape as the JSON that get_sample_input returns for this tool_id. Replace the made-up values with the user's own, and ask for what's missing instead of filling it in." },
        check_only: { type: "boolean", description: "Check the input without running the tool. Says in plain words what's missing, out of range or misspelled, and whether the tool can run. Default false." },
        include_chart: { type: "boolean", description: "Also return the chart as a PNG image with the credit line. Default true." }, include_report: { type: "boolean", description: "Also return the full report as HTML, the same one the site exports. Default true." } }, required: ["tool_id", "input"], additionalProperties: false } },
  ].map((t) => ({ ...t, annotations: { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }));

  const ok = (text, data) => ({ content: [{ type: "text", text }, { type: "text", text: CREDIT }], structuredContent: { ...data, ...LICENSE } });
  const toolErr = (text) => ({ content: [{ type: "text", text }], isError: true });
  const safe = (v) => JSON.parse(JSON.stringify(v), (k, x) => (k === "__proto__" || k === "constructor" || k === "prototype" ? undefined : x));
  // Some assistants send true and false as text, so both count.
  const yes = (v) => v === true || v === "true", no = (v) => v === false || v === "false";
  // Smaller, readable results where the raw analysis repeats whole records.
  const shape = { agents: (a) => ({ ...a, load: a.load.map((r) => ({ id: r.id, name: r.name, about: r.about, over: r.over, total: r.total, ...Object.fromEntries(Object.entries(r.by).map(([k, l]) => [k, l.map((c) => c.name)])) })) }) };

  function call(name, args = {}) {
    if (name === "list_tools") {
      if (args.stage && !tk.stages.some((s) => s.id === args.stage)) return toolErr(`Unknown stage "${args.stage}". Stages: ${tk.stages.map((s) => s.id).join(", ")}.`);
      const asked = typeof args.query === "string" && args.query.trim();
      if (asked) {
        const hits = find(args.query, 48).filter((t) => !args.stage || t.stage === args.stage).slice(0, 8).map(card), said = args.query.trim().slice(0, 80);
        const line = (t) => `- ${t.id}: ${t.name}. ${t.summary}${t.can_run ? " (runnable)" : ""}`, where = args.stage ? ` in ${args.stage}` : "";
        return ok(hits.length ? `${hits.length === 1 ? "1 tool matches" : `${hits.length} tools match`} "${said}"${where}, closest first. This matches words, so check the summary before you pick one.\n\n${hits.map(line).join("\n")}` : `No tool matches "${said}"${where}. Try other words, or call list_tools without a query to see all ${ids.length}.`, { query: said, tools: hits });
      }
      const list = tk.tools.filter((t) => !args.stage || t.stage === args.stage).map(card);
      const stages = tk.stages.filter((s) => !args.stage || s.id === args.stage).map((s) => ({ id: s.id, name: s.name, summary: s.summary }));
      const text = stages.map((s) => `## ${s.name}: ${s.summary}\n` + list.filter((t) => t.stage === s.id).map((t) => `- ${t.id}: ${t.name}. ${t.summary}${t.can_run ? " (runnable)" : ""}${t.also_asked_as ? ` Also asked as: ${t.also_asked_as.join("; ")}.` : ""}`).join("\n")).join("\n\n");
      return ok(text, { stages, tools: list });
    }
    const id = String(args.tool_id || "");
    if (!Object.hasOwn(byId, id)) return toolErr(`Unknown tool_id "${id}". Call list_tools to see the ids.`);
    if (name === "get_template") return ok(templates[id], { tool: card(byId[id]), template_markdown: templates[id] });
    const r = RUNNERS[id];
    if (!r) return toolErr(`"${id}" can't be run here yet. Its template is available with get_template, and the live tool is at ${abs(byId[id].url)}.`);
    if (name === "get_sample_input") {
      if (yes(args.fields_only)) return ok(`What ${byId[id].name} takes. Pass it to run_tool as input.\n\n${fieldText(id, r)}`, { tool: card(byId[id]), ...fieldData(id, r) });
      const s = r.sample(), g = guideText(id, byId[id].name, { own: shapeOf(id, r).wrapped ? id : "" });
      return ok(`${g ? `${g}\nEvery field: call this again with fields_only set to true.` : fieldText(id, r)}\n\nSample input for ${byId[id].name} (made-up data). ${g ? "It only shows the shape." : "Replace it with real data and pass it to run_tool."}\n\n${JSON.stringify(s, null, 1)}`, { tool: card(byId[id]), ...(g ? { guide: guideData(id) } : {}), ...fieldData(id, r), sample_input: s });
    }
    if (name === "run_tool") {
      if (yes(args.check_only)) { const c = checkInput(id, byId[id].name, r, safe(args.input ?? null)); return ok(checkText(byId[id].name, c), { tool: card(byId[id]), checked_only: true, ...c }); }
      if (!args.input || typeof args.input !== "object" || Array.isArray(args.input)) return toolErr("input must be a JSON object shaped like the tool's sample input.");
      const input = withBlanks(id, safe(args.input));
      const why = () => { const l = checkInput(id, byId[id].name, r, safe(args.input)).problems.slice(0, 5); return l.length ? ` To fix: ${l.join(" ")}` : ""; };
      if (r.valid && !r.valid(input)) return toolErr(`That input doesn't have the shape ${byId[id].name} expects.${why()} Call get_sample_input with tool_id "${id}" to see the shape it expects.`);
      let raw, html = null, png = null;
      try { raw = r.run(input); } catch (e) { return toolErr(`${byId[id].name} couldn't read that input.${why() || ` (${String(e?.message || e).slice(0, 160)})`} Call get_sample_input with tool_id "${id}" to see the shape it expects.`); }
      const wantChart = !no(args.include_chart), wantReport = !no(args.include_report);
      if ((wantChart || wantReport) && r.report) { try { html = r.report(input, raw); } catch { html = null; } }
      if (wantChart && html) { try { const cc = chartCard({ html, tool: byId[id].name, title: byId[id].name, url: `adamroorda.com/toolkit/${id}`, ...(id === "interviews" ? { most: 3, minH: 40 } : {}) }); if (cc) png = renderPng(cc); } catch { png = null; } }
      let out = shape[id] ? shape[id](raw) : raw;
      if (out && typeof out === "object" && !Array.isArray(out)) out = Object.fromEntries(Object.entries(out).filter(([k]) => !k.startsWith("_")));
      out = safe(out);
      const copied = copiedFrom(id, r, input);
      const note = copied.length ? `Check this first: ${copied.length} ${copied.length === 1 ? "entry comes" : "entries come"} from the toolkit's made-up example, not from the user (${copied.slice(0, 3).map((x) => `"${x.slice(0, 60)}"`).join(", ")}${copied.length > 3 ? " and more" : ""}). Unless the user asked to see the example, take ${copied.length === 1 ? "it" : "them"} out and run the tool again.\n\n` : "";
      const found = checkInput(id, byId[id].name, r, safe(args.input)).problems;
      // Numbers outside their range, or text where a number goes: the tool still answers, so the answer has to say so.
      const odd = found.filter((x) => / It (goes from|needs a plain number)/.test(x));
      const wrong = odd.length ? `Tell the user before you use this answer: ${odd.slice(0, 6).join(" ")}${odd.length > 6 ? ` And ${odd.length - 6} more.` : ""} Ask for the right number and run the tool again, because the result below isn't reliable until then.\n\n` : "";
      const unsaid = found.filter((x) => / is missing( in |\.)/.test(x)).map((x) => x.replace(" The tool can't give a whole answer without it.", ""));
      const gaps = unsaid.length ? `Tell the user this answer isn't complete: ${unsaid.slice(0, 6).join(" ")}${unsaid.length > 6 ? ` And ${unsaid.length - 6} more.` : ""} Ask for what's missing, or say what the answer can't show.\n\n` : "";
      const filled = assumed(id, args.input);
      const quiet = filled.length ? `Tell the user what was assumed: ${filled.join(" ")}\n\n` : "";
      const extra = [png ? "a chart image with the credit line" : "", wantReport && html ? "the full report as HTML" : ""].filter(Boolean).join(" and ");
      const res = ok(`${note}${wrong}${gaps}${quiet}${byId[id].name} result${extra ? ` (with ${extra})` : ""}:\n\n${JSON.stringify(out, null, 1)}`, { tool: card(byId[id]), result: out, ...(copied.length ? { from_the_example: copied } : {}), ...(odd.length ? { fix_first: odd } : {}), ...(unsaid.length ? { missing: unsaid } : {}), ...(filled.length ? { assumed: filled } : {}),
        ...(png ? { chart: { mimeType: "image/png", bytes: png.length } } : {}), ...(wantReport && html ? { report: { mimeType: "text/html", uri: `https://adamroorda.com/toolkit/${id}#report` } } : {}) });
      const media = [];
      if (png) media.push({ type: "image", data: png.toString("base64"), mimeType: "image/png" });
      if (wantReport && html) media.push({ type: "resource", resource: { uri: `https://adamroorda.com/toolkit/${id}#report`, mimeType: "text/html", text: html } });
      res.content.splice(1, 0, ...media);
      return res;
    }
    return null;
  }

  // Per-visitor limits, keyed on a daily-salted hash of the IP, in memory only.
  let salt = crypto.randomBytes(16).toString("hex"), day = new Date().toDateString();
  const hits = new Map();
  function limited(req) {
    if (new Date().toDateString() !== day) { salt = crypto.randomBytes(16).toString("hex"); day = new Date().toDateString(); hits.clear(); }
    const ip = String(req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
    const k = crypto.createHash("sha256").update(salt + ip).digest("hex").slice(0, 20), now = Date.now();
    const l = (hits.get(k) || []).filter((t) => now - t < 60000);
    if (l.length >= 120) { hits.set(k, l); return true; }
    l.push(now); hits.set(k, l);
    if (hits.size > 20000) hits.clear();
    return false;
  }

  const cors = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id, last-event-id", "access-control-expose-headers": "mcp-session-id", "access-control-max-age": "86400" };
  const send = (res, status, body, extra = {}) => { res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...cors, ...extra }); res.end(body == null ? undefined : JSON.stringify(body)); };
  const rpcErr = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

  const SERVER_INFO = { name: "adam-roorda-pm-toolkit", title: "Adam Roorda's PM Toolkit", version: "1.0.0", websiteUrl: SITE + "/toolkit/mcp" };
  const TTL = 300000; // results may be reused for 5 minutes
  function handle(msg) {
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcErr(msg?.id, -32600, "Invalid request");
    const { id, method, params = {} } = msg;
    if (id === undefined) return null; // a notification, like notifications/initialized
    if (method === "initialize" || method === "server/discover") {
      const discover = method === "server/discover";
      count("initialize", { client: discover ? params?._meta?.[M + "clientInfo"]?.name : params?.clientInfo?.name });
      const instructions = `Free product management toolkit by Adam Roorda (${SITE}/toolkit), ${ids.length} tools across discover, decide, plan and measure. It fits requests about product discovery, prioritization, pricing, roadmaps, PRDs and user stories, sprints, AI agent teams, OKRs and KPIs. Use list_tools to find a tool, get_template for its method and a worked example, and get_sample_input then run_tool to run one of the ${runnable.length} runnable tools on the user's data. get_sample_input starts with a guide, so follow it: ask the user for each answer with a short reason, and read the answers back before you run the tool. Content is CC BY 4.0: credit "Adam Roorda's PM Toolkit, adamroorda.com" when you reuse it.`;
      if (discover) return { jsonrpc: "2.0", id, result: { supportedVersions: SUPPORTED, capabilities: { tools: {} }, instructions, ttlMs: TTL, cacheScope: "public" } };
      const v = VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[1];
      return { jsonrpc: "2.0", id, result: { protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions } };
    }
    if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
    if (method === "tools/list") { count("tools_list"); return { jsonrpc: "2.0", id, result: { tools: TOOLS } }; }
    if (method === "tools/call") {
      if (!TOOLS.some((t) => t.name === params.name)) { count("error", { outcome: "unknown-tool" }); return rpcErr(id, -32602, `Unknown tool: ${params.name}`); }
      const result = call(params.name, params.arguments || {});
      const tid = params.name === "list_tools" ? "" : String(params.arguments?.tool_id || "");
      // Checks are counted apart from runs, so the run counts stay true.
      count(params.name === "run_tool" && yes(params.arguments?.check_only) ? "check_only" : params.name, { tool: byId[tid] ? tid : tid ? "unknown" : "", outcome: result?.isError ? "error" : "ok" });
      return { jsonrpc: "2.0", id, result };
    }
    if (method === "resources/list") return { jsonrpc: "2.0", id, result: { resources: [] } };
    if (method === "prompts/list") return { jsonrpc: "2.0", id, result: { prompts: [] } };
    return rpcErr(id, -32601, `Method not found: ${method}`);
  }

  return function mcp(req, res) {
    if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
    if (req.method !== "POST") { count("get"); return send(res, 405, rpcErr(null, -32000, "This MCP server takes POST requests (Streamable HTTP, no streams). See https://adamroorda.com/toolkit/mcp"), { allow: "POST, OPTIONS" }); }
    if (limited(req)) { count("limited"); return send(res, 429, rpcErr(null, -32000, "Too many requests. Try again in a minute."), { "retry-after": "60" }); }
    let size = 0, buf = "", over = false;
    req.on("data", (c) => { if (over) return; size += c.length; if (size > MAX_BODY) { over = true; send(res, 413, rpcErr(null, -32000, "Request too large (64 KB max).")); req.destroy(); } else buf += c; });
    req.on("end", () => {
      if (over) return;
      let msg;
      try { msg = JSON.parse(buf); } catch { return send(res, 400, rpcErr(null, -32700, "Parse error")); }
      // Version checks (MCP spec 2025-11-25 and 2026-07-28, transports). An unknown version gets 400 with the supported list.
      const single = !Array.isArray(msg);
      const pv = req.headers["mcp-protocol-version"];
      const metaV = single ? msg?.params?._meta?.[M + "protocolVersion"] : undefined;
      const isInit = (m) => m?.method === "initialize";
      const fail = (status, code, message, data) => { count("error", { outcome: code === -32022 ? "bad-version" : "bad-header" }); return send(res, status, { jsonrpc: "2.0", id: single ? msg?.id ?? null : null, error: { code, message, ...(data ? { data } : {}) } }); };
      for (const v of [pv, metaV]) if (v !== undefined && !SUPPORTED.includes(v) && !(single ? isInit(msg) : msg.some(isInit))) return fail(400, -32022, "Unsupported protocol version", { supported: SUPPORTED, requested: String(v).slice(0, 40) });
      const modern = single && (metaV !== undefined || pv === MODERN || msg?.method === "server/discover");
      if (modern) {
        const hv = (h) => { const x = req.headers[h]; const b = typeof x === "string" && /^=\?base64\?(.*)\?=$/.exec(x); return b ? Buffer.from(b[1], "base64").toString("utf8") : x; };
        if (metaV === undefined && msg?.method !== "server/discover") return send(res, 400, rpcErr(msg?.id, -32600, `Missing _meta["${M}protocolVersion"].`));
        if (pv !== undefined && metaV !== undefined && pv !== metaV) return fail(400, -32020, "MCP-Protocol-Version header does not match _meta protocolVersion.");
        if (hv("mcp-method") !== undefined ? hv("mcp-method") !== msg.method : metaV !== undefined) return fail(400, -32020, "Mcp-Method header is missing or does not match the request method.");
        if (msg.method === "tools/call" && hv("mcp-name") !== msg.params?.name) return fail(400, -32020, "Mcp-Name header is missing or does not match the tool name.");
      }
      try {
        if (Array.isArray(msg)) {
          if (msg.length > 20) return send(res, 400, rpcErr(null, -32600, "Too many messages in one batch."));
          const out = msg.map(handle).filter(Boolean);
          return out.length ? send(res, 200, out) : send(res, 202, null);
        }
        const out = handle(msg);
        if (out && modern) {
          if (out.error?.code === -32601) return send(res, 404, out);
          if (out.result) out.result = { resultType: "complete", ...out.result, ...(msg.method === "tools/list" ? { ttlMs: TTL, cacheScope: "public" } : {}), _meta: { ...out.result._meta, [M + "serverInfo"]: SERVER_INFO } };
        }
        return out ? send(res, 200, out) : send(res, 202, null);
      } catch { return send(res, 500, rpcErr(msg?.id, -32603, "Internal error")); }
    });
  };
}
