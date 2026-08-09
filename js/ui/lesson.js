/* The right-hand column: the argument for the stage, and the list of
   structural differences — read off the diff, never authored by hand. */

import { $, el, stage, flowsAt } from './state.js';

function hl(src){
  const esc = src.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return esc.replace(/(\/\/[^\n]*)|('[^'\n]*')|\b(const|let|async|await|function|return|class|new|export|import|from|if|throw|static|try|catch|this)\b/g,
    (mm, c, s, k) => c ? '<i class="c-com">' + c + '</i>' : s ? '<i class="c-str">' + s + '</i>' : '<i class="c-key">' + k + '</i>');
}

function changeList(s){
  const ul = el('ul','changes');
  const seenNewFlow = [];
  flowsAt(s).forEach(f => {
    const d = s.diff[f.id];
    if (d && d.isNew && s.index > 0) seenNewFlow.push(f);
  });
  seenNewFlow.forEach(f => {
    const li = el('li','flow');
    li.appendChild(el('span','m','★'));
    const t = el('span');
    t.innerHTML = 'new entry point <b>' + f.tab + '</b> <span class="u">— born at the current level of maturity</span>';
    li.appendChild(t); ul.appendChild(li);
  });
  const order = { move:0, add:1, rename:2, remove:3 };
  /* the same edit applied to several flows is one lesson, not several */
  const merged = new Map();
  flowsAt(s).forEach(f => {
    const d = s.diff[f.id];
    if (!d || d.isNew) return;
    d.changes.forEach(c => {
      const key = [c.type, c.node, c.ref, c.from].join('|');
      if (merged.has(key)) merged.get(key).flows.push(f);
      else merged.set(key, { c, flows:[f] });
    });
  });
  const rows = [...merged.values()].map(m => [m.flows, m.c]);
  rows.sort((a, b) => order[a[1].type] - order[b[1].type]);
  if (!rows.length && !seenNewFlow.length) {
    const li = el('li'); li.appendChild(el('span','m','·'));
    li.appendChild(el('span','','Structure unchanged — only names and file locations moved.'));
    ul.appendChild(li);
  }
  rows.slice(0, 24).forEach(([fs, c]) => {
    const li = el('li', c.type);
    const glyph = { add:'+', move:'→', rename:'✎', remove:'−' }[c.type];
    li.appendChild(el('span','m', glyph));
    const t = el('span');
    const flowTag = flowsAt(s).length < 2 ? ''
      : ' <span class="u">[' + (fs.length > 1 ? fs.length + ' flows' : fs[0].tab) + ']</span>';
    if (c.type === 'add') t.innerHTML = '<b>' + c.node + '</b> <span class="u">' + (c.ref ? 'under ' + c.ref : 'as the new root') + '</span>' + flowTag;
    if (c.type === 'move') t.innerHTML = '<b>' + c.node + '</b> <span class="u">moved from ' + (c.from || 'the root') + ' → ' + (c.ref || 'the root') + '</span>' + flowTag;
    if (c.type === 'rename') t.innerHTML = '<span class="u">' + c.from + ' →</span> <b>' + c.node + '</b>' + flowTag;
    if (c.type === 'remove') t.innerHTML = '<b>' + c.node + '</b> <span class="u">removed</span>' + flowTag;
    li.appendChild(t); ul.appendChild(li);
  });
  if (rows.length > 24) {
    const li = el('li'); li.appendChild(el('span','m','·'));
    li.appendChild(el('span','', (rows.length - 24) + ' more — see the tree'));
    ul.appendChild(li);
  }
  return ul;
}

function renderLesson(){
  const s = stage(), host = $('#lesson'); host.textContent = '';
  const eb = el('div','eyebrow');
  eb.appendChild(el('span','','Stage ' + String(s.index).padStart(2,'0')));
  eb.appendChild(el('span','sep','/'));
  eb.appendChild(el('span','', s.tag));
  host.appendChild(eb);
  host.appendChild(el('h2','', s.name));
  host.appendChild(el('p','thesis', s.thesis));
  const prose = el('div','prose');
  s.prose.forEach(p => { const n = el('p'); n.innerHTML = p; prose.appendChild(n); });
  host.appendChild(prose);

  host.appendChild(el('div','sec-h', s.index ? 'What changed from stage ' + (s.index - 1) : 'How to read this'));
  if (s.index) host.appendChild(changeList(s));
  else {
    const lg = el('div','prose'); const p = el('p');
    p.innerHTML = 'Indentation means <b>calls</b>. Siblings mean <b>separate responsibilities of the same parent</b>. From stage 1 on, this panel lists every structural difference from the previous stage — computed from the trees themselves, not written by hand.';
    lg.appendChild(p); host.appendChild(lg);
  }
  const legend = el('div','legend');
  [['li-add','added'],['li-move','moved / re-parented'],['li-ren','renamed'],['li-grew','gained children'],['li-obs','wraps, does not return']]
    .forEach(([c, t]) => { const sp = el('span'); sp.appendChild(el('i', c)); sp.appendChild(document.createTextNode(t)); legend.appendChild(sp); });
  host.appendChild(legend);

  const kept = el('div','kept');
  kept.appendChild(el('div','kh', s.index ? 'What did not have to change' : 'Before you start'));
  kept.appendChild(el('p','', s.kept));
  host.appendChild(kept);

  if (s.code) {
    const d = el('details','code');
    const sum = el('summary'); sum.appendChild(document.createTextNode(s.code.label));
    d.appendChild(sum);
    const pre = el('pre','code'); pre.innerHTML = hl(s.code.text);
    d.appendChild(pre); host.appendChild(d);
  }
  const keys = el('div','keys');
  keys.innerHTML = '<kbd>←</kbd> <kbd>→</kbd> stage &nbsp;·&nbsp; <kbd>T</kbd> tree &nbsp;·&nbsp; <kbd>B</kbd> before/after &nbsp;·&nbsp; <kbd>F</kbd> forest &nbsp;·&nbsp; <kbd>D</kbd> focus changes';
  host.appendChild(keys);
}

export { hl, changeList, renderLesson };
