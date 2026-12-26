import { MODULES, GLOSSARY, CHEATSHEET } from "./content/index.mjs";
import { SPECS } from "./content/diagrams-data.mjs";
import { mountDiagram } from "./diagrams.js";
import { ic, esc, md, RM } from "./util.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shell = $("#shell"), side = $("#side"), main = $("#main"), view = $("#view"), toastEl = $("#toast");
const COURSE_ID = "identity-academy";
const LS_KEY = `${COURSE_ID}-progress`;
const TITLE = "Everything a Solutions Engineer needs to know about Identity & Access";
const SHORT = "Identity & Access for Solutions Engineers";
const LETTERS = "ABCDEFGH";

// ---------- progress ----------
const EMPTY = () => ({ version: 1, courseId: COURSE_ID, lessons: {}, quiz: {}, cards: {}, last: "", prefs: {}, resetAt: null, updatedAt: null });
let P = EMPTY();
let storageAvailable = true;
function readLocal() {
  try { return { ...EMPTY(), ...JSON.parse(localStorage.getItem(LS_KEY) || "{}") }; }
  catch { storageAvailable = false; return EMPTY(); }
}
async function loadProgress() {
  P = readLocal();
  P.prefs ||= {};
}
function save() {
  P.updatedAt = new Date().toISOString();
  try { localStorage.setItem(LS_KEY, JSON.stringify(P)); storageAvailable = true; }
  catch { storageAvailable = false; toast("Browser storage unavailable; progress won't be saved.", "alert"); }
  const status = $(".side-progress-foot > span");
  if (status) status.innerHTML = `${ic(storageAvailable ? "check-circle" : "alert")}${storageAvailable ? "Saved in this browser" : "Browser storage unavailable"}`;
}

async function resetProgress() {
  const next = { ...EMPTY(), prefs: P.prefs, resetAt: new Date().toISOString() };
  localStorage.setItem(LS_KEY, JSON.stringify(next));
  P = next;
  storageAvailable = true;
  QA = null;
  FC = null;
}

function confirmReset() {
  const prev = document.activeElement;
  const box = document.createElement("div");
  box.className = "modal-scrim";
  const nQuiz = Object.keys(P.quiz || {}).length, nCards = Object.keys(P.cards || {}).length;
  box.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="rsT" aria-describedby="rsD">
    <span class="modal-ic">${ic("history")}</span>
    <h2 id="rsT">Reset your progress?</h2>
    <p id="rsD">This clears <b>${doneLessons()} completed lesson${doneLessons() === 1 ? "" : "s"}</b>, <b>${nQuiz} quiz answer${nQuiz === 1 ? "" : "s"}</b> and <b>${nCards} known flashcard${nCards === 1 ? "" : "s"}</b> in this browser. Your theme stays the same. This can't be undone.</p>
    <div class="modal-actions">
      <button class="btn" type="button" data-m="cancel">Keep my progress</button>
      <button class="btn btn-danger" type="button" data-m="ok">${ic("history")}Reset progress</button>
    </div>
  </div>`;
  const close = () => { box.remove(); document.removeEventListener("keydown", onKey, true); prev?.focus?.(); };
  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") {
      const f = $$("button", box), i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  };
  box.addEventListener("click", async (e) => {
    if (e.target === box || e.target.closest("[data-m=cancel]")) return close();
    const ok = e.target.closest("[data-m=ok]");
    if (!ok) return;
    ok.disabled = true;
    try {
      await resetProgress();
      close();
      location.hash === "#/home" ? render() : (location.hash = "#/home");
      toast("Progress reset. Fresh start!", "history");
    } catch (err) {
      ok.disabled = false;
      toast(`Couldn't reset: ${err.message}`, "alert");
    }
  });
  document.addEventListener("keydown", onKey, true);
  document.body.append(box);
  $("[data-m=cancel]", box).focus();
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through to the legacy path */ }
  const ta = Object.assign(document.createElement("textarea"), { value: text });
  ta.style.cssText = "position:fixed;opacity:0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* clipboard unavailable */ }
  ta.remove();
  return ok;
}

// ---------- derived data ----------
const QUIZZES = MODULES.flatMap((m) =>
  m.lessons.flatMap((l, li) => l.blocks.map((b, bi) => (b.t === "quiz" ? { ...b, key: `${m.id}/${l.id}/${bi}`, mod: m, li } : null)).filter(Boolean))
);
const lessonKey = (m, l) => `${m.id}/${l.id}`;
const modDone = (m) => m.lessons.filter((l) => P.lessons[lessonKey(m, l)]).length;
const modComplete = (m) => modDone(m) === m.lessons.length;
const totalLessons = MODULES.reduce((a, m) => a + m.lessons.length, 0);
const doneLessons = () => MODULES.reduce((a, m) => a + modDone(m), 0);
const totalMinutes = MODULES.reduce((a, m) => a + (m.time || 0), 0);
const quizRight = () => QUIZZES.filter((q) => P.quiz[q.key] === true).length;
const modById = (id) => MODULES.find((m) => m.id === id);

// ---------- theme ----------
function hostDark() {
  const a = document.documentElement.getAttribute("data-color-mode") || document.body?.getAttribute("data-color-mode");
  if (a === "dark") return true;
  if (a === "light") return false;
  const tone = document.documentElement.getAttribute("data-theme-tone");
  if (tone === "dark" || tone === "light") return tone === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;
}
function applyTheme() {
  const t = P.prefs.theme || "auto";
  const dark = t === "dark" || (t === "auto" && hostDark());
  document.documentElement.classList.toggle("dark", dark);
  const btn = $("#themeBtn");
  if (btn) { btn.innerHTML = ic(dark ? "sun" : "moon"); btn.title = dark ? "Switch to light mode" : "Switch to dark mode"; }
}
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-color-mode", "data-theme-tone"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);

// ---------- feedback ----------
let toastTimer = 0;
function toast(msg, icon = "check-circle-fill") {
  toastEl.innerHTML = `${ic(icon)}<span>${esc(msg)}</span>`;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}
function confetti(n = 90) {
  if (RM()) return;
  const colors = ["#dfb93c", "#c8971a", "#f6e39a", "#8a6406", "#ecd070", "#43762f"];
  const box = document.createElement("div");
  box.className = "confetti";
  box.innerHTML = Array.from({ length: n }, () => {
    const x = (Math.random() * 2 - 1) * 180;
    return `<i style="left:${Math.random() * 100}%;background:${colors[(Math.random() * colors.length) | 0]};--x:${x}px;--r:${360 + Math.random() * 720}deg;--d:${1.4 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.4}s"></i>`;
  }).join("");
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3800);
}

function ring(frac, label) {
  const r = 19, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 46 46" aria-hidden="true"><circle class="bgc" cx="23" cy="23" r="${r}"/><circle class="fgc" cx="23" cy="23" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - frac)).toFixed(2)}"/><text x="23" y="23">${esc(label)}</text></svg>`;
}

// ---------- sidebar ----------
const REVISE = [
  ["glossary", "Glossary", "book"],
  ["flashcards", "Flashcards", "iterations"],
  ["quiz", "Quiz arena", "trophy"],
  ["cheatsheet", "Customer cheat sheet", "file-badge"],
  ["sources", "Sources & checks", "verified"],
];
function renderSide(route) {
  const pct = totalLessons ? doneLessons() / totalLessons : 0;
  const activeMod = route.name === "module" || route.name === "lesson" ? route.mod?.id : "";
  side.innerHTML = `
    <a class="brand" href="#/home" aria-label="${esc(TITLE)}: home" title="${esc(TITLE)}">
      <span class="brand-logo">
        <span class="brand-mark">${ic("key")}</span>
        <span class="brand-word"><b>Identity &amp; Access</b><span>Solutions Engineer academy</span></span>
      </span>
    </a>
    <div class="side-progress">
      <div class="row"><span>Your progress</span><span>${Math.round(pct * 100)}%</span></div>
      <div class="bar"><i style="--p:${pct}"></i></div>
      <div class="row" style="margin-top:6px;font-weight:500"><span>${doneLessons()} / ${totalLessons} lessons</span><span>${quizRight()} / ${QUIZZES.length} quizzes</span></div>
      <div class="side-progress-foot"><span title="Progress stays in this browser">${ic(storageAvailable ? "check-circle" : "alert")}${storageAvailable ? "Saved in this browser" : "Browser storage unavailable"}</span><button type="button" class="link-btn" id="resetBtn">${ic("history")}Reset</button></div>
    </div>
    <nav class="side-nav">
      <a class="nav-item ${route.name === "home" ? "active" : ""}" href="#/home"><span class="nav-num">${ic("home")}</span><span class="nav-text">Welcome</span></a>
      <div class="nav-label">Learning path</div>
      ${MODULES.map((m, i) => {
        const d = modDone(m), done = d === m.lessons.length;
        return `<a class="nav-item ${m.id === activeMod ? "active" : ""} ${done ? "done" : ""}" href="#/m/${m.id}">
          <span class="nav-num">${done ? ic("check") : i + 1}</span>
          <span class="nav-text">${esc(m.title)}<div class="nav-mini">${d}/${m.lessons.length} lessons · ${m.time} min</div></span></a>`;
      }).join("")}
      <div class="nav-label">Revise</div>
      ${REVISE.map(([id, t, icon]) => `<a class="nav-item ${route.name === id ? "active" : ""}" href="#/${id}"><span class="nav-num">${ic(icon)}</span><span class="nav-text">${t}</span></a>`).join("")}
    </nav>
    <div class="side-foot">
      <button class="icon-btn" id="themeBtn" type="button" aria-label="Toggle theme"></button>
      <a class="icon-btn" href="https://learn.microsoft.com/en-us/entra/" target="_blank" rel="noopener" title="Microsoft Entra documentation" aria-label="Microsoft Entra documentation">${ic("link-external")}</a>
      <a class="icon-btn" href="https://docs.github.com/en/enterprise-cloud@latest/admin/concepts/identity-and-access-management/identity-and-access-management-fundamentals" target="_blank" rel="noopener" title="GitHub identity docs" aria-label="GitHub identity docs">${ic("mark-github")}</a>
      <a class="side-ver" href="#/sources" title="Where the facts come from">Facts checked<br>18 Dec 2026</a>
    </div>`;
  $("#resetBtn").onclick = confirmReset;
  $("#themeBtn").onclick = () => {
    const dark = document.documentElement.classList.contains("dark");
    P.prefs.theme = dark ? "light" : "dark";
    save();
    applyTheme();
  };
  applyTheme();
  const act = $(".nav-item.active", side);
  if (act) act.scrollIntoView({ block: "nearest" });
}

// ---------- hero ----------
const hero = ({ crumbs = [], icon, title, lead = "", chips = [] }) => `
  <header class="hero">
    <div class="hero-inner">
      <div class="crumbs">${[["#/home", "Academy"], ...crumbs].map(([h, t]) => (h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join(`<span>${ic("chevron-right")}</span>`)}</div>
      <div class="hero-top">${icon ? `<div class="hero-icon">${ic(icon)}</div>` : ""}<h1>${esc(title)}</h1></div>
      ${lead ? `<p class="lead" style="margin-top:12px">${md(lead)}</p>` : ""}
      ${chips.length ? `<div class="chips">${chips.map(([icon2, t, g]) => `<span class="chip ${g ? "green" : ""}">${ic(icon2)}${esc(t)}</span>`).join("")}</div>` : ""}
    </div>
  </header>`;

const ATTRIB = `<div class="attrib">Icons: <a href="https://primer.style/octicons" target="_blank" rel="noopener">Primer Octicons</a> (<a href="OCTICONS-LICENSE.txt">MIT</a>). Typeface: Mona Sans (<a href="fonts/OFL.txt">OFL</a>). Names and identifiers in examples are fictional. Product behaviour changes: re-check the linked sources before relying on a claim.</div>`;

// ---------- home ----------
function renderHome() {
  const next = P.last && P.last !== "#/home" ? P.last : "";
  const firstOpen = MODULES.find((m) => !modComplete(m)) || MODULES[0];
  const pct = totalLessons ? doneLessons() / totalLessons : 0;
  const triad = [
    ["person", "Authentication", "Who are you? Prove it once, ideally with MFA.", "#/m/mental/0"],
    ["key", "Authorization", "What may you do here? Roles, scopes, policies.", "#/m/mental/0"],
    ["sync", "Provisioning", "Who exists, and when do they disappear? SCIM and lifecycle.", "#/m/protocols/2"],
  ];
  return `
  <header class="hero home-hero">
    <div class="hero-inner">
      <div>
        <h1>Everything a Solutions Engineer needs to know about Identity &amp; Access</h1>
        <p class="lead">From Entra tenants and SAML to GitHub Enterprise Managed Users, Copilot seats and Azure DevOps. Short lessons, labelled flow diagrams, identifier schemas and a customer discovery playbook.</p>
        <div class="chips" style="margin-top:20px">
          <a class="btn btn-primary" href="${next || `#/m/${firstOpen.id}`}">${ic(next ? "play" : "rocket")}${next ? "Continue where you left off" : "Start learning"}</a>
          <a class="btn" href="#/cheatsheet">${ic("file-badge")}Customer cheat sheet</a>
        </div>
      </div>
      <div class="triad" aria-label="The three questions behind every identity conversation">
        ${triad.map(([i, t, d, href]) => `<a class="triad-row" href="${href}" style="text-decoration:none"><span class="ti">${ic(i)}</span><span><b>${t}</b><span>${d}</span></span></a>`).join("")}
      </div>
    </div>
  </header>
  <div class="page page-enter">
    <div class="strip reveal">
      <div class="grow"><div class="lbl"><span>Course progress</span><span>${Math.round(pct * 100)}%</span></div><div class="bar"><i style="--p:${pct}"></i></div></div>
      <div class="facts"><span><b>${doneLessons()}/${totalLessons}</b> lessons</span><span><b>${quizRight()}/${QUIZZES.length}</b> checks right</span><span><b>${Math.round(totalMinutes / 6) / 10}h</b> total</span></div>
    </div>
    <div class="section-title"><h2>How this works</h2><span>Bite-sized, in order, at your pace</span></div>
    <div class="how reveal">
      <div><b>Read</b><span>Plain-English lessons with analogies, precise distinctions and customer talk tracks.</span></div>
      <div><b>Play</b><span>Step through flows, click boxes in the schemas and try the username collision lab.</span></div>
      <div><b>Check</b><span>A quick question per lesson, then flashcards and a quiz arena. Progress saves automatically.</span></div>
    </div>
    <div class="section-title"><h2>Your learning path</h2><span>${MODULES.length} modules · ${totalLessons} lessons</span></div>
    <div class="path">
      ${MODULES.map((m, i) => {
        const d = modDone(m), f = d / m.lessons.length;
        return `<button class="mod-card reveal ${f === 1 ? "complete" : ""}" data-go="#/m/${m.id}" type="button">
          <div class="mi">${ic(f === 1 ? "check" : m.icon)}</div>
          <div><div class="mt">${i + 1}. ${esc(m.title)}</div><div class="ms">${md(m.summary)}</div>
            <div class="mmeta"><span>${ic("hourglass")} ${m.time} min</span><span>${ic("list-unordered")} ${m.lessons.length} lessons</span></div></div>
          ${ring(f, f === 1 ? "✓" : `${Math.round(f * 100)}%`)}
        </button>`;
      }).join("")}
    </div>
    ${ATTRIB}
  </div>`;
}

// ---------- module overview ----------
function renderModule(m) {
  const i = MODULES.indexOf(m);
  const quizzes = QUIZZES.filter((q) => q.mod === m).length;
  const firstTodo = Math.max(0, m.lessons.findIndex((l) => !P.lessons[lessonKey(m, l)]));
  const d = modDone(m);
  return `${hero({
    crumbs: [["", `Module ${i + 1}`]],
    icon: m.icon,
    title: m.title,
    lead: m.summary,
    chips: [["hourglass", `${m.time} min`, true], ["list-unordered", `${m.lessons.length} lessons`], ["question", `${quizzes} quick checks`], ...(d ? [["check-circle", `${d}/${m.lessons.length} done`, true]] : [])],
  })}
  <div class="page page-enter">
    <div class="section-title"><h2>What you'll be able to do</h2></div>
    <div class="outcomes">${(m.outcomes || []).map((o) => `<div class="outcome reveal">${ic("check-circle-fill")}<span>${md(o)}</span></div>`).join("")}</div>
    <div class="section-title"><h2>Lessons</h2><span>Tap any lesson to jump in</span></div>
    <div class="lesson-list">
      ${m.lessons.map((l, li) => {
        const done = P.lessons[lessonKey(m, l)];
        const diagrams = l.blocks.filter((b) => b.t === "diagram").length;
        return `<button type="button" class="lesson-row reveal ${done ? "done" : ""}" data-go="#/m/${m.id}/${li}">
          <span class="ln">${done ? ic("check") : li + 1}</span><span class="lt">${esc(l.title)}</span>
          <span class="lm">${diagrams ? `${diagrams} diagram${diagrams > 1 ? "s" : ""}` : ""}</span>${ic("chevron-right")}
        </button>`;
      }).join("")}
    </div>
    <div class="lesson-foot">
      ${i > 0 ? `<a class="btn btn-ghost" href="#/m/${MODULES[i - 1].id}">${ic("arrow-left")}${esc(MODULES[i - 1].title)}</a>` : ""}
      <span class="spacer"></span>
      <a class="btn btn-primary" href="#/m/${m.id}/${firstTodo}">${ic("play")}${d === 0 ? "Start module" : d === m.lessons.length ? "Review module" : "Continue"}</a>
    </div>
  </div>`;
}

// ---------- blocks ----------
const CALLOUT_ICONS = { tip: "light-bulb", analogy: "heart", warn: "alert", talk: "comment-discussion", ask: "question", new: "sparkle-fill", verified: "verified" };
const cell = (c) =>
  c === "✓" ? `<span class="yes" aria-label="Yes">✓</span>`
  : c === "◐" ? `<span class="part" aria-label="Partly, or integration-specific">◐</span>`
  : c === "—" || c === "-" ? `<span class="no" aria-label="No">—</span>`
  : md(c);
function highlight(src) {
  return esc(src)
    .split("\n")
    .map((line) => {
      let codeText = line, comment = "";
      const m = line.match(/(^|\s)(#\s.*|#$)/);
      if (m) { codeText = line.slice(0, m.index + m[1].length); comment = `<span class="c">${line.slice(m.index + m[1].length)}</span>`; }
      codeText = codeText.replace(/^(\s*-?\s*)([A-Za-z_][\w.-]*)(:)(?=\s|$)/, '$1<span class="k">$2</span>$3').replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="s">$1</span>');
      return codeText + comment;
    })
    .join("\n");
}

function renderBlock(b, ctx) {
  switch (b.t) {
    case "p": return `<p>${md(b.x)}</p>`;
    case "h": return `<h2>${md(b.x)}</h2>`;
    case "list": { const tag = b.ordered ? "ol" : "ul"; return `<${tag}>${b.items.map((x) => `<li>${md(x)}</li>`).join("")}</${tag}>`; }
    case "keys": return `<div class="keypoints"><h4>${ic("goal")}Key takeaways</h4><ul>${b.items.map((x) => `<li>${ic("check-circle-fill")}<span>${md(x)}</span></li>`).join("")}</ul></div>`;
    case "terms": return `<div class="terms">${b.items.map(([t, d]) => `<div class="term"><b>${md(t)}</b><span>${md(d)}</span></div>`).join("")}</div>`;
    case "table": return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways when narrow"><table class="tbl"><thead><tr>${b.head.map((hd) => `<th>${md(hd)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${b.cap ? `<div class="tbl-cap">${md(b.cap)}</div>` : ""}`;
    case "diagram": return `<div class="diagram"><div class="diagram-head"><span class="dh-icon">${ic("zap")}</span><b>${esc(b.title)}</b><span class="hint">${ic("sparkle-fill")}${esc(b.hint || "Interactive")}</span></div><div class="diagram-body" data-dg="${esc(b.id)}"></div></div>`;
    case "quiz": return quizHtml(b, ctx.key);
    case "checklist": {
      const on = new Set(P.prefs.check?.[b.id] || []);
      return `<div class="checklist" data-check="${esc(b.id)}">${b.items.map((x, i) => `<button type="button" class="chk ${on.has(i) ? "on" : ""}" data-i="${i}" aria-pressed="${on.has(i)}"><span class="bx">${ic("check")}</span><span>${md(x)}</span></button>`).join("")}</div>`;
    }
    case "flips": return `<div class="flips">${b.items.map((f) => `<button type="button" class="flip" aria-label="Flip card: ${esc(f.front)}"><div class="fi"><div class="ff"><b>${md(f.front)}</b><small>${f.sub ? `${esc(f.sub)} · ` : ""}${ic("sync")}tap to flip</small></div><div class="fb">${md(f.back)}</div></div></button>`).join("")}</div>`;
    case "code": return `<div class="codeblock"><div class="cb-head">${ic("file-code")}<span>${esc(b.label || "Example")}</span><button type="button" class="cb-copy">${ic("copy")}Copy</button></div><pre><code>${highlight(b.x)}</code></pre></div>`;
    case "sources": return `<div class="srcs"><b>${ic("verified")}Official sources for this lesson</b><ul>${b.links.map(([label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a></li>`).join("")}</ul><div class="checked">Product-specific claims checked ${esc(b.checked)}. Docs change; re-check before committing to a customer.</div></div>`;
    case "callout": {
      const body = Array.isArray(b.x) ? `<ul>${b.x.map((x) => `<li>${md(x)}</li>`).join("")}</ul>` : `<p>${md(b.x)}</p>`;
      return `<div class="callout ${esc(b.k)}"><div class="ci">${ic(CALLOUT_ICONS[b.k] || "info")}</div><div><div class="ct">${esc(b.title)}</div><div class="cbody">${body}</div></div></div>`;
    }
    default: return "";
  }
}

function quizHtml(q, key, { arena = false } = {}) {
  const solved = !arena && P.quiz[key] === true;
  return `<div class="quiz" data-quiz="${esc(key)}" data-a="${q.a}" ${arena ? 'data-arena="1"' : ""}>
    <div class="quiz-head">${ic("question")}${arena ? `${esc(q.mod.title)}` : "Quick check"}${solved ? `<span class="mod-badge" style="margin-left:auto">${ic("check")}Answered</span>` : ""}</div>
    <div class="quiz-q">${md(q.q)}</div>
    <div class="quiz-opts">${q.opts.map((o, i) => `<button type="button" class="opt ${solved && i === q.a ? "correct" : ""}" data-i="${i}" ${solved ? "disabled" : ""}><span class="letter">${LETTERS[i]}</span><span>${md(o)}</span></button>`).join("")}</div>
    <div class="quiz-why-slot" aria-live="polite">${solved ? `<div class="quiz-why"><b>Why:</b> ${md(q.why)}</div>` : ""}</div>
  </div>`;
}

// ---------- lesson ----------
function renderLesson(m, li) {
  const l = m.lessons[li], i = MODULES.indexOf(m);
  const done = !!P.lessons[lessonKey(m, l)];
  const last = li === m.lessons.length - 1;
  const nextHref = !last ? `#/m/${m.id}/${li + 1}` : MODULES[i + 1] ? `#/m/${MODULES[i + 1].id}` : "#/quiz";
  const nextLabel = !last ? "Next lesson" : MODULES[i + 1] ? `Next module: ${MODULES[i + 1].title}` : "Finish in the quiz arena";
  return `${hero({ crumbs: [[`#/m/${m.id}`, `${i + 1}. ${m.title}`], ["", `Lesson ${li + 1}`]], icon: m.icon, title: l.title })}
  <div class="page page-enter">
    <div class="stepper" aria-label="Lessons in this module">${m.lessons.map((x, k) => `<button type="button" class="step-dot ${k === li ? "current" : P.lessons[lessonKey(m, x)] ? "done" : ""}" data-go="#/m/${m.id}/${k}" title="${esc(x.title)}" aria-label="Lesson ${k + 1}: ${esc(x.title)}"></button>`).join("")}</div>
    <div class="lesson-kicker">Lesson ${li + 1} of ${m.lessons.length} · ${esc(m.title)}</div>
    <article class="prose" style="margin-top:14px">
      ${l.blocks.map((b, bi) => `<div class="block reveal">${renderBlock(b, { key: `${m.id}/${l.id}/${bi}` })}</div>`).join("")}
    </article>
    <div class="lesson-foot">
      ${li > 0 ? `<a class="btn btn-ghost" href="#/m/${m.id}/${li - 1}">${ic("arrow-left")}Previous</a>` : `<a class="btn btn-ghost" href="#/m/${m.id}">${ic("arrow-left")}Module overview</a>`}
      <span class="spacer"></span>
      <button type="button" class="btn ${done ? "" : "btn-primary"}" id="completeBtn" data-next="${nextHref}">${ic(done ? "check-circle-fill" : "check")}${done ? esc(nextLabel) : `Mark complete · ${esc(nextLabel)}`}</button>
    </div>
  </div>`;
}

function completeLesson(m, li) {
  const l = m.lessons[li];
  const wasComplete = modComplete(m);
  const k = lessonKey(m, l);
  if (!P.lessons[k]) {
    P.lessons[k] = true;
    save();
    if (!wasComplete && modComplete(m)) {
      confetti(doneLessons() === totalLessons ? 180 : 90);
      toast(doneLessons() === totalLessons ? "You finished the whole academy!" : `Module complete: ${m.title}`, "trophy");
    } else toast("Lesson complete. Nice work!");
  }
}

// ---------- glossary ----------
function renderGlossary() {
  return `${hero({ crumbs: [["", "Glossary"]], icon: "book", title: "Glossary", lead: `${GLOSSARY.length} identity and access terms in plain English. Each one links back to the module that explains it.` })}
  <div class="page page-enter">
    <label class="search">${ic("search")}<input id="glossSearch" placeholder="Search terms, try “NameID”, “externalId” or “tenant”" autocomplete="off" aria-label="Search glossary"></label>
    <div class="gloss" id="glossList"></div>
  </div>`;
}
function fillGlossary(qs = "") {
  const q = qs.trim().toLowerCase();
  const items = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term)).filter((g) => !q || (g.term + " " + g.def).toLowerCase().includes(q));
  let letter = "";
  $("#glossList").innerHTML = items.length
    ? items.map((g) => {
        const L = g.term[0].toUpperCase(), head = L !== letter ? `<div class="letter-h">${(letter = L)}</div>` : "";
        const m = modById(g.mod);
        return `${head}<div class="gloss-item"><b>${esc(g.term)}</b><p>${md(g.def)}</p>${m ? `<a href="#/m/${m.id}">${ic("arrow-right")} ${esc(m.title)}</a>` : ""}</div>`;
      }).join("")
    : `<div class="empty">No terms match “${esc(qs)}”.</div>`;
}

// ---------- flashcards ----------
let FC = null;
function fcDeck(onlyLearning) {
  const all = GLOSSARY.map((g) => ({ ...g, k: g.term }));
  return onlyLearning ? all.filter((c) => !P.cards[c.k]) : all;
}
function renderFlashcards() {
  FC = { deck: fcDeck(false), i: 0, only: false };
  return `${hero({ crumbs: [["", "Flashcards"]], icon: "iterations", title: "Flashcards", lead: "Flip through every key term. Mark the ones you know and drill the rest. Keyboard: **Space** to flip, **← →** to move." })}
  <div class="page page-enter"><div class="fc-wrap" id="fcWrap"></div></div>`;
}
function drawFlashcard() {
  const wrap = $("#fcWrap");
  if (!wrap) return;
  const known = GLOSSARY.filter((g) => P.cards[g.term]).length;
  if (!FC.deck.length) {
    wrap.innerHTML = `<div class="score-card"><div class="big">${ic("trophy")}</div><h2>You know every card!</h2><p>${known} of ${GLOSSARY.length} terms marked as known.</p><button class="btn btn-primary" id="fcAll" type="button">${ic("undo")}Show all cards</button></div>`;
    $("#fcAll").onclick = () => { FC = { deck: fcDeck(false), i: 0, only: false }; drawFlashcard(); };
    return;
  }
  FC.i = (FC.i + FC.deck.length) % FC.deck.length;
  const c = FC.deck[FC.i], m = modById(c.mod), isKnown = !!P.cards[c.k];
  wrap.innerHTML = `
    <div class="seg" id="fcMode">${[["all", `All cards (${GLOSSARY.length})`], ["learning", `Still learning (${GLOSSARY.length - known})`]].map(([v, t]) => `<button type="button" data-v="${v}" class="${(FC.only ? "learning" : "all") === v ? "on" : ""}">${t}</button>`).join("")}</div>
    <div class="flashcard" id="fc" role="button" tabindex="0" aria-label="Flashcard, press space to flip">
      <div class="fc-inner">
        <div class="fc-face fc-front"><span class="fc-tag">${esc(m?.title || "Term")}</span><b>${esc(c.term)}</b></div>
        <div class="fc-face fc-back"><span class="fc-tag">Definition</span><div>${md(c.def)}</div></div>
      </div>
    </div>
    <div class="fc-controls">
      <button class="btn" type="button" id="fcPrev">${ic("arrow-left")}Prev</button>
      <span class="fc-count">${FC.i + 1} / ${FC.deck.length}</span>
      <button class="btn" type="button" id="fcNext">Next${ic("arrow-right")}</button>
    </div>
    <div class="fc-controls">
      <button class="btn btn-ghost btn-sm" type="button" id="fcShuffle">${ic("sync")}Shuffle</button>
      <button class="btn ${isKnown ? "" : "btn-primary"} btn-sm" type="button" id="fcKnow">${ic(isKnown ? "undo" : "check")}${isKnown ? "Mark as still learning" : "I know this one"}</button>
    </div>`;
  const card = $("#fc");
  card.onclick = () => card.classList.toggle("flipped");
  $("#fcPrev").onclick = () => { FC.i--; drawFlashcard(); };
  $("#fcNext").onclick = () => { FC.i++; drawFlashcard(); };
  $("#fcShuffle").onclick = () => { FC.deck.sort(() => Math.random() - 0.5); FC.i = 0; drawFlashcard(); toast("Shuffled", "sync"); };
  $("#fcKnow").onclick = () => {
    if (P.cards[c.k]) delete P.cards[c.k]; else P.cards[c.k] = true;
    save();
    if (FC.only && P.cards[c.k]) FC.deck.splice(FC.i, 1); else FC.i++;
    drawFlashcard();
  };
  $$("#fcMode button").forEach((b) => (b.onclick = () => { FC.only = b.dataset.v === "learning"; FC.deck = fcDeck(FC.only); FC.i = 0; drawFlashcard(); }));
}

// ---------- quiz arena ----------
let QA = null;
function renderArena() {
  return `${hero({ crumbs: [["", "Quiz arena"]], icon: "trophy", title: "Quiz arena", lead: `Test yourself with rounds of 10 questions drawn from all ${QUIZZES.length} quick checks, or focus on one module.` })}
  <div class="page page-enter"><div class="qa-filter" id="qaFilter"></div><div id="qaBody"></div></div>`;
}
function startArena(modId = QA?.modId || "") {
  const pool = QUIZZES.filter((q) => !modId || q.mod.id === modId).sort(() => Math.random() - 0.5).slice(0, 10);
  QA = { modId, pool, i: 0, score: 0, answered: false };
  $("#qaFilter").innerHTML = [["", "All modules"], ...MODULES.map((m) => [m.id, m.title])].map(([id, t]) => `<button type="button" class="chip ${id === modId ? "green" : ""}" data-mod="${id}">${esc(t)}</button>`).join("");
  $$("#qaFilter .chip").forEach((c) => (c.onclick = () => startArena(c.dataset.mod)));
  drawArena();
}
function drawArena() {
  const body = $("#qaBody");
  if (QA.i >= QA.pool.length) {
    const pct = QA.score / QA.pool.length;
    const msg = pct === 1 ? "Perfect round. You're customer-ready!" : pct >= 0.7 ? "Great job! Review the misses and go again." : "Good start. Revisit the modules, then try another round.";
    body.innerHTML = `<div class="score-card page-enter"><div class="big">${QA.score}/${QA.pool.length}</div><h2 style="margin:6px 0">${msg}</h2><div class="chips" style="justify-content:center"><button class="btn btn-primary" id="qaAgain" type="button">${ic("sync")}New round</button>${QA.modId ? `<a class="btn" href="#/m/${QA.modId}">${ic("book")}Review module</a>` : ""}</div></div>`;
    $("#qaAgain").onclick = () => startArena(QA.modId);
    if (pct >= 0.8) confetti(70);
    return;
  }
  const q = QA.pool[QA.i];
  body.innerHTML = `
    <div class="row" style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted);font-weight:600;margin-bottom:8px"><span>Question ${QA.i + 1} of ${QA.pool.length}</span><span>Score ${QA.score}</span></div>
    <div class="bar" style="margin-bottom:16px"><i style="--p:${QA.i / QA.pool.length}"></i></div>
    <div class="page-enter">${quizHtml(q, q.key, { arena: true })}</div>
    <div class="lesson-foot" style="margin-top:18px"><a class="btn btn-ghost btn-sm" href="#/m/${q.mod.id}/${q.li}">${ic("book")}Open the lesson</a><span class="spacer"></span><button class="btn btn-primary" id="qaNext" type="button" disabled>${QA.i === QA.pool.length - 1 ? "See score" : "Next question"}${ic("arrow-right")}</button></div>`;
  $("#qaNext").onclick = () => { QA.i++; QA.answered = false; drawArena(); };
}

// ---------- cheat sheet + sources ----------
function renderCheat() {
  return `${hero({ crumbs: [["", "Customer cheat sheet"]], icon: "file-badge", title: "Customer cheat sheet", lead: "The distinctions, identifiers and discovery questions you'll reach for most, on one page. Verify product specifics against the linked docs before committing." })}
  <div class="page page-enter">
    <div class="cheat">${CHEATSHEET.map((c) => `<div class="cheat-card reveal"><h4>${ic(c.icon || "info")}${esc(c.title)}</h4><ul>${c.items.map((x) => `<li>${md(x)}</li>`).join("")}</ul></div>`).join("")}</div>
    ${ATTRIB}
  </div>`;
}
function renderSources() {
  const groups = MODULES.map((m) => {
    const seen = new Map();
    for (const l of m.lessons) for (const b of l.blocks) if (b.t === "sources") for (const [label, url] of b.links) if (!seen.has(url)) seen.set(url, label);
    return { m, links: [...seen] };
  });
  return `${hero({
    crumbs: [["", "Sources & checks"]], icon: "verified", title: "Sources & checks",
    lead: "Every product-specific claim in this course was checked against the vendor's own documentation on **18 Dec 2026**. This list is the trail. Standards (SAML, OIDC, OAuth, SCIM) cite the standards bodies.",
    chips: [["verified", "Official sources only", true], ["history", "Checked 18 Dec 2026"]],
  })}
  <div class="page page-enter">
    <div class="callout warn"><div class="ci">${ic("alert")}</div><div><div class="ct">How to use this page</div><div class="cbody"><p>Identity products change often, and a few claims here are deliberately stated as <b>conditional</b> because the docs are. Before you promise a customer something specific (a supported IdP, a username rule, a Copilot plan), open the linked page and re-check it.</p></div></div></div>
    <div style="margin-top:22px">${groups.map(({ m, links }) => `<div class="src-group"><h3>${esc(m.title)}</h3><ul>${links.map(([url, label]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a></li>`).join("")}</ul></div>`).join("")}</div>
    ${ATTRIB}
  </div>`;
}

// ---------- interactions (delegated) ----------
view.addEventListener("click", (e) => {
  const t = e.target;
  const go = t.closest("[data-go]");
  if (go) { location.hash = go.dataset.go; return; }

  const opt = t.closest(".opt");
  if (opt && !opt.disabled) return answer(opt);

  const flip = t.closest(".flip");
  if (flip) return flip.classList.toggle("on");

  const chk = t.closest(".chk");
  if (chk) {
    const id = chk.parentElement.dataset.check, i = +chk.dataset.i;
    chk.classList.toggle("on");
    chk.setAttribute("aria-pressed", chk.classList.contains("on"));
    P.prefs.check ||= {};
    const set = new Set(P.prefs.check[id] || []);
    chk.classList.contains("on") ? set.add(i) : set.delete(i);
    P.prefs.check[id] = [...set];
    save();
    const all = $$(".chk", chk.parentElement);
    if (all.every((c) => c.classList.contains("on"))) toast("Checklist complete!", "checklist");
    return;
  }

  const copy = t.closest(".cb-copy");
  if (copy) {
    const text = copy.closest(".codeblock").querySelector("code").textContent;
    copyText(text).then((ok) => toast(ok ? "Copied to clipboard" : "Copy not available here", ok ? "copy" : "alert"));
    return;
  }

  const complete = t.closest("#completeBtn");
  if (complete && ROUTE.name === "lesson") {
    completeLesson(ROUTE.mod, ROUTE.li);
    location.hash = complete.dataset.next;
  }
});
function answer(opt) {
  const box = opt.closest(".quiz"), key = box.dataset.quiz, a = +box.dataset.a, i = +opt.dataset.i, arena = !!box.dataset.arena;
  const q = QUIZZES.find((x) => x.key === key);
  const slot = $(".quiz-why-slot", box);
  if (i === a) {
    opt.classList.add("correct");
    $$(".opt", box).forEach((o) => (o.disabled = true));
    slot.innerHTML = `<div class="quiz-why"><b>${ic("check-circle-fill")} Correct!</b> ${md(q.why)}</div>`;
    const first = arena ? !QA.answered : true;
    if (arena && first) QA.score++;
    if (!arena || first) { P.quiz[key] = true; save(); }
    if (!arena) toast("Correct!", "check-circle-fill");
  } else {
    opt.classList.add("wrong");
    opt.disabled = true;
    if (arena) {
      $$(".opt", box).forEach((o) => { o.disabled = true; if (+o.dataset.i === a) o.classList.add("correct"); });
      slot.innerHTML = `<div class="quiz-why"><b>Not quite.</b> ${md(q.why)}</div>`;
    } else {
      slot.innerHTML = `<div class="quiz-why"><b>Not quite. Have another go.</b> Think about what the lesson said above.</div>`;
    }
    if (P.quiz[key] !== true) { P.quiz[key] = false; save(); }
  }
  if (arena) { QA.answered = true; $("#qaNext").disabled = false; }
  renderSide(ROUTE);
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (ROUTE?.name === "flashcards" && FC) {
    if (e.key === " ") { e.preventDefault(); $("#fc")?.classList.toggle("flipped"); }
    else if (e.key === "ArrowRight") { FC.i++; drawFlashcard(); }
    else if (e.key === "ArrowLeft") { FC.i--; drawFlashcard(); }
  }
});

// ---------- reveal + diagrams ----------
let io = null;
function enhance() {
  const reveals = $$(".reveal", view);
  if (RM() || !("IntersectionObserver" in window)) reveals.forEach((r) => r.classList.add("in"));
  else {
    io?.disconnect();
    io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { root: main, rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    reveals.forEach((r, i) => { r.style.transitionDelay = `${Math.min(i % 6, 5) * 40}ms`; io.observe(r); });
  }
  requestAnimationFrame(() => {
    $$("[data-dg]", view).forEach((el) => {
      const spec = SPECS[el.dataset.dg];
      if (!spec) { el.innerHTML = `<div class="empty">Diagram unavailable.</div>`; return; }
      try { mountDiagram(el, spec); } catch (err) { el.innerHTML = `<div class="empty">Diagram failed to load: ${esc(err.message)}</div>`; }
    });
  });
}

// ---------- router ----------
let ROUTE = null;
const PAGE_NAMES = ["glossary", "flashcards", "quiz", "cheatsheet", "sources"];
function parse(hash) {
  const parts = (hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "m") {
    const mod = modById(parts[1]);
    if (!mod) return { name: "home" };
    if (parts[2] === undefined) return { name: "module", mod };
    const li = Math.min(Math.max(parseInt(parts[2], 10) || 0, 0), mod.lessons.length - 1);
    return { name: "lesson", mod, li };
  }
  if (PAGE_NAMES.includes(parts[0])) return { name: parts[0] };
  return { name: "home" };
}
const TITLES = { home: SHORT, glossary: "Glossary", flashcards: "Flashcards", quiz: "Quiz arena", cheatsheet: "Customer cheat sheet", sources: "Sources & checks" };

function render() {
  ROUTE = parse(location.hash);
  const r = ROUTE;
  shell.classList.remove("nav-open");
  renderSide(r);
  let html = "";
  if (r.name === "module") html = renderModule(r.mod);
  else if (r.name === "lesson") html = renderLesson(r.mod, r.li);
  else if (r.name === "glossary") html = renderGlossary();
  else if (r.name === "flashcards") html = renderFlashcards();
  else if (r.name === "quiz") html = renderArena();
  else if (r.name === "cheatsheet") html = renderCheat();
  else if (r.name === "sources") html = renderSources();
  else html = renderHome();
  view.innerHTML = html;
  main.scrollTop = 0;
  $(".topbar b").textContent = r.mod ? r.mod.title : TITLES[r.name];
  document.title = r.name === "home" ? TITLE : `${r.name === "lesson" ? r.mod.lessons[r.li].title : r.mod ? r.mod.title : TITLES[r.name]} · ${SHORT}`;

  if (r.name === "glossary") { fillGlossary(); $("#glossSearch").oninput = (e) => fillGlossary(e.target.value); }
  if (r.name === "flashcards") drawFlashcard();
  if (r.name === "quiz") startArena(QA?.modId || "");
  if (r.name === "lesson" || r.name === "module") {
    const h = location.hash;
    if (P.last !== h) { P.last = h; save(); }
  }
  enhance();
}

// ---------- boot ----------
$("#menuBtn").innerHTML = ic("three-bars");
$("#menuBtn").onclick = () => shell.classList.toggle("nav-open");
$("#scrim").onclick = () => shell.classList.remove("nav-open");
side.addEventListener("click", (e) => { if (e.target.closest("a.nav-item, a.brand")) shell.classList.remove("nav-open"); });
window.addEventListener("hashchange", render);

await loadProgress();
applyTheme();
render();
