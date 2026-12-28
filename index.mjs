// Runs the PM toolkit's MCP server on its own: POST /mcp (Streamable HTTP, JSON responses), GET /healthz.
// PORT sets the port (default 3000).
import http from "node:http";
import { makeMcp } from "./mcp/server.mjs";

const mcp = makeMcp(new URL("./data", import.meta.url).pathname);
const port = Number(process.env.PORT) || 3000;

http.createServer((req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  if (p === "/mcp") return mcp(req, res);
  if (p === "/healthz") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("ok\n"); }
  res.writeHead(404, { "content-type": "text/plain" }); res.end("Not found. The MCP server is at /mcp.\n");
}).listen(port, () => console.log(`PM toolkit MCP server on http://localhost:${port}/mcp`));
