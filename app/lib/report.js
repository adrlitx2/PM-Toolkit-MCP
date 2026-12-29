import { AUTHOR, SITE, LICENSE_URL, FOOTER_LINE } from "./credit.js";
// Self-contained HTML reports with SVG charts. They open in any browser, print cleanly to PDF,
// and need nothing from this site once downloaded.
export const LOGO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAQAAABIkb+zAAADvklEQVR42u1buZHrMAzFelQKgi2FgUthoFIYuBQGKoWBSnHwg+/1WhJx8ZCtWUEzTmxTAIH3cIgCOOWUU0455ZQDy1e3lfH5OQM8Pz/eAAcOEPCh/lJmmGGGCaZP9CRCgAR35ZUgZE18k3iD6ksz/PuVD0Wqv17hyMq/0QhXGDZ0OLk9WSgKt5sf13/yRIAHM/HAneC6D98kll2c4LnA/h/7M04LYuRI1+8P21I6pOg37Ku+7+DRsJf6scnKcQ8TcupTcE0K0owLuLveJngDX9jyQ3xWrakfnNEQOrEgiXnyv41IVa++L8zDtAkdIBaZJFVeSjgiAKtpwm1iXx9otovCkGsbPnRUpkyo5VXEbArz5EY0JE9nUN9vVOFDM5FeD632PxqyRMwoIhmNpHGN9t+SJUBhgGP828QHurSS4x5UGYCMAb7eB17FPshQohOV4BCWdFn5whjwKjcyS6xlVM99+Dx7Y7QpKB+0hUNggkvCDrL+wRoAByX3JBYdfAClIh2UvI7KuoeDdxI66yBEQSpnoKQELwr89FM4u2zNKm9jVgaCGpfjjtzSa7mK82duD0di0OIXWk1aFpIMSBnOqJk53wiWmxitDCW0zD2xqrz2ylCOZRBOysKhzABpmpTKYEzb7RTg1Rrgq2OBwACu5pyv32zd+K1+ePTNIo2asgq5ezAtEbP5ADMmIMyb280wrjK1E6Evbs4AFmijWDNJbOMXa0TT/aEshH4Tu4N6uW5WrQyhizKEfKMx07wKGt9joI6bCsU1eQpjbVS3pG32wAQjwT01Mq64yLXGwK+7ryT31MhtFdmhuOkhWGheAC5m6HBShqIjfRAXv/Nkx4c2Un1N4KhqWixTPa6ealxKxAfneGXdbjcAlVAuLObQXPdYDZA74u0KoZxMywattslcErtuI1ul6oc+1smcL2kpbdPOtgZIUFY19RelMnOXYwAjWxl5sTMH+qwEriyeM+WxdfY2ZD3tye7iXth3kBhoVQvpRvi62SwTQjfYR65EZaSbzbLHbe6NVR3ItOk2v/MrPAwlxdxePhgzPV5oo0nbM1l60o6tHvOFHUAsbxWbQL9EH/C1fHkzuQ6b0GTwIGbT1A0JSXiGXyxxJxOQOM3SQPocc9IhrqonpkeCsZMPpDsXi+XAU6nyHQ88Ue51zVbvfuSMMuFAh/7otHaYY5e0CYc5+Erv2GGOHlN88cbD33/w+P3PTn7ICxDtIf3n3qN5o/ISHR7iNSwNMXZ9Ee7wryIe/mXQU0455ZRTTjm0/AOo1I0lQMrkZQAAAABJRU5ErkJggg==";
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const n = (v, d = 0) => Number.isFinite(+v) ? Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }) : "–";
export const C = { a: "#0c7a6d", b: "#2456c9", o: "#b8460b", oh: "#f2701f", a2: "#0b5c52", a3: "#7fbfb6", ink: "#15191f", mute: "#5b6168", line: "#dde2e2", soft: "#eef1f1", good: "#0f7a3d", warn: "#b8460b", bad: "#b42318" };
export const tone = (t) => ({ good: C.good, warn: C.warn, bad: C.bad }[t] || C.ink);

// Horizontal bars. rows: [{ label, sub, value, parts: [{ v, c }], tag }]
// Shortens a label to k characters at a word break, with an ellipsis, so no word is cut in half.
// Points that land on (or almost on) the same spot fan out in a small ring around the spot they share, so no
// dot hides another. pts are [{ x, y, r }] in chart units; box keeps the ring inside the plot. Same order out.
export function spread(pts, { gap = 3, box } = {}) {
  const n = pts.length, out = pts.map((p) => ({ x: p.x, y: p.y })), up = pts.map((_, i) => i);
  const find = (i) => (up[i] === i ? i : (up[i] = find(up[i])));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
    if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < pts[i].r + pts[j].r + gap) up[find(j)] = find(i);
  const groups = new Map(); pts.forEach((_, i) => { const g = find(i); groups.set(g, [...(groups.get(g) || []), i]); });
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const k = g.length, r = Math.max(...g.map((i) => pts[i].r)) + gap / 2, R = k === 2 ? r : r / Math.sin(Math.PI / k);
    let cx = g.reduce((t, i) => t + pts[i].x, 0) / k, cy = g.reduce((t, i) => t + pts[i].y, 0) / k;
    if (box) { const m = R + r; cx = Math.min(Math.max(cx, box.x0 + m), box.x1 - m); cy = Math.min(Math.max(cy, box.y0 + m), box.y1 - m); }
    const a0 = k === 2 ? Math.PI : -Math.PI / 2;
    // Spots are handed out in reading order (top to bottom, then left to right), so the lowest number sits top left.
    const spots = g.map((_, m) => { const a = a0 + (2 * Math.PI * m) / k; return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }; })
      .sort((p, q) => (Math.abs(p.y - q.y) > 1 ? p.y - q.y : p.x - q.x));
    g.forEach((i, m) => { out[i] = spots[m]; });
  }
  return out;
}
export const clip = (t, k) => { t = String(t ?? ""); if (t.length <= k) return t; const cut = t.slice(0, k - 1); const sp = cut.lastIndexOf(" "); return (sp > k * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:·–-]+$/, "") + "…"; };
export function bars(rows, { max, unit = "", w = 680, label = "Bar chart" } = {}) {
  const L = 250, R = 56, H = 34, top = 6;
  const m = max ?? Math.max(1e-9, ...rows.map((r) => +r.value || 0));
  const bw = w - L - R;
  const h = top + rows.length * H + 4;
  const g = rows.map((r, i) => {
    const y = top + i * H;
    let x = L;
    const segs = (r.parts || [{ v: r.value, c: r.color || C.a }]).map((p) => {
      const sw = Math.max(0, ((+p.v || 0) / m) * bw); const s = `<rect x="${x}" y="${y + 9}" width="${sw}" height="14" rx="2" fill="${p.c}"/>`; x += sw; return s;
    }).join("");
    return `<text x="0" y="${y + 15}" class="l"><title>${esc(r.label)}</title>${esc(clip(r.label, 30))}</text>` +
      (r.sub ? `<text x="0" y="${y + 28}" class="s">${esc(clip(r.sub, 38))}</text>` : "") +
      `<rect x="${L}" y="${y + 9}" width="${bw}" height="14" rx="2" fill="${C.soft}"/>${segs}` +
      `<text x="${w - 4}" y="${y + 21}" class="v" text-anchor="end">${r.shown ?? (r.value === "" || r.value == null ? "–" : n(r.value) + unit)}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(label)}">${g}</svg>`;
}

export function legend(items) {
  return `<p class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join("")}</p>`;
}

// A small line chart with an optional dashed target line.
export function spark(vals, { target, w = 160, h = 40, color = C.a } = {}) {
  const v = vals.filter((x) => Number.isFinite(+x)).map(Number);
  if (v.length < 2) return "";
  const all = target != null ? [...v, +target] : v;
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const x = (i) => 3 + (i / (v.length - 1)) * (w - 6), y = (val) => h - 4 - ((val - lo) / span) * (h - 8);
  const d = v.map((val, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(val).toFixed(1)}`).join("");
  const t = target != null ? `<line x1="0" x2="${w}" y1="${y(target)}" y2="${y(target)}" stroke="${C.mute}" stroke-dasharray="3 3"/>` : "";
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Trend">${t}<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(v.length - 1)}" cy="${y(v[v.length - 1])}" r="3" fill="${color}"/></svg>`;
}

// Progress bar with an optional marker (for example, time elapsed).
export function meter(pct, { mark, color = C.a, w = 220 } = {}) {
  const p = Math.max(0, Math.min(100, +pct || 0));
  const m = mark != null ? `<rect x="${(Math.max(0, Math.min(100, mark)) / 100) * w - 1}" y="0" width="2" height="16" fill="${C.ink}" opacity=".6"/>` : "";
  return `<svg viewBox="0 0 ${w} 16" width="${w}" height="16" role="img" aria-label="${n(p)} percent"><rect y="4" width="${w}" height="8" rx="4" fill="${C.soft}"/><rect y="4" width="${(p / 100) * w}" height="8" rx="4" fill="${color}"/>${m}</svg>`;
}

// A ring gauge for one 0-100 number.
export function ring(v, { size = 120, color = C.a, label = "" } = {}) {
  const r = size / 2 - 10, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, v)) / 100;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)} ${n(v)}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${C.soft}" stroke-width="10"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" class="ring">${n(v)}</text></svg>`;
}

// Scatter of impact against effort with quadrant names.
export function quadrant(points, { w = 560, h = 340, xl = "Effort, person-weeks", yl = "Impact × confidence", xmax, ymax } = {}) {
  const P = 40, X = xmax ?? Math.max(4, ...points.map((p) => p.x)), Y = ymax ?? Math.max(1, ...points.map((p) => p.y));
  const x = (v) => P + (Math.min(v, X) / X) * (w - 2 * P), y = (v) => h - P - (Math.min(v, Y) / Y) * (h - 2 * P);
  const mx = x(X / 2), my = y(Y / 2), rad = (p) => 10 + (p.r || 0) * 8;
  const at = spread(points.map((p) => ({ x: x(p.x), y: y(p.y), r: rad(p) })), { box: { x0: P, x1: w - P, y0: P, y1: h - P } });
  const dots = points.map((p, i) => `<circle cx="${at[i].x}" cy="${at[i].y}" r="${rad(p)}" fill="${C.a}" fill-opacity=".85"/><text x="${at[i].x}" y="${at[i].y + 4}" text-anchor="middle" class="dot">${esc(p.t)}</text>`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(yl)} against ${esc(xl)}">
<rect x="${P}" y="${P}" width="${mx - P}" height="${my - P}" fill="${C.soft}"/>
<rect x="${P}" y="${P}" width="${w - 2 * P}" height="${h - 2 * P}" fill="none" stroke="${C.line}"/>
<line x1="${mx}" x2="${mx}" y1="${P}" y2="${h - P}" stroke="${C.line}"/><line x1="${P}" x2="${w - P}" y1="${my}" y2="${my}" stroke="${C.line}"/>
<text x="${P + 8}" y="${P + 16}" class="q">Quick wins</text><text x="${w - P - 8}" y="${P + 16}" class="q" text-anchor="end">Big bets</text>
<text x="${P + 8}" y="${h - P - 8}" class="q">Fill-ins</text><text x="${w - P - 8}" y="${h - P - 8}" class="q" text-anchor="end">Money pits</text>
<text x="${w / 2}" y="${h - 10}" class="s" text-anchor="middle">${esc(xl)} →</text>
<text x="14" y="${h / 2}" class="s" text-anchor="middle" transform="rotate(-90 14 ${h / 2})">${esc(yl)} →</text>${dots}</svg>`;
}

// 5×5 likelihood × impact grid with numbered risks.
export function riskGrid(risks, { size = 300 } = {}) {
  const P = 34, cell = (size - P) / 5;
  let g = "";
  for (let l = 1; l <= 5; l++) for (let i = 1; i <= 5; i++) {
    const sc = l * i, fill = sc >= 15 ? "#f6d4d1" : sc >= 8 ? "#f6e6c8" : "#e3f1ea";
    g += `<rect x="${P + (i - 1) * cell}" y="${(5 - l) * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" fill="${fill}"/>`;
  }
  const byCell = {};
  risks.forEach((r, k) => { const key = r.l + "-" + r.i; (byCell[key] = byCell[key] || []).push(k + 1); });
  Object.entries(byCell).forEach(([key, ids]) => {
    const [l, i] = key.split("-").map(Number);
    g += `<text x="${P + (i - 0.5) * cell - 1}" y="${(5 - l + 0.5) * cell + 4}" text-anchor="middle" class="l">${ids.join(", ")}</text>`;
  });
  g += `<text x="${P + (size - P) / 2}" y="${size + 16}" text-anchor="middle" class="s">Impact →</text><text x="12" y="${(size - P) / 2}" class="s" text-anchor="middle" transform="rotate(-90 12 ${(size - P) / 2})">Likelihood →</text>`;
  return `<svg viewBox="0 0 ${size} ${size + 22}" width="${size}" role="img" aria-label="Risk grid">${g}</svg>`;
}

export const stats = (list) => `<div class="stats">${list.map(([k, v, t]) => `<div><small>${esc(k)}</small><b${String(v).length > 14 ? ' class="long"' : ""} style="color:${tone(t)}">${esc(v)}</b></div>`).join("")}</div>`;
export const table = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

// Straight quotes as typographic ones: an opening quote after a space or at the start, a closing one otherwise.
// Space Grotesk draws a straight quote slanted like a closing one, so "Final" would read as ”Final” in a heading or chart.
export function typo(t) {
  return String(t ?? "").replace(/(^|[\s([{\u2014\u2013/“‘>])(&quot;|"|'|&#39;|&#x27;)/g, (m, b, q) => b + (q === "'" || q === "&#39;" || q === "&#x27;" ? "‘" : "“"))
    .replace(/&quot;|"/g, "”").replace(/'|&#39;|&#x27;/g, "’");
}
// Applies typo() to the words of headings and chart labels only, never to tags, attributes, styles or scripts.
export const typoHTML = (html) => String(html).replace(/(<(h1|h2|text|tspan)\b[^>]*>)([^<]*)/g, (m, open, tag, words) => open + typo(words));
// license: only for a report built on someone else's work, whose own terms replace CC BY 4.0. { name, url, line, about }
export function reportHTML({ title, kicker, summary, body, license }) {
  const LIC = license?.url || LICENSE_URL, LICN = license?.name || "CC BY 4.0";
  const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  // A sentence that already ends in a full stop doesn't get a second one.
  const once = (t) => String(t ?? "").replace(/([^.\s])\.\.(?=[\s<]|$)/g, "$1.").replace(/([.!?]”)\.(?=[\s<]|$)/g, "$1");
  body = once(body); summary = once(summary);
  return typoHTML(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="author" content="${AUTHOR}"><meta name="creator" content="${AUTHOR}"><meta name="copyright" content="${license ? license.line : `${AUTHOR}. Shared under CC BY 4.0, credit required.`}"><meta name="dcterms.creator" content="${AUTHOR}"><meta name="dcterms.license" content="${LIC}"><meta name="dcterms.source" content="${SITE}"><meta name="generator" content="${FOOTER_LINE}">
<link rel="author" href="${SITE}"><link rel="license" href="${LIC}">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "CreativeWork", name: title, author: { "@type": "Person", name: AUTHOR, url: SITE }, creator: { "@type": "Person", name: AUTHOR, url: SITE }, ...(license ? {} : { copyrightHolder: { "@type": "Person", name: AUTHOR } }), license: LIC, isBasedOn: license?.about || SITE + "/toolkit" }).replace(/</g, "\\u003c")}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Space+Grotesk:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root{--a:${C.a};--b:${C.b};--o:${C.o};--ink:${C.ink};--mute:${C.mute};--line:${C.line};--soft:${C.soft}}
body{font-variant-numeric:tabular-nums}*{box-sizing:border-box}body{margin:0;background:#f6f7f7;color:var(--ink);font:400 15px/1.55 "DM Sans",system-ui,sans-serif}
main{max-width:860px;margin:32px auto;background:#fff;border:1px solid var(--line);border-radius:10px;padding:44px 52px}
header{display:flex;align-items:center;gap:12px;padding-bottom:18px;border-bottom:2px solid;border-image:linear-gradient(90deg,var(--b),var(--a) 55%,var(--o)) 1}
header img{width:30px;height:30px}header .who{font:600 14px "Space Grotesk",sans-serif}header .date{margin-left:auto;font:400 12px "Space Grotesk",sans-serif;color:var(--mute)}
.kicker{margin:28px 0 4px;font:600 12.5px "DM Sans",sans-serif;color:var(--o)}
h1{font:600 30px/1.15 "Space Grotesk",sans-serif;margin:0 0 8px}h2{font:600 19px "Space Grotesk",sans-serif;margin:34px 0 10px;padding-top:14px;border-top:1px solid var(--line)}
h3{font:600 15px "DM Sans",sans-serif;margin:16px 0 6px}
.summary{font-size:16px;color:#2b3036;max-width:64ch;margin:0}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:8px;overflow:hidden;margin:22px 0 6px}
.stats div{background:#fff;padding:12px 14px}.stats small{display:block;font:400 11px "Space Grotesk",sans-serif;color:var(--mute)}.stats b{font:600 20px "Space Grotesk",sans-serif}.stats b.long{font-size:15px;line-height:1.3;display:block}
svg text{font-family:"DM Sans",sans-serif}svg .l{font-size:13px;font-weight:500;fill:var(--ink)}svg .s{font-size:11px;fill:var(--mute)}svg .v{font:600 13px "Space Grotesk",sans-serif;fill:var(--ink)}
svg .q{font-size:11px;fill:var(--mute)}svg .dot{font:600 11px "Space Grotesk",sans-serif;fill:#fff}svg .ring{font:600 26px "Space Grotesk",sans-serif;fill:var(--ink)}
.legend{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin:6px 0 0}.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}
table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}th{text-align:left;font:500 11px "Space Grotesk",sans-serif;color:var(--mute);border-bottom:1px solid var(--line);padding:6px 8px}
td{border-bottom:1px solid var(--soft);padding:7px 8px;vertical-align:top}td.n{font-family:"Space Grotesk",sans-serif;text-align:right}
.callout{border-left:3px solid var(--a,#0c7a6d);background:#f3f7f7;padding:12px 16px;border-radius:0 6px 6px 0}.callout p{margin:6px 0}
table.swot{table-layout:fixed;border-collapse:separate;border-spacing:8px;margin:0 -8px}table.swot td{width:50%;padding:12px 14px;border:1px solid var(--line);border-radius:6px}table.swot ul{margin:6px 0 0;padding-left:18px}table.swot li{margin:4px 0}table.swot small{color:var(--mute)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:10px}
.col{border:1px solid var(--line);border-radius:8px;padding:12px;background:#fbfcfc;break-inside:avoid}.col h3{margin:0 0 2px}.col small{color:var(--mute);font-size:12px}
.card{border-left:3px solid var(--a);background:#fff;border-radius:4px;padding:7px 10px;margin-top:8px;font-size:13px;box-shadow:0 0 0 1px var(--line)}.card small{display:block}
.row{display:grid;grid-template-columns:1fr auto;gap:18px;align-items:center;padding:10px 0;border-bottom:1px solid var(--soft)}
.tag{display:inline-block;font:600 11px "DM Sans",sans-serif;padding:3px 9px;border-radius:999px;background:var(--soft);color:var(--ink)}
.split{display:grid;grid-template-columns:auto 1fr;gap:26px;align-items:center}
.box{background:var(--soft);border-radius:8px;padding:12px 14px;font-size:14px;white-space:pre-wrap}
ul.check{list-style:none;padding:0;margin:0;font-size:14px}ul.check li{padding:4px 0}
footer{margin-top:40px;padding-top:12px;border-top:1px solid var(--line);font-size:11px;color:var(--mute)}footer p{margin:2px 0}footer .credit{font:600 12px "Space Grotesk",sans-serif;color:var(--ink)}footer a{color:inherit}
@media(max-width:520px){table:not(.swot){display:block;overflow-x:auto}svg{max-width:100%;height:auto}}@media print{body{background:#fff}main{border:0;margin:0;padding:0;max-width:none}h2{break-after:avoid}.col,.row,svg,table{break-inside:avoid}@page{margin:16mm 16mm 18mm;@bottom-center{content:"${FOOTER_LINE.replace(/'/g, "\\2019")} · ${LICN}";font:500 8.5pt "DM Sans",sans-serif;color:#8a9096}}}
@media(max-width:700px){main{padding:24px;margin:0;border-radius:0}.split{grid-template-columns:1fr}}
</style></head><body><main>
<header><img src="${LOGO}" alt=""><span class="who">Adam Roorda · Product toolkit</span><span class="date">${date}</span></header>
<p class="kicker">${esc(kicker)}</p><h1>${esc(title)}</h1>${summary ? `<p class="summary">${esc(summary)}</p>` : ""}
${body}
<footer><p class="credit">Made with Adam Roorda's PM Toolkit · <a href="${SITE}/toolkit">adamroorda.com</a></p><p>${license ? esc(license.line) + ` <a href="${LIC}" rel="license">${esc(LICN)}</a>.` : `Free to use and adapt under <a href="${LICENSE_URL}" rel="license">CC BY 4.0</a>. Please keep this credit in copies and derived versions.`} The numbers are whatever was entered, so check them before you share.</p></footer>
</main></body></html>`);
}

export function printReport(html) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open(); w.document.write(html); w.document.close();
  w.onload = () => setTimeout(() => w.print(), 300);
  return true;
}
