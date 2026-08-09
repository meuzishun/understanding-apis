#!/usr/bin/env node
/* Every word the site can say, laid out in reading order with an address
   beside it. Reviewers quote the address; edits land in content/*.md.
   Addresses are built from stage slugs, never stage numbers, so inserting
   or reordering a stage never invalidates feedback already given. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAGES, META, FLOWS, UI } from '../js/data/content.js';
import { draw } from './ascii.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const words = s => String(s).replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean).length;

/* a block of content with its address in the margin */
const block = (id, html, cls) =>
  `<div class="blk ${cls || ''}"><code class="id" title="click to copy">${esc(id)}</code>` +
  `<div class="bd">${html}</div></div>`;

const count = root => { let n = 0; (function w(x){ n++; x.children.forEach(w); })(root); return n; };
const depth = root => { let d = 0; (function w(x, k){ d = Math.max(d, k); x.children.forEach(c => w(c, k + 1)); })(root, 1); return d; };

/* ── stages ─────────────────────────────────────────────────── */
const stageHtml = STAGES.map((s, i) => {
  const out = [];
  const w = words(s.thesis) + words(s.kept) + s.prose.reduce((a, p) => a + words(p), 0);
  out.push(`<section id="${s.slug}">`);
  out.push(`<div class="eyebrow"><span>Stage ${String(i).padStart(2, '0')}</span><span class="sep">/</span><span>${esc(s.tag)}</span></div>`);
  out.push(`<h2>${esc(s.name)}</h2>`);
  out.push(`<p class="meta">${w} words · file <code>content/stages/${String(i).padStart(2, '0')}-${s.slug}.md</code> · addresses begin <code>${s.slug}.</code></p>`);

  out.push(block(s.slug + '.thesis', `<p class="thesis">${s.thesis}</p>`));
  s.prose.forEach((p, n) => out.push(block(s.slug + '.p' + (n + 1), `<p>${p}</p>`)));
  out.push(block(s.slug + '.kept', `<p class="kept"><b>What did not have to change —</b> ${s.kept}</p>`));

  if (s.renames) {
    const rows = Object.entries(s.renames)
      .map(([a, b]) => `<div class="rn"><code>${esc(a)}</code><span>→</span><code>${esc(b)}</code></div>`).join('');
    out.push(block(s.slug + '.renames', `<div class="renames"><h3>Renames</h3>${rows}</div>`));
  }

  const declared = Object.keys(s.trees);
  FLOWS.forEach(f => {
    if (declared.includes(f.id)) {
      const t = s.trees[f.id];
      out.push(block(s.slug + '.tree.' + f.id,
        `<h3>Tree: ${esc(f.tab)} <span class="tiny">${count(t)} nodes · depth ${depth(t)}</span></h3>` +
        `<pre class="tree">${esc(draw(t))}</pre>`));
    }
  });
  const inherited = FLOWS.filter(f => !declared.includes(f.id) &&
    STAGES.slice(0, i).some(p => p.trees[f.id]));
  if (inherited.length) {
    out.push(`<p class="inherit">Carried forward unchanged: ${inherited.map(f => esc(f.tab)).join(', ')}.</p>`);
  }

  if (s.code) {
    out.push(block(s.slug + '.code',
      `<h3>Code: <code>${esc(s.code.label)}</code></h3><pre class="code">${esc(s.code.text)}</pre>`));
  }
  out.push('</section>');
  return out.join('\n');
}).join('\n');

/* ── node notes ─────────────────────────────────────────────── */
const byKind = {};
for (const label in META) (byKind[META[label].k] ||= []).push(label);
const notesHtml = Object.keys(byKind).sort().map(kind =>
  `<div class="kind"><h3>${esc(kind)} <span class="tiny">${byKind[kind].length}</span></h3>` +
  byKind[kind].map(label =>
    block('note.' + label, `<p><code class="nd">${esc(label)}</code> ${esc(META[label].t)}</p>`, 'note')
  ).join('') + '</div>').join('\n');

/* ── entry points and interface copy ────────────────────────── */
const flowsHtml = FLOWS.map(f =>
  block('flow.' + f.id, `<p><b>${esc(f.tab)}</b> — ${esc(f.title)}<br><code>${esc(f.request)}</code></p>`, 'note')
).join('');

const uiHtml = Object.keys(UI).map(k => block('ui.' + k, `<p>${UI[k]}</p>`, 'note')).join('');

/* ── page ───────────────────────────────────────────────────── */
const totalWords = STAGES.reduce((a, s) =>
  a + words(s.thesis) + words(s.kept) + s.prose.reduce((b, p) => b + words(p), 0), 0);

const page = `<title>Growing a REST API — content for review</title>
<style>
:root{
  --paper:#F4F5F7; --card:#FFFFFF; --ink:#171A20; --ink-2:#4B5361; --ink-3:#858D9B;
  --line:#DCE0E7; --accent:#2438B8; --accent-soft:#E4E7FA; --mark:#8A4A06;
  --mono:ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;
  --serif:Charter,"Iowan Old Style","Palatino Linotype",Georgia,serif;
  --sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){
  --paper:#0F1216; --card:#171B22; --ink:#E8EBF1; --ink-2:#A8B2C0; --ink-3:#6C7686;
  --line:#262E39; --accent:#93A2FF; --accent-soft:#1C2440; --mark:#F2B468;
}}
:root[data-theme="dark"]{
  --paper:#0F1216; --card:#171B22; --ink:#E8EBF1; --ink-2:#A8B2C0; --ink-3:#6C7686;
  --line:#262E39; --accent:#93A2FF; --accent-soft:#1C2440; --mark:#F2B468;
}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--serif);font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased}
.wrap{max-width:1080px;margin:0 auto;padding:48px 28px 120px}
header.top{border-bottom:2px solid var(--ink);padding-bottom:22px;margin-bottom:14px}
header.top h1{font-family:var(--mono);font-size:23px;font-weight:600;letter-spacing:-.02em;margin:0 0 10px;text-wrap:balance}
header.top p{margin:0;color:var(--ink-2);max-width:64ch}
.how{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--accent);padding:14px 18px;margin:22px 0 40px;font-size:14.5px;color:var(--ink-2)}
.how b{color:var(--ink)}
.how code{background:var(--accent-soft);color:var(--accent);padding:1px 5px;border-radius:3px}
nav.toc{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:2px 18px;margin:0 0 52px;font-family:var(--sans);font-size:13px}
nav.toc a{color:var(--ink-2);text-decoration:none;display:flex;gap:8px;padding:3px 0;border-bottom:1px solid transparent}
nav.toc a:hover{color:var(--accent);border-bottom-color:var(--line)}
nav.toc i{font-style:normal;color:var(--ink-3);font-family:var(--mono);font-size:11px}
section{margin:0 0 64px;scroll-margin-top:20px}
.eyebrow{font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-3);display:flex;gap:8px;margin-bottom:6px}
.eyebrow .sep{opacity:.5}
h2{font-size:30px;line-height:1.15;margin:0 0 6px;letter-spacing:-.02em;text-wrap:balance}
h3{font-family:var(--sans);font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin:0 0 8px}
h3 .tiny{font-weight:400;letter-spacing:0;text-transform:none;font-family:var(--mono);font-size:11px;opacity:.8}
/* filenames and node labels keep their own casing — USERREPOSITORY.JS is unreadable */
h3 code{text-transform:none;letter-spacing:0;font-size:11.5px;background:var(--card);border:1px solid var(--line);border-radius:3px;padding:1px 5px;color:var(--ink-2)}
p.meta{font-family:var(--mono);font-size:11.5px;color:var(--ink-3);margin:0 0 22px}
p.meta code{background:none;color:var(--ink-3)}
.blk{display:grid;grid-template-columns:172px minmax(0,1fr);gap:20px;padding:9px 0;align-items:start}
.blk:hover .id{color:var(--accent);border-color:var(--accent)}
.id{font-family:var(--mono);font-size:11px;color:var(--ink-3);border:1px solid transparent;border-radius:3px;padding:2px 5px;justify-self:start;cursor:pointer;user-select:all;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.bd{min-width:0}
.bd p{margin:0 0 4px;max-width:66ch}
.thesis{font-size:18px;line-height:1.5;color:var(--ink);border-left:3px solid var(--accent);padding-left:14px}
.kept{background:var(--card);border:1px solid var(--line);padding:11px 14px;font-size:15px}
.kept b{font-family:var(--sans);font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
.bd code{font-family:var(--mono);font-size:.86em;background:var(--card);border:1px solid var(--line);border-radius:3px;padding:1px 4px}
.bd em{font-style:italic}
pre{font-family:var(--mono);font-size:12px;line-height:1.65;background:var(--card);border:1px solid var(--line);border-radius:4px;padding:14px 16px;overflow-x:auto;margin:0}
pre.tree{font-size:12.5px}
.renames h3{margin-bottom:6px}
.rn{display:flex;gap:10px;align-items:center;font-family:var(--mono);font-size:12px;padding:2px 0;flex-wrap:wrap}
.rn span{color:var(--mark)}
.inherit{grid-column:1/-1;font-family:var(--sans);font-size:12.5px;color:var(--ink-3);margin:4px 0 0 192px;font-style:italic}
.note .bd p{max-width:78ch;font-size:15px;color:var(--ink-2)}
.note code.nd{background:var(--accent-soft);border-color:transparent;color:var(--accent);font-weight:600}
.kind{margin:0 0 30px}
.kind>h3{border-bottom:1px solid var(--line);padding-bottom:5px;margin-bottom:8px}
hr.major{border:none;border-top:2px solid var(--ink);margin:70px 0 34px}
@media (max-width:720px){
  .blk{grid-template-columns:1fr;gap:4px}
  .id{font-size:10.5px}
  .inherit{margin-left:0}
  h2{font-size:25px}
}
@media print{
  body{background:#fff}
  .how,nav.toc{display:none}
  section{break-inside:avoid-page}
}
</style>

<div class="wrap">
<header class="top">
  <h1>Growing a REST API — content for review</h1>
  <p>Everything the site can say, in the order it says it. ${STAGES.length} stages, ${totalWords} words of prose, ${Object.keys(META).length} node notes, ${Object.keys(UI).length} interface strings.</p>
</header>

<div class="how">
  <b>How to comment.</b> Every block has an address in the left margin — click one to select it, then quote it in your notes. For example: <code>repository.p2</code> is the second paragraph of the Repository stage, <code>note.queryDatabase()</code> is that node's inspector text, <code>caching.tree.single</code> is the drawing itself. Addresses are built from stage names, not numbers, so they stay valid if stages get reordered or inserted.
</div>

<nav class="toc">
${STAGES.map((s, i) => `<a href="#${s.slug}"><i>${String(i).padStart(2, '0')}</i>${esc(s.name)}</a>`).join('\n')}
<a href="#notes"><i>··</i>Node notes</a>
<a href="#flows"><i>··</i>Entry points</a>
<a href="#ui"><i>··</i>Interface copy</a>
</nav>

${stageHtml}

<hr class="major">
<section id="notes">
<h2>Node notes</h2>
<p class="meta">Shown in the inspector when a reader clicks a node. Plain text — no formatting. Source: <code>content/notes.md</code></p>
${notesHtml}
</section>

<hr class="major">
<section id="flows">
<h2>Entry points</h2>
<p class="meta">The tabs across the top of the canvas. Source: <code>content/flows.md</code></p>
${flowsHtml}
</section>

<hr class="major">
<section id="ui">
<h2>Interface copy</h2>
<p class="meta">Buttons, headings and captions. <code>{braces}</code> are placeholders the code fills in. Source: <code>content/ui.md</code></p>
${uiHtml}
</section>
</div>

<script>
document.querySelectorAll('.id').forEach(n => n.onclick = () => {
  navigator.clipboard && navigator.clipboard.writeText(n.textContent);
  const was = n.textContent;
  n.textContent = 'copied';
  setTimeout(() => { n.textContent = was; }, 700);
});
</script>
`;

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/review.html'), page);
console.log('dist/review.html  ' + (page.length / 1024).toFixed(1) + ' kB  (' +
  totalWords + ' words of prose, ' + Object.keys(META).length + ' notes)');
