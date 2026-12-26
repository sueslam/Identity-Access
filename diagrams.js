import { ic, esc, md, RM } from "./util.js";

// ---------- shared helpers ----------
const ul = (a) => `<ul>${a.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`;
const setPanel = (el, icon, title, body) => {
  el.innerHTML = `<b class="t">${ic(icon)}${esc(title)}</b>${body}`;
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
};
const seg = (items, on, attr = "data-v") =>
  `<div class="seg">${items.map(([v, label]) => `<button type="button" ${attr}="${esc(v)}" class="${v === on ? "on" : ""}">${esc(label)}</button>`).join("")}</div>`;
let UID = 0;

// ---------- box and arrow graph ----------
function graph(el, spec) {
  const uid = `g${++UID}`;
  const nodes = spec.rows.flat();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = spec.edges || [];
  const outs = (id) => edges
    .filter((e) => e[0] === id || (e[3]?.both && e[1] === id))
    .map((e) => `${e[0] === id ? "→" : "←"} ${byId.get(e[0] === id ? e[1] : e[0]).t}${e[2] ? `: ${e[2]}` : ""}`);
  const nodeBtn = (n) => `<button type="button" class="gnode k-${esc(n.k || "app")}" data-id="${esc(n.id)}"><span class="gi">${ic(n.i || "dot-fill")}</span><b>${esc(n.t)}</b>${n.s ? `<small>${esc(n.s)}</small>` : ""}${outs(n.id).length ? `<span class="g-out">${outs(n.id).map(esc).join("<br>")}</span>` : ""}</button>`;
  el.innerHTML = `<div class="graph">
    <svg class="g-links" aria-hidden="true"><defs><marker id="${uid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs><g class="paths"></g></svg>
    ${spec.rows.map((row) => `<div class="g-row">${row.map(nodeBtn).join("")}</div>`).join("")}
    <div class="g-labels"></div>
  </div><div class="dg-panel" aria-live="polite"></div>`;
  const root = el.querySelector(".graph");
  const paths = root.querySelector(".paths");
  const labelBox = root.querySelector(".g-labels");
  const panel = el.querySelector(".dg-panel");
  let hot = new Set();

  labelBox.innerHTML = edges.map((e) => (e[2] ? `<span class="g-label">${esc(e[2])}</span>` : "")).join("");
  const labelEls = [...labelBox.children];

  const draw = () => {
    if (!root.isConnected) return;
    const R = root.getBoundingClientRect();
    if (!R.width) return;
    const stack = R.width < 520;
    root.classList.toggle("stack", stack);
    if (stack) { paths.innerHTML = ""; return; }
    const rect = (id) => {
      const b = root.querySelector(`[data-id="${CSS.escape(id)}"]`).getBoundingClientRect();
      return { l: b.left - R.left, t: b.top - R.top, w: b.width, h: b.height, cx: b.left - R.left + b.width / 2, cy: b.top - R.top + b.height / 2 };
    };
    const plan = edges.map(([a, b]) => {
      const A = rect(a), B = rect(b);
      const sameRow = Math.abs(A.cy - B.cy) < Math.min(A.h, B.h) * 0.6;
      let sa, sb;
      if (sameRow) { [sa, sb] = A.cx < B.cx ? ["r", "l"] : ["l", "r"]; }
      else if (B.cy > A.cy) { sa = "b"; sb = "t"; }
      else { sa = "t"; sb = "b"; }
      return { a, b, A, B, sa, sb, sameRow };
    });
    const count = new Map(), seen = new Map();
    const slotKey = (id, s) => `${id}:${s}`;
    plan.forEach((p) => { count.set(slotKey(p.a, p.sa), (count.get(slotKey(p.a, p.sa)) || 0) + 1); count.set(slotKey(p.b, p.sb), (count.get(slotKey(p.b, p.sb)) || 0) + 1); });
    const anchor = (id, side, box) => {
      const k = slotKey(id, side), n = count.get(k), i = seen.get(k) || 0;
      seen.set(k, i + 1);
      const f = (i + 1) / (n + 1);
      if (side === "t") return { x: box.l + box.w * f, y: box.t, i, n };
      if (side === "b") return { x: box.l + box.w * f, y: box.t + box.h, i, n };
      if (side === "l") return { x: box.l, y: box.t + box.h * f, i, n };
      return { x: box.l + box.w, y: box.t + box.h * f, i, n };
    };
    let html = "";
    plan.forEach((p, k) => {
      const [, , , opt = {}] = edges[k];
      const s = anchor(p.a, p.sa, p.A), e = anchor(p.b, p.sb, p.B);
      let d, lx, ly;
      if (p.sameRow) {
        const mx = (s.x + e.x) / 2;
        d = Math.abs(s.y - e.y) < 2 ? `M${s.x},${s.y} H${e.x}` : `M${s.x},${s.y} H${mx} V${e.y} H${e.x}`;
        lx = mx; ly = Math.min(s.y, e.y) - 13;
      } else {
        const my = (s.y + e.y) / 2 + (s.i - (s.n - 1) / 2) * 9;
        d = Math.abs(s.x - e.x) < 2 ? `M${s.x},${s.y} V${e.y}` : `M${s.x},${s.y} V${my} H${e.x} V${e.y}`;
        lx = (s.x + e.x) / 2; ly = Math.abs(s.x - e.x) < 2 ? (s.y + e.y) / 2 : my;
      }
      html += `<path class="${opt.dash ? "dash" : ""} ${hot.has(k) ? "hot" : ""}" d="${d}" marker-end="url(#${uid})" ${opt.both ? `marker-start="url(#${uid})"` : ""}/>`;
      if (labelEls[k]) { labelEls[k].style.left = `${lx}px`; labelEls[k].style.top = `${ly}px`; }
    });
    paths.innerHTML = html;
  };
  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  const ro = new ResizeObserver(() => (root.isConnected ? schedule() : ro.disconnect()));
  ro.observe(root);
  document.fonts?.ready.then(schedule);
  schedule();

  const pick = (id) => {
    const n = byId.get(id);
    root.querySelectorAll(".gnode").forEach((b) => b.classList.toggle("sel", b.dataset.id === id));
    hot = new Set(edges.map((e, k) => (e[0] === id || e[1] === id ? k : -1)).filter((k) => k >= 0));
    schedule();
    const flow = edges
      .filter((e) => e[0] === id || e[1] === id)
      .map((e) => (e[0] === id ? `**To ${byId.get(e[1]).t}**${e[2] ? `: ${e[2]}` : ""}` : `**From ${byId.get(e[0]).t}**${e[2] ? `: ${e[2]}` : ""}`));
    setPanel(panel, n.i || "info", n.t, `${n.d ? `<p>${md(n.d)}</p>` : ""}${n.items ? ul(n.items) : ""}${flow.length ? `<div class="dg-sub-h" style="margin-top:8px;font-size:12px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.06em">Arrows</div>${ul(flow)}` : ""}`);
  };
  root.addEventListener("click", (e) => { const b = e.target.closest(".gnode"); if (b) pick(b.dataset.id); });
  if (spec.intro) {
    panel.innerHTML = `<b class="t">${ic("info")}How to read this</b><p>${md(spec.intro)}</p>`;
  } else pick(nodes.find((n) => n.d)?.id || nodes[0].id);
}

// ---------- step-through sequence flow ----------
function seq(el, spec) {
  const A = spec.actors, n = A.length;
  const idx = new Map(A.map((a, i) => [a.id, i]));
  const steps = spec.steps;
  el.innerHTML = `<div class="seq" style="--n:${n}">
    <div class="seq-head">${A.map((a) => `<div class="seq-actor k-${esc(a.k || "app")}">${ic(a.i || "dot-fill")}<span>${esc(a.t)}</span>${a.s ? `<small>${esc(a.s)}</small>` : ""}</div>`).join("")}</div>
    <div class="seq-body">
      ${A.map((_, i) => `<i class="life" style="--i:${i};--n:${n}"></i>`).join("")}
      ${steps.map((s, k) => {
        if (s.at) {
          const a = idx.get(s.at);
          const w = s.t.length > 26 && n > 2 ? 2 : 1;
          const start = w === 2 && a === n - 1 ? a - 1 : a;
          return `<button type="button" class="seq-row" data-k="${k}" style="--n:${n}"><div class="seq-note" style="--a:${start + 1};--w:${w}"><span class="sn">${k + 1}</span>${esc(s.t)}</div></button>`;
        }
        const a = idx.get(s.from), b = idx.get(s.to);
        const lo = Math.min(a, b), hi = Math.max(a, b);
        return `<button type="button" class="seq-row" data-k="${k}" style="--n:${n}"><div class="seq-arrow ${b < a ? "rtl" : ""} ${s.dash ? "dash" : ""}" style="--a:${lo + 1};--b:${hi + 2};--span:${hi - lo + 1}"><span class="seq-lbl"><span class="sn">${k + 1}</span>${esc(s.t)}</span><span class="seq-line"></span></div></button>`;
      }).join("")}
    </div>
    <div class="seq-controls">
      <button class="btn btn-sm" type="button" data-c="prev">${ic("arrow-left")}Back</button>
      <span class="seq-count"></span>
      <button class="btn btn-sm btn-primary" type="button" data-c="next">Next${ic("arrow-right")}</button>
      <button class="btn btn-sm btn-ghost" type="button" data-c="play">${ic("play")}Play</button>
    </div>
    <div class="dg-panel" aria-live="polite"></div>
  </div>`;
  const rows = [...el.querySelectorAll(".seq-row")];
  const panel = el.querySelector(".dg-panel");
  const count = el.querySelector(".seq-count");
  const playBtn = el.querySelector('[data-c="play"]');
  let cur = 0, timer = 0;
  const show = (k) => {
    cur = Math.max(0, Math.min(steps.length - 1, k));
    rows.forEach((r, i) => { r.classList.toggle("on", i === cur); r.classList.toggle("past", i < cur); });
    count.textContent = `Step ${cur + 1} of ${steps.length}`;
    const s = steps[cur];
    setPanel(panel, "workflow", `${cur + 1}. ${s.t}`, `${s.d ? `<p>${md(s.d)}</p>` : ""}${s.warn ? `<p><strong>Watch out:</strong> ${md(s.warn)}</p>` : ""}`);
  };
  const stop = () => { clearInterval(timer); timer = 0; playBtn.innerHTML = `${ic("play")}Play`; };
  const play = () => {
    if (timer) return stop();
    if (cur >= steps.length - 1) show(0);
    playBtn.innerHTML = `${ic("x")}Stop`;
    timer = setInterval(() => {
      if (!el.isConnected || cur >= steps.length - 1) return stop();
      show(cur + 1);
    }, RM() ? 3200 : 2400);
  };
  el.addEventListener("click", (e) => {
    const row = e.target.closest(".seq-row");
    if (row) { stop(); return show(+row.dataset.k); }
    const c = e.target.closest("[data-c]")?.dataset.c;
    if (c === "next") { stop(); show(cur + 1); }
    else if (c === "prev") { stop(); show(cur - 1); }
    else if (c === "play") play();
  });
  show(0);
}

// ---------- decision tree ----------
function decision(el, spec) {
  let trail = [];
  let at = spec.start;
  const draw = () => {
    const node = spec.nodes[at];
    const crumbs = trail.length ? `<div class="dt-trail">${trail.map(([, label]) => `<span>${esc(label)}</span>`).join("")}</div>` : "";
    if (node.r) {
      const r = node.r;
      el.innerHTML = `${crumbs}<div class="dt-result"><b>${ic(r.i || "check-circle-fill")}${esc(r.t)}</b>${r.d ? `<p>${md(r.d)}</p>` : ""}${r.items ? ul(r.items) : ""}</div>
        <div class="dg-row" style="margin-top:12px"><button class="btn btn-sm" type="button" data-a="back">${ic("arrow-left")}Back</button><button class="btn btn-sm btn-ghost" type="button" data-a="reset">${ic("undo")}Start over</button></div>`;
    } else {
      el.innerHTML = `${crumbs}<div class="dt-q">${md(node.q)}</div>${node.hint ? `<div class="dt-hint">${md(node.hint)}</div>` : ""}
        <div class="dt-opts">${node.opts.map(([label, next], i) => `<button class="btn btn-sm" type="button" data-i="${i}">${esc(label)}</button>`).join("")}</div>
        ${trail.length ? `<div class="dg-row" style="margin-top:12px"><button class="btn btn-sm btn-ghost" type="button" data-a="back">${ic("arrow-left")}Back</button><button class="btn btn-sm btn-ghost" type="button" data-a="reset">${ic("undo")}Start over</button></div>` : ""}`;
    }
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.a === "reset") { trail = []; at = spec.start; return draw(); }
    if (b.dataset.a === "back") { const prev = trail.pop(); if (prev) at = prev[0]; return draw(); }
    if (b.dataset.i !== undefined) {
      const [label, next] = spec.nodes[at].opts[+b.dataset.i];
      trail.push([at, label]);
      at = next;
      draw();
    }
  });
  draw();
}

// ---------- identifier lineage schema ----------
const ROLE = { key: "stable key", login: "sign-in name", display: "display only", gen: "generated", ctx: "tenant context", hr: "HR attribute" };
function lineage(el, spec) {
  const fields = spec.cols.flatMap((c) => c.fields.map((f) => ({ ...f, col: c })));
  const byId = new Map(fields.map((f) => [f.id, f]));
  const adj = new Map(fields.map((f) => [f.id, new Set()]));
  fields.forEach((f) => (f.rel || []).forEach((r) => { if (adj.has(r)) { adj.get(f.id).add(r); adj.get(r).add(f.id); } }));
  el.innerHTML = `${spec.person ? `<div class="dg-row" style="margin-bottom:10px"><span class="chip green">${ic("person")}${esc(spec.person)}</span></div>` : ""}
    <div class="lin-tools"><span class="lbl">Highlight role</span>${seg([["all", "All"], ...Object.entries(ROLE)], "all", "data-role")}</div>
    <div class="lin">${spec.cols.map((c) => `<div class="lin-col"><h6>${ic(c.i || "dot-fill")}${esc(c.t)}</h6><div class="sub">${esc(c.s || "")}</div>${c.fields.map((f) => `<button type="button" class="field" data-id="${esc(f.id)}"><span class="fn"><span>${esc(f.n)}</span><span class="role ${esc(f.role)}">${esc(ROLE[f.role] || f.role)}</span></span><span class="fv">${esc(f.v)}</span></button>`).join("")}</div>`).join("")}</div>
    <div class="dg-panel" aria-live="polite"></div>`;
  const panel = el.querySelector(".dg-panel");
  let role = "all", sel = null;
  const paint = () => {
    el.querySelectorAll(".field").forEach((b) => {
      const f = byId.get(b.dataset.id);
      b.classList.toggle("dim", role !== "all" && f.role !== role);
      b.classList.toggle("sel", b.dataset.id === sel);
      b.classList.toggle("rel", sel !== null && b.dataset.id !== sel && adj.get(sel).has(b.dataset.id));
    });
  };
  const pick = (id) => {
    sel = id;
    const f = byId.get(id);
    const rel = [...adj.get(id)].map((r) => byId.get(r));
    setPanel(panel, "id-badge", `${f.n} (${f.col.t})`, `<p>${md(f.d)}</p>${rel.length ? `<p><strong>Related values:</strong> ${rel.map((r) => `${esc(r.n)} in ${esc(r.col.t)}`).join("; ")}</p>` : ""}<p><span class="role ${esc(f.role)}">${esc(ROLE[f.role] || f.role)}</span></p>`);
    paint();
  };
  el.addEventListener("click", (e) => {
    const f = e.target.closest(".field");
    if (f) return pick(f.dataset.id);
    const s = e.target.closest("[data-role]");
    if (s) { role = s.dataset.role; el.querySelectorAll("[data-role]").forEach((b) => b.classList.toggle("on", b === s)); paint(); }
  });
  panel.innerHTML = `<b class="t">${ic("info")}How to read this</b><p>${md(spec.intro || "Click any value to see what it is for and which other values it travels with.")}</p>`;
}

// ---------- product role matrix ----------
const MARK = { y: ["●", "Core role", "y"], p: ["◐", "Partial, optional or integration-specific", "p"], n: ["○", "Not its job", "n"] };
function matrix(el, spec) {
  el.innerHTML = `<div class="lin-tools"><span class="lbl">Highlight products that are a core</span>${seg([["", "Any"], ...spec.cols.map((c, i) => [String(i), c])], "", "data-col")}</div>
    <div class="tbl-wrap" tabindex="0" role="region" aria-label="Role matrix, scrolls sideways when narrow"><table class="tbl mx"><thead><tr><th>Product</th>${spec.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
    <tbody>${spec.rows.map((r, i) => `<tr class="mx-row" data-i="${i}" tabindex="0"><td>${esc(r.t)}${r.s ? `<div class="mx-note">${esc(r.s)}</div>` : ""}</td>${r.cells.map((c) => `<td><span class="mx-mark ${MARK[c][2]}" aria-label="${esc(MARK[c][1])}">${MARK[c][0]}</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="legend"><span><i style="--c:var(--g6)"></i>● core role</span><span><i style="--c:var(--rust)"></i>◐ partial or integration-specific</span><span><i style="--c:var(--muted)"></i>○ not its job</span></div>
    <div class="dg-panel" aria-live="polite"><b class="t">${ic("info")}How to read this</b><p>${md(spec.intro || "Click a row for the nuance behind the dots.")}</p></div>`;
  const panel = el.querySelector(".dg-panel");
  const rows = [...el.querySelectorAll(".mx-row")];
  const pickRow = (tr) => {
    rows.forEach((r) => r.classList.toggle("sel", r === tr));
    const r = spec.rows[+tr.dataset.i];
    setPanel(panel, "info", r.t, `<p>${md(r.d)}</p>${r.items ? ul(r.items) : ""}`);
  };
  el.addEventListener("click", (e) => {
    const c = e.target.closest("[data-col]");
    if (c) {
      el.querySelectorAll("[data-col]").forEach((b) => b.classList.toggle("on", b === c));
      rows.forEach((tr, i) => tr.classList.toggle("dim", c.dataset.col !== "" && spec.rows[i].cells[+c.dataset.col] !== "y"));
      return;
    }
    const tr = e.target.closest(".mx-row");
    if (tr) pickRow(tr);
  });
  el.addEventListener("keydown", (e) => {
    const tr = e.target.closest?.(".mx-row");
    if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickRow(tr); }
  });
}

// ---------- username collision lab ----------
// Models the documented Enterprise Managed Users rules for member-style identifiers only.
function stemOf(raw) {
  let s = raw.trim();
  if (s.includes("\\")) s = s.split("\\").pop();
  else if (s.includes("@")) s = s.split("@")[0];
  return s.replace(/[^A-Za-z0-9]/g, "-");
}
function lab(el, spec) {
  el.innerHTML = `<div class="lab">
    <div>
      <label for="lab-in">SCIM userName values (one per line, in provisioning order)</label>
      <textarea id="lab-in" spellcheck="false"></textarea>
      <div class="lab-presets">${spec.presets.map((p, i) => `<button class="btn btn-sm" type="button" data-p="${i}">${esc(p.name)}</button>`).join("")}</div>
      <label for="lab-code">Enterprise shortcode (3 to 8 letters or digits)</label>
      <input id="lab-code" type="text" maxlength="8" value="octo" autocomplete="off">
      <div style="margin-top:8px">${seg([["39", "github.com (39 chars)"], ["30", "GHE.com (30 chars)"]], "39", "data-lim")}</div>
    </div>
    <div><div class="lab-out" aria-live="polite"></div></div>
  </div>
  <div class="dg-panel"><b class="t">${ic("info")}What this models</b><p>${md(spec.note)}</p></div>`;
  const ta = el.querySelector("#lab-in"), code = el.querySelector("#lab-code"), out = el.querySelector(".lab-out");
  let limit = 39;
  const run = () => {
    const short = code.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "xxx";
    const lines = ta.value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 40);
    const taken = new Map();
    let created = 0, bad = 0;
    const rows = lines.map((raw) => {
      if (/#EXT#/i.test(raw)) return `<div class="lab-row skip"><span><code>${esc(raw)}</code></span><span class="res" style="background:var(--surface-3);border:1px solid var(--border-strong)">Not modelled</span><span class="why">Guest (#EXT#) UPNs are special-cased by GitHub's docs, which show several of them collapsing to the same stem as a member. Test guests in a sandbox enterprise.</span></div>`;
      const stem = stemOf(raw);
      const login = `${stem}_${short}`;
      let res = "Created", why = "", ok = true;
      if (!stem) { ok = false; res = "Invalid"; why = "Nothing left after normalization."; }
      else if (/^-|-$/.test(stem)) { ok = false; res = "Not created"; why = "A username cannot start or end with a dash."; }
      else if (/--/.test(stem)) { ok = false; res = "Not created"; why = "A username cannot contain two consecutive dashes."; }
      else if (login.length > limit) { ok = false; res = "400 too long"; why = `${login.length} characters including the underscore and shortcode; the limit is ${limit}. GitHub fails the request instead of truncating.`; }
      else if (taken.has(login.toLowerCase())) { ok = false; res = "409 conflict"; why = `Same normalized username as an earlier user (${esc(taken.get(login.toLowerCase()))}). Only the first user is created; this one cannot sign in.`; }
      else taken.set(login.toLowerCase(), raw);
      if (ok) created++; else bad++;
      return `<div class="lab-row ${ok ? "ok" : "bad"}"><span><code>${esc(raw)}</code> → <code>${esc(stem ? login : "(none)")}</code></span><span class="res">${res}</span>${why ? `<span class="why">${why}</span>` : ""}</div>`;
    });
    out.innerHTML = rows.length ? `${rows.join("")}<div class="mx-note" style="margin-top:4px">${created} created · ${bad} problem${bad === 1 ? "" : "s"}</div>` : `<div class="empty">Add a few identifiers or pick an example.</div>`;
  };
  const load = (i) => { const p = spec.presets[i]; ta.value = p.text; code.value = p.code || "octo"; run(); };
  el.addEventListener("click", (e) => {
    const p = e.target.closest("[data-p]");
    if (p) return load(+p.dataset.p);
    const l = e.target.closest("[data-lim]");
    if (l) { limit = +l.dataset.lim; el.querySelectorAll("[data-lim]").forEach((b) => b.classList.toggle("on", b === l)); run(); }
  });
  ta.addEventListener("input", run);
  code.addEventListener("input", run);
  load(0);
}

const RENDER = { graph, seq, decision, lineage, matrix, lab };
export function mountDiagram(el, spec) {
  const fn = RENDER[spec.type];
  if (!fn) throw new Error(`Unknown diagram type "${spec.type}"`);
  fn(el, spec);
}
