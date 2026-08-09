/* Draws one call tree as box-drawing text. Indentation is the whole point:
   a child is drawn under its parent because the parent calls it. */

import { at } from '../core/tree.js';
import { kindOf } from '../data/kinds.js';
import { el, state, render } from './state.js';

function renderTree(root, opts){
  opts = opts || {};
  const wrap = el('div','tree');
  const status = opts.status || {}, moves = opts.moves || {};
  let order = 0;
  (function walk(node, prefix, isLast, isRoot){
    const row = el('div','row');
    const key = opts.keyPrefix ? opts.keyPrefix + '|' + node.label : node.label;
    const twine = isRoot ? '' : prefix + (isLast ? '└── ' : '├── ');
    const collapsed = state.collapsed.has(key) && node.children.length;

    if (twine) { const tw = el('span','tw', twine); row.appendChild(tw); }

    const st = status[node.label];
    const b = el('button','nd k-' + kindOf(node.label) + (st && st !== 'same' && st !== 'new' ? ' s-' + st : ''), node.label);
    if (st === 'grew') b.classList.add('grew');
    if (state.sel === node.label) b.dataset.sel = '1';
    b.style.setProperty('--i', order++);
    b.onclick = () => { state.sel = state.sel === node.label ? null : node.label; state.animate = false; render(); };
    row.appendChild(b);

    /* fold control sits after the label so the connector grid stays exact */
    if (node.children.length && opts.foldable !== false) {
      const c = el('button','caret', collapsed ? '▸' : '▾');
      c.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Collapse ') + node.label);
      c.onclick = e => { e.stopPropagation(); state.collapsed.has(key) ? state.collapsed.delete(key) : state.collapsed.add(key); state.animate = false; render(); };
      row.appendChild(c);
    }
    if (st === 'moved' && moves[node.label] && opts.notes !== false) {
      row.appendChild(el('span','note-tag','was under ' + moves[node.label]));
    }
    if (collapsed) {
      let n = 0; (function cnt(x){ x.children.forEach(c => { n++; cnt(c); }); })(node);
      row.appendChild(el('span','fold','… ' + n + ' hidden'));
    }
    wrap.appendChild(row);

    if (!collapsed) {
      const childPrefix = isRoot ? '' : prefix + (isLast ? '    ' : '│   ');
      node.children.forEach((c, i) => walk(c, childPrefix, i === node.children.length - 1, false));
    }
  })(root, '', true, true);
  return wrap;
}

/* removed nodes are drawn into the "before" tree by label lookup */
function renderBefore(prevRoot, removedSet){
  return renderTree(prevRoot, {
    status: Object.fromEntries([...removedSet].map(l => [l, 'removed'])),
    keyPrefix:'before', foldable:false
  });
}

function subtree(root, label){
  try { return at(root, label); } catch (e) { return null; }
}

export { renderTree, renderBefore, subtree };
