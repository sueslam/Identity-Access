// Tiny helpers that build lesson blocks. Inline markup supported in text:
// **bold**, *italic*, `code`, [label](https://url). Rendered safely by app.js.
export const p = (x) => ({ t: "p", x });
export const h = (x) => ({ t: "h", x });
export const list = (items, ordered = false) => ({ t: "list", items, ordered });
export const keys = (items) => ({ t: "keys", items });
export const terms = (items) => ({ t: "terms", items });
export const table = (head, rows, cap = "") => ({ t: "table", head, rows, cap });
export const dg = (id, title, hint = "Interactive: click around") => ({ t: "diagram", id, title, hint });
export const quiz = (q, opts, a, why) => ({ t: "quiz", q, opts, a, why });
export const checklist = (id, items) => ({ t: "checklist", id, items });
export const flips = (items) => ({ t: "flips", items });
export const code = (x, label = "") => ({ t: "code", x, label });
export const sources = (links) => ({ t: "sources", links, checked: CHECKED });
const co = (k) => (title, x) => ({ t: "callout", k, title, x });
export const tip = co("tip");
export const analogy = co("analogy");
export const warn = co("warn");
export const talk = co("talk");
export const ask = co("ask");
export const fresh = co("new");
export const verified = co("verified");

// Date the product-specific claims in this course were last checked against official pages.
export const CHECKED = "18 Dec 2026";

// Official documentation roots.
export const GH = "https://docs.github.com/en/enterprise-cloud@latest";
export const GHES = "https://docs.github.com/en/enterprise-server@latest";
export const MS = "https://learn.microsoft.com";
