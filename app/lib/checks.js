// A check about "every item" passes on an empty list, which reads as a clean bill of health when nothing has
// been entered. With nothing to check, every check reads as not done, with a line that says what to add first.
export const noneYet = (n, add, checks) => (n ? checks : checks.map((c) => [c[0], false, `Nothing to check yet. ${add}`, ...c.slice(3)]));
