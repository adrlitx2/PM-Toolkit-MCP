// A label someone typed, used in the middle of a sentence. The first letter goes small ("This quarter" reads as
// "this quarter"), and nothing after it changes, so names and months keep their capitals. Words that must keep a
// capital first letter do: job titles, acronyms, months, days, and languages or nationalities.
const NAMED = /^(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|monday|tuesday|wednesday|thursday|friday|saturday|sunday|english|spanish|french|german|italian|dutch|portuguese|chinese|japanese|korean|american|canadian|mexican|british|european|asian|african|australian|indian)\b/i;
export const phrase = (r) => { const s = String(r ?? "").trim(), w = s.split(/\s+/);
  if (!s || /^[A-Z0-9]{2,}\b/.test(w[0]) || /^[A-Z]/.test(w[1] || "") || /[a-z][A-Z]/.test(w[0]) || NAMED.test(w[0])) return s;
  return s.replace(/^./, (c) => c.toLowerCase()); };
// Who something is for or from. It may be a person's name, so only everyday words for a group go small: "Investors"
// reads as "investors", and "Maya" or "Maya and the team" stays as typed.
const GROUP = /^(the|my|our|all|new|internal|senior|executive|investors?|customers?|advisors?|users?|stakeholders?|leaders?|leadership|executives?|employees|members|partners?|managers?|clients?|founders?|buyers?|admins?|people|everyone|board|teams?|sales|product|engineering|support|marketing|operations|finance|local|small|first-time)\b/i;
export const who = (r) => { const s = String(r ?? "").trim(); return GROUP.test(s) ? phrase(s) : s; };
// "1 customer", "2 customers": the number as it's shown decides, so 0.7 shown as "1" still reads "1 customer".
export const count = (shown, one, many = one + "s") => `${shown} ${String(shown) === "1" ? one : many}`;
// "age", "age and location", "age, occupation and location".
export const andList = (a) => a.join(", ").replace(/, ([^,]*)$/, " and $1");
