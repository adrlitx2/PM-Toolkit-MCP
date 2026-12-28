// Bundles every tool's report code into mcp/reports.bundle.mjs so the server can draw the same reports
// and charts as the site's exports. The site's interface code (React, motion) is stubbed: only the report functions are used.
// Run with Bun: bun scripts/build-reports.mjs
const stub = `const P = new Proxy(function () {}, { get: (t, k) => (k === "__esModule" ? false : P), apply: () => P });
export default P; export const useState = P, useMemo = P, useRef = P, useEffect = P, useCallback = P, createElement = P, Fragment = P;
export const motion = P, AnimatePresence = P, LayoutGroup = P, MotionConfig = P, createRoot = P, jsx = P, jsxs = P, jsxDEV = P;
export const TKEY = "", validT = P, SAMPLE = P, analyze = P;`;
// A few tools' pages can pull numbers from a saved agent team. That builder isn't part of this repo, and the
// reports don't use it, so its module is stubbed along with the interface code.
const UI = /^(react|react-dom|react-dom\/client|react\/jsx-runtime|react\/jsx-dev-runtime|motion\/react|\.\/lib\/agentteam-model\.js)$/;
const r = await Bun.build({
  entrypoints: [new URL("../mcp/reports-entry.js", import.meta.url).pathname],
  outdir: new URL("../mcp", import.meta.url).pathname, naming: "reports.bundle.mjs", target: "node", format: "esm", minify: true,
  plugins: [{ name: "stub-ui", setup(b) {
    b.onResolve({ filter: UI }, (a) => ({ path: a.path, namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: stub, loader: "js" }));
  } }],
});
if (!r.success) { console.error(r.logs); process.exit(1); }
console.log("ok", r.outputs.map((o) => o.path.split("/").pop() + " " + o.size).join(", "));
