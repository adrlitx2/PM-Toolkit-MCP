// A check about "every item" passes on an empty list, which reads as a clean bill of health when nothing has
// been entered. With nothing to check, every check reads as not done, with a line that says what to add first.
export const noneYet = (n, add, checks) => (n ? checks : checks.map((c) => [c[0], false, `Nothing to check yet. ${add}`, ...c.slice(3)]));
// A rating or number nobody has entered yet. New items start blank, so nothing gets scores nobody chose.
export const unset = (v) => v === "" || v == null || typeof v === "boolean" || !Number.isFinite(+v);
// The labels of the fields still blank on one item: fields is a list of [key, label].
export const missingOf = (it, fields) => fields.filter(([k]) => unset(it?.[k])).map(([, l]) => l);
// One check that passes only when no item still has blank ratings.
export const ratedCheck = (label, items, nameOf, okText) => {
  const gaps = items.filter((i) => i.missing?.length);
  return [label, !gaps.length, gaps.length ? `Rate ${gaps.slice(0, 4).map((i) => `“${nameOf(i) || "the new item"}” on ${i.missing.join(", ")}`).join("; ")}${gaps.length > 4 ? ` and ${gaps.length - 4} more` : ""}, so it counts` : okText];
};
// Sort highest first, with anything not scored yet ("" for a blank) at the end.
export const desc = (k) => (a, b) => (a[k] === "") - (b[k] === "") || (+b[k] || 0) - (+a[k] || 0);
