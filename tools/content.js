#!/usr/bin/env node
/* content/*.md  →  js/data/content.js
   The markdown is the source of truth. This is the only thing that
   understands its layout, and it fails loudly rather than emitting a
   half-built site: a malformed tree or a node with no note stops here,
   naming the file and the line. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseTree } from './ascii.js';
import { toHtml } from './inline.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const problems = [];
const fail = (where, msg) => problems.push(where + ': ' + msg);

/* ── markdown shredding ─────────────────────────────────────── */

/* Split on '## ' headings, ignoring any that sit inside a code fence. */
function splitSections(text){
  const out = [];
  let cur = null, fenced = false;
  text.split('\n').forEach(line => {
    if (line.startsWith('```')) fenced = !fenced;
    if (!fenced && line.startsWith('## ')) {
      cur = { heading: line.slice(3).trim(), lines: [] };
      out.push(cur);
    } else if (cur) cur.lines.push(line);
  });
  return out.map(s => ({ heading: s.heading, body: s.lines.join('\n').trim() }));
}

function frontmatter(text, where){
  if (!text.startsWith('---')) { fail(where, 'no frontmatter block'); return [{}, text]; }
  const end = text.indexOf('\n---', 3);
  if (end < 0) { fail(where, 'frontmatter is never closed'); return [{}, text]; }
  const fm = {};
  text.slice(4, end).split('\n').forEach(line => {
    if (!line.trim()) return;
    const i = line.indexOf(':');
    if (i < 0) return fail(where, 'frontmatter line is not "key: value": ' + line);
    fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  });
  return [fm, text.slice(end + 4)];
}

const stripComments = t => t.replace(/<!--[\s\S]*?-->/g, '');
const paragraphs = body => body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

/* pull the contents of a single fenced block */
function fence(body, where){
  const m = body.match(/```[a-z]*\n([\s\S]*?)\n?```/);
  if (!m) { fail(where, 'expected a ``` code block'); return ''; }
  return m[1];
}

/* ── stages ─────────────────────────────────────────────────── */
function parseStage(file){
  const where = 'content/stages/' + file;
  const [fm, body] = frontmatter(stripComments(read('content/stages/' + file)), where);
  const stage = {
    slug: fm.slug || file.replace(/^\d+-|\.md$/g, ''),
    name: fm.name, tag: fm.tag, focus: fm.focus,
    thesis: '', prose: [], kept: '', code: null, renames: null, trees: {}
  };
  ['name', 'tag', 'focus'].forEach(k => { if (!fm[k]) fail(where, 'frontmatter is missing "' + k + '"'); });

  splitSections(body).forEach(sec => {
    const h = sec.heading;
    if (h === 'Thesis') stage.thesis = toHtml(sec.body);
    else if (h === 'Prose') stage.prose = paragraphs(sec.body).map(toHtml);
    else if (h === 'Kept') stage.kept = toHtml(sec.body);
    else if (h === 'Renames') {
      stage.renames = {};
      sec.body.split('\n').filter(l => l.trim()).forEach(line => {
        const m = line.replace(/^-\s*/, '').split('→');
        if (m.length !== 2) return fail(where, 'rename needs "old → new": ' + line);
        stage.renames[m[0].trim()] = m[1].trim();
      });
    }
    else if (h.startsWith('Tree:')) {
      const id = h.slice(5).trim();
      /* the parser already names the file, so push its message unprefixed */
      try { stage.trees[id] = parseTree(fence(sec.body, where + ' ' + h), where + ' ' + h); }
      catch (e) { problems.push(e.message); }
    }
    else if (h.startsWith('Code:')) {
      stage.code = { label: h.slice(5).trim(), text: fence(sec.body, where + ' ' + h) };
    }
    else fail(where, 'unknown section "## ' + h + '"');
  });

  if (!stage.thesis) fail(where, 'no ## Thesis');
  if (!stage.prose.length) fail(where, 'no ## Prose');
  if (!stage.kept) fail(where, 'no ## Kept');
  return stage;
}

const stageFiles = fs.readdirSync(path.join(root, 'content/stages'))
  .filter(f => f.endsWith('.md')).sort();
const STAGES = stageFiles.map(parseStage);

const seen = new Set();
STAGES.forEach(s => {
  if (seen.has(s.slug)) fail('content/stages', 'duplicate slug "' + s.slug + '"');
  seen.add(s.slug);
});

/* ── notes ──────────────────────────────────────────────────── */
const META = {};
{
  const where = 'content/notes.md';
  let kind = null;
  let label = null, buf = [];
  const flush = () => {
    if (label) {
      if (!buf.join(' ').trim()) fail(where, 'note "' + label + '" is empty');
      META[label] = { k: kind, t: buf.join('\n').trim() };
    }
    label = null; buf = [];
  };
  stripComments(read('content/notes.md')).split('\n').forEach(line => {
    if (line.startsWith('## ')) { flush(); kind = line.slice(3).trim(); }
    else if (line.startsWith('### ')) { flush(); label = line.slice(4).trim(); }
    else if (label) buf.push(line);
  });
  flush();
}

/* ── entry points ───────────────────────────────────────────── */
const FLOWS = splitSections(stripComments(read('content/flows.md'))).map(sec => {
  const f = { id: sec.heading };
  sec.body.split('\n').forEach(line => {
    const m = line.match(/^-\s*(\w+):\s*(.*)$/);
    if (m) f[m[1]] = m[2];
  });
  ['tab', 'title', 'request'].forEach(k => {
    if (f[k] === undefined) fail('content/flows.md', 'flow "' + f.id + '" is missing "' + k + '"');
  });
  return f;
});

/* ── interface copy ─────────────────────────────────────────── */
const UI = {};
splitSections(stripComments(read('content/ui.md'))).forEach(sec => {
  UI[sec.heading] = toHtml(sec.body);
});

/* ── checks that need everything at once ────────────────────── */
const flowIds = new Set(FLOWS.map(f => f.id));
STAGES.forEach(s => {
  if (!flowIds.has(s.focus)) fail(s.slug, 'focus "' + s.focus + '" is not an entry point in flows.md');
  Object.keys(s.trees).forEach(id => {
    if (!flowIds.has(id)) fail(s.slug, '## Tree: ' + id + ' is not an entry point in flows.md');
  });
});

/* every label the site can draw needs a note — the inspector depends on it */
const missing = new Set();
STAGES.forEach(s => Object.values(s.trees).forEach(function walk(n){
  if (!META[n.label]) missing.add(n.label);
  n.children.forEach(walk);
}));
if (missing.size) fail('content/notes.md', 'no note for: ' + [...missing].join(', '));

if (problems.length) {
  console.error('\ncontent build failed:\n');
  problems.forEach(p => console.error('  ' + p));
  console.error('');
  process.exit(1);
}

/* ── emit ───────────────────────────────────────────────────── */
const out = `/* GENERATED by tools/content.js — do not edit.
   The source of truth is content/*.md. Run \`npm run content\`. */

export const STAGES = ${JSON.stringify(STAGES)};

export const META = ${JSON.stringify(META)};

export const FLOWS = ${JSON.stringify(FLOWS)};

export const UI = ${JSON.stringify(UI)};
`;
fs.writeFileSync(path.join(root, 'js/data/content.js'), out);

const nodes = STAGES.reduce((a, s) => a + Object.values(s.trees)
  .reduce((b, r) => { let n = 0; (function w(x){ n++; x.children.forEach(w); })(r); return b + n; }, 0), 0);
console.log('content: ' + STAGES.length + ' stages, ' + nodes + ' declared nodes, ' +
  Object.keys(META).length + ' notes, ' + FLOWS.length + ' flows, ' + Object.keys(UI).length + ' ui strings');
