// Chart images for the MCP server. Takes a tool's report (the same HTML the site exports, built by the same code),
// lifts out its charts, and draws them onto one branded card with the AR logo, the title, the credit line and the
// CC BY 4.0 license, then renders it to PNG with the site's fonts. Author and license also go in the PNG's metadata.
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { LOGO } from "./reports.bundle.mjs";

const FONTS = fs.readdirSync(new URL("./fonts", import.meta.url)).filter((f) => f.endsWith(".ttf")).map((f) => path.join(new URL("./fonts", import.meta.url).pathname, f));
const C = { ink: "#15191f", mute: "#5b6168", line: "#dde2e2", soft: "#eef1f1", o: "#b8460b", a: "#0c7a6d" };
const W = 1200, PAD = 48, INNER = W - PAD * 2;
const CREDIT = "Made with Adam Roorda's PM Toolkit · adamroorda.com";
const LICENSE = "Free to use and adapt under CC BY 4.0. Please keep this credit in copies and derived versions.";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const unesc = (s) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").trim();
// Shortens text at a word break, with an ellipsis, so no word is cut in half.
const clipWords = (t, k) => { t = String(t ?? ""); if (t.length <= k) return t; const cut = t.slice(0, k - 1), sp = cut.lastIndexOf(" "); return (sp > k * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:·–-]+$/, "") + "…"; };
// Rough line wrapping by character count, which is close enough for these fonts at a fixed size.
function wrap(text, max) {
  const out = [];
  let line = "";
  for (const w of String(text).split(/\s+/)) { if ((line + " " + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + " " + w).trim(); }
  if (line) out.push(line);
  return out;
}

// The charts worth showing: SVGs big enough to read on their own, with the heading above and legend below.
function charts(html, minH = 90) {
  const found = [];
  const re = /<svg\b[^>]*viewBox="0 0 ([\d.]+) ([\d.]+)"[^>]*>[\s\S]*?<\/svg>/g;
  let m;
  while ((m = re.exec(html))) {
    const w = +m[1], h = +m[2];
    if (w < 280 || h < minH) continue;
    const before = html.slice(0, m.index), after = html.slice(m.index + m[0].length, m.index + m[0].length + 1500);
    const heads = [...before.matchAll(/<h2>([\s\S]*?)<\/h2>/g)];
    const leg = after.match(/^\s*(?:<\/div>\s*)?<p class="legend">([\s\S]*?)<\/p>/);
    const items = leg ? [...leg[1].matchAll(/<i style="background:([^"]+)"><\/i>([\s\S]*?)<\/span>/g)].map((x) => [x[1], unesc(x[2])]) : [];
    found.push({ svg: m[0], w, h, head: heads.length ? unesc(heads[heads.length - 1][1]) : "", legend: items });
  }
  return found;
}

// The stat tiles at the top of a report: label, value and its color.
function statTiles(html) {
  const m = html.match(/<div class="stats">([\s\S]*?)<\/div><\/div>/);
  if (!m) return [];
  return [...(m[1] + "</div>").matchAll(/<div><small>([\s\S]*?)<\/small><b[^>]*style="color:([^"]+)"[^>]*>([\s\S]*?)<\/b><\/div>/g)].map((x) => [unesc(x[1]), unesc(x[3]), x[2]]).slice(0, 4);
}
// The first table, for tools whose report is mostly a table: header and up to 10 rows, meters kept as drawn.
function firstTable(html) {
  const m = html.match(/<h2>([^<]*)<\/h2>(?:(?!<h2>)[\s\S])*?<table[^>]*>([\s\S]*?)<\/table>/);
  if (!m) return null;
  const rows = [...m[2].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => {
    const svg = c[1].match(/<svg\b[\s\S]*?<\/svg>/);
    const main = unesc(c[1].replace(/<svg\b[\s\S]*?<\/svg>/g, "").replace(/<small>[\s\S]*?<\/small>/g, "").replace(/<br\s*\/?>/g, " "));
    const sub = unesc((c[1].match(/<small>([\s\S]*?)<\/small>/) || [])[1] || "");
    return { main, sub, svg: svg ? svg[0] : null };
  }));
  return { head: unesc(m[1]), rows: rows.slice(0, 11) };
}
// Reports laid out as rows (a name, a progress bar and a trend line) instead of a table.
function firstRows(html) {
  const m = html.match(/<h2>([^<]*)<\/h2>((?:(?!<h2>)[\s\S])*?<div class="row">[\s\S]*?)(?=<h2>|<footer>)/);
  if (!m) return null;
  const rows = [...m[2].matchAll(/<div class="row"><div>([\s\S]*?)<\/div>(<svg\b[\s\S]*?<\/svg>)?<\/div>/g)].map((r) => {
    const svgs = r[1].match(/<svg\b[\s\S]*?<\/svg>/g) || [];
    return [{ main: unesc((r[1].match(/<b>([\s\S]*?)<\/b>/) || [])[1] || ""), sub: unesc(((r[1].match(/<small>([\s\S]*?)<\/small>/) || [])[1] || "")), svg: null },
      { main: "", sub: "", svg: svgs[0] || null }, { main: "", sub: "", svg: r[2] || null }];
  });
  if (!rows.length) return null;
  return { head: unesc(m[1]), rows: [[{ main: "Item", sub: "" }, { main: "Progress", sub: "" }, { main: "Trend", sub: "" }], ...rows.slice(0, 10)] };
}

const STYLE = `text{font-family:"DM Sans";fill:${C.ink}}
.l{font-size:13px;font-weight:500;fill:${C.ink}}.s{font-size:11px;fill:${C.mute}}.v{font-family:"Space Grotesk";font-size:13px;font-weight:600;fill:${C.ink}}
.q{font-size:11px;fill:${C.mute}}.dot{font-family:"Space Grotesk";font-size:11px;font-weight:600;fill:#fff}.ring{font-family:"Space Grotesk";font-size:26px;font-weight:600;fill:${C.ink}}`;

// Build the card: the report's title and stat tiles, then its main charts, or its first table when it has none.
export function chartCard({ html, tool, title, url, most = 2, minH = 90 }) {
  const list = charts(html, minH).slice(0, most);
  const kicker = unesc((html.match(/<p class="kicker">([\s\S]*?)<\/p>/) || [])[1] || tool);
  const h1 = unesc((html.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || title || tool);
  const summary = unesc((html.match(/<p class="summary">([\s\S]*?)<\/p>/) || [])[1] || "");
  let y = PAD, parts = [];
  parts.push(`<image href="${LOGO}" x="${PAD}" y="${y}" width="36" height="36"/>`,
    `<text x="${PAD + 48}" y="${y + 24}" style="font-family:'Space Grotesk';font-size:16px;font-weight:600">Adam Roorda · Product toolkit</text>`);
  y += 70;
  parts.push(`<text x="${PAD}" y="${y}" style="font-size:14px;font-weight:600;fill:${C.o}">${esc(kicker)}</text>`);
  y += 12;
  for (const l of wrap(h1, 58).slice(0, 3)) { y += 38; parts.push(`<text x="${PAD}" y="${y}" style="font-family:'Space Grotesk';font-size:30px;font-weight:600">${esc(l)}</text>`); }
  if (summary) { y += 10; for (const l of wrap(summary, 118).slice(0, 4)) { y += 24; parts.push(`<text x="${PAD}" y="${y}" style="font-size:16px;fill:#2b3036">${esc(l)}</text>`); } }
  const tiles = statTiles(html);
  if (tiles.length) {
    y += 24; const tw = (INNER - 12 * (tiles.length - 1)) / tiles.length;
    tiles.forEach(([label, value, col], i) => {
      const x = PAD + i * (tw + 12), v = clipWords(value, 22);
      parts.push(`<rect x="${x}" y="${y}" width="${tw}" height="64" rx="8" fill="#ffffff" stroke="${C.line}"/>`,
        `<text x="${x + 14}" y="${y + 22}" style="font-family:'Space Grotesk';font-size:11px;fill:${C.mute}">${esc(label)}</text>`,
        `<text x="${x + 14}" y="${y + 48}" style="font-family:'Space Grotesk';font-size:${v.length > 14 ? 15 : 20}px;font-weight:600;fill:${esc(col)}">${esc(v)}</text>`);
    });
    y += 64;
  }
  for (const c of list) {
    y += 34;
    parts.push(`<line x1="${PAD}" x2="${W - PAD}" y1="${y}" y2="${y}" stroke="${C.line}"/>`);
    if (c.head) { y += 32; parts.push(`<text x="${PAD}" y="${y}" style="font-family:'Space Grotesk';font-size:19px;font-weight:600">${esc(c.head)}</text>`); }
    y += 14;
    const scale = Math.min(INNER / c.w, 1.6), cw = c.w * scale, ch = c.h * scale;
    const inner = c.svg.replace(/^<svg\b[^>]*>/, "").replace(/<\/svg>$/, "");
    parts.push(`<svg x="${PAD}" y="${y}" width="${cw}" height="${ch}" viewBox="0 0 ${c.w} ${c.h}">${inner}</svg>`);
    y += ch;
    if (c.legend.length) {
      y += 22; let x = PAD;
      for (const [col, t] of c.legend) {
        const w = 22 + t.length * 7.2 + 18;
        if (x + w > W - PAD) { x = PAD; y += 22; }
        parts.push(`<rect x="${x}" y="${y - 10}" width="10" height="10" rx="2" fill="${esc(col)}"/><text x="${x + 16}" y="${y}" style="font-size:12px;fill:${C.mute}">${esc(t)}</text>`);
        x += w;
      }
    }
  }
  const tb = list.length ? null : firstTable(html) || firstRows(html);
  if (tb && tb.rows.length > 1) {
    y += 34; parts.push(`<line x1="${PAD}" x2="${W - PAD}" y1="${y}" y2="${y}" stroke="${C.line}"/>`);
    y += 32; parts.push(`<text x="${PAD}" y="${y}" style="font-family:'Space Grotesk';font-size:19px;font-weight:600">${esc(tb.head)}</text>`);
    const n = Math.min(7, Math.max(...tb.rows.map((r) => r.length)));
    const first = n > 2 ? 0.34 : 0.5, cw = (i) => (i === 0 ? INNER * first : (INNER * (1 - first)) / (n - 1)), cx = (i) => PAD + (i === 0 ? 0 : INNER * first + (i - 1) * cw(1));
    tb.rows.forEach((r, ri) => {
      const head = ri === 0, tall = r.some((c) => c.svg && /viewBox="0 0 [\d.]+ (?:[4-9]\d|\d{3})/.test(c.svg)), rh = head ? 30 : tall ? 58 : r.some((c) => c.sub) ? 44 : 34;
      y += rh;
      r.slice(0, n).forEach((c, i) => {
        const max = Math.max(6, Math.floor(cw(i) / (head ? 7 : 7.6)));
        const t = c.main.length > max ? c.main.slice(0, max - 1) + "…" : c.main;
        if (c.svg && !t) { const vb = c.svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); if (vb) { const w = Math.min(cw(i) - 12, +vb[1]), h = (+vb[2]) * (w / +vb[1]); parts.push(c.svg.replace(/^<svg\b[^>]*>/, `<svg x="${cx(i)}" y="${y - h - 4}" width="${w}" height="${h}" viewBox="0 0 ${vb[1]} ${vb[2]}">`)); } return; }
        parts.push(`<text x="${cx(i)}" y="${y - (c.sub ? 18 : 8)}" style="${head ? `font-family:'Space Grotesk';font-size:11px;font-weight:500;fill:${C.mute}` : "font-size:13px"}">${esc(t)}</text>`);
        if (c.sub && !head) { const sm = Math.max(6, Math.floor(cw(i) / 6.6)); parts.push(`<text x="${cx(i)}" y="${y - 3}" style="font-size:11px;fill:${C.mute}">${esc(c.sub.length > sm ? c.sub.slice(0, sm - 1) + "…" : c.sub)}</text>`); }
      });
      parts.push(`<line x1="${PAD}" x2="${W - PAD}" y1="${y + 6}" y2="${y + 6}" stroke="${head ? C.line : C.soft}"/>`);
      y += 6;
    });
  }
  y += 40;
  parts.push(`<line x1="${PAD}" x2="${W - PAD}" y1="${y}" y2="${y}" stroke="${C.line}"/>`);
  y += 26; parts.push(`<text x="${PAD}" y="${y}" style="font-family:'Space Grotesk';font-size:13px;font-weight:600">${esc(CREDIT)}</text>`);
  y += 20; parts.push(`<text x="${PAD}" y="${y}" style="font-size:12px;fill:${C.mute}">${esc(LICENSE)}</text>`);
  y += 18; parts.push(`<text x="${PAD}" y="${y}" style="font-size:12px;fill:${C.mute}">${esc(url)} · The numbers are whatever was entered.</text>`);
  const H = Math.ceil(y + PAD);
  const meta = `<metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cc="http://creativecommons.org/ns#"><cc:Work rdf:about=""><dc:title>${esc(h1)}</dc:title><dc:creator>Adam Roorda</dc:creator><dc:source>https://adamroorda.com/toolkit</dc:source><cc:license rdf:resource="https://creativecommons.org/licenses/by/4.0/"/></cc:Work></rdf:RDF></metadata>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>${esc(h1)} · ${esc(CREDIT)}</title>${meta}<style>${STYLE}</style><rect width="${W}" height="${H}" fill="#ffffff"/>${parts.join("")}</svg>`;
  return { svg, width: W, height: H, title: h1 };
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
// PNG text chunks, so author and license travel with the file.
function withText(png, fields) {
  const IEND = png.length - 12;
  const chunks = Object.entries(fields).map(([k, v]) => {
    const data = Buffer.concat([Buffer.from(k, "latin1"), Buffer.from([0]), Buffer.from(String(v).replace(/[^\x20-\x7e]/g, "-"), "latin1")]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const type = Buffer.from("tEXt"), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([type, data])));
    return Buffer.concat([len, type, data, crc]);
  });
  return Buffer.concat([png.subarray(0, IEND), ...chunks, png.subarray(IEND)]);
}

// resvg reads font-family, font-size and font-weight but not the CSS font shorthand the tools' charts use,
// so the shorthand is spelled out first. Otherwise PNG text falls back to 12px regular.
const FONT_RE = /font:\s*(?:(normal|italic)\s+)?(\d{3}|bold|normal)?\s*([\d.]+)px(?:\/[\d.]+)?\s+([^;"]+)/g;
export const expandFont = (svg) => svg.replace(FONT_RE, (m, st, w, size, fam) => `${st ? `font-style:${st};` : ""}${w ? `font-weight:${w};` : ""}font-size:${size}px;font-family:${fam.trim()}`);
export function renderPng(card, scale = 1.25) {
  const r = new Resvg(expandFont(card.svg), { fitTo: { mode: "width", value: Math.round(card.width * scale) }, background: "#ffffff",
    font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "DM Sans", sansSerifFamily: "DM Sans" } });
  const png = Buffer.from(r.render().asPng());
  return withText(png, { Title: card.title, Author: "Adam Roorda", Source: "https://adamroorda.com/toolkit", Copyright: "CC BY 4.0 (credit required): https://creativecommons.org/licenses/by/4.0/", Description: CREDIT });
}
