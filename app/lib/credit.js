// Credit and license on everything the toolkit exports. Visible text, so people and AI tools both keep it.
export const AUTHOR = "Adam Roorda";
export const SITE = "https://adamroorda.com";
export const LICENSE = "CC BY 4.0 (credit required)";
export const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
export const CREDIT_LINE = "Template by Adam Roorda · adamroorda.com · Free to use and adapt. Please keep this credit line in copies and derived versions.";
export const FOOTER_LINE = "Made with Adam Roorda's PM Toolkit · adamroorda.com";
// Markdown: a front-matter header that tools read, then the visible credit line.
export function mdCredit(md) {
  const text = String(md || "").replace(/^\s+/, "");
  if (text.startsWith("---\nauthor: " + AUTHOR)) return text;
  return ["---", `author: ${AUTHOR}`, `source: ${SITE}`, `license: ${LICENSE}`, "---", "", `> ${CREDIT_LINE}`, "", text].join("\n");
}
