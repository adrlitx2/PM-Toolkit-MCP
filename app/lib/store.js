// Shared, local-first storage for every toolkit tool. One localStorage key holds a slice per tool,
// so tools can read each other's data (the roadmap reads the studio's ranked list, and so on).
import { useEffect, useState } from "react";
import { AUTHOR, SITE, LICENSE, CREDIT_LINE } from "./credit.js";

export const KEY = "pmtk.v1";
export const uid = () => Math.random().toString(36).slice(2, 9);

// The first studio sample gave its rows random ids. Tools now link to the sample by stable ids (s1 to s6),
// so older saved data gets those ids back once, and every reference to the old ids in other tools follows.
const STABLE = { "Auto-import web form leads into the CRM": "s1", "Text customers a crew arrival window": "s2", "Instant quote from inventory photos": "s3",
  "Dispatcher drag-and-drop crew board": "s4", "Post-move review request": "s5", "B2B portal for property managers": "s6" };
function migrate(all) {
  const items = all?.prioritize?.items;
  if (!Array.isArray(items) || all._ids === 2) return all;
  const taken = new Set(items.map((i) => i.id)), swap = {};
  items.forEach((i) => { const want = STABLE[i.name]; if (want && i.id !== want && !taken.has(want)) { swap[i.id] = want; taken.add(want); } });
  let text = JSON.stringify({ ...all, _ids: 2 });
  for (const [a, b] of Object.entries(swap)) text = text.split(`"${a}"`).join(`"${b}"`);
  const out = JSON.parse(text);
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch {}
  return out;
}
export function readAll() {
  try { return migrate(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { return {}; }
}
export function readSlice(k) { return readAll()[k]; }
export function writeSlice(k, v) {
  const all = readAll();
  if (JSON.stringify(all[k]) === JSON.stringify(v)) return; // no-op writes keep tabs from echoing each other
  all[k] = v;
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { ok = false; }
  // Tell the page so it can show that the change was kept (or that the browser refused it).
  try { dispatchEvent(new CustomEvent("pmtk:saved", { detail: { k, ok, at: Date.now() } })); } catch {}
}

// State for this tool's own slice, saved on every change and refreshed when another tab edits it.
export function useSlice(k, sample, valid = (v) => v != null) {
  const [v, setV] = useState(() => { const s = readSlice(k); return valid(s) ? s : sample(); });
  useEffect(() => writeSlice(k, v), [k, v]);
  useEffect(() => {
    const f = (e) => { if (e.key === KEY) { const n = readSlice(k); if (valid(n)) setV(n); } };
    addEventListener("storage", f); return () => removeEventListener("storage", f);
  }, [k]);
  return [v, setV];
}

// Read-only view of another tool's slice; seeds it with that tool's sample the first time so ids stay stable.
export function useOther(k, sample, valid = (v) => v != null) {
  const get = () => { let s = readSlice(k); if (!valid(s)) { s = sample(); writeSlice(k, s); } return s; };
  const [v, setV] = useState(get);
  useEffect(() => {
    const f = (e) => { if (e.key === KEY) setV(get()); };
    const g = () => { if (document.visibilityState === "visible") setV(get()); };
    const h = (e) => { if (e.detail === k) setV(get()); };
    addEventListener("storage", f); addEventListener("pmtk:changed", h); document.addEventListener("visibilitychange", g);
    return () => { removeEventListener("storage", f); removeEventListener("pmtk:changed", h); document.removeEventListener("visibilitychange", g); };
  }, [k]);
  return v;
}

// Change another tool's slice directly (for "send to" actions).
export function updateOther(k, sample, fn, valid = (v) => v != null) {
  let s = readSlice(k); if (!valid(s)) s = sample();
  writeSlice(k, fn(structuredClone(s)));
  dispatchEvent(new CustomEvent("pmtk:changed", { detail: k })); // tools on this page that read the slice refresh
}

export function exportAll() { return JSON.stringify({ app: "pmtk", version: 1, savedAt: new Date().toISOString(), author: AUTHOR, source: SITE, license: LICENSE, credit: CREDIT_LINE, data: readAll() }, null, 2); }
export function importAll(text) {
  const j = JSON.parse(text);
  const data = j && j.app === "pmtk" ? j.data : j;
  if (!data || typeof data !== "object") throw new Error("That file isn't a toolkit export.");
  localStorage.setItem(KEY, JSON.stringify(data));
}
