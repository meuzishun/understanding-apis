/* The three ways of looking at a stage: the tree, the tree beside its
   predecessor, and the whole forest at once. */

import { TIMELINE } from '../core/timeline.js';
import { changeScope } from '../core/diff.js';
import { FLOWS } from '../data/flows.js';
import { el, state, flowsAt } from './state.js';
import { renderTree, renderBefore, subtree } from './tree-view.js';

function viewEvolve(s){
  const box = el('div');
  const f = FLOWS.find(x => x.id === state.flow);
  if (f && f.request) {
    const r = el('div','req');
    const m = f.request.match(/^([A-Z]+)\s(\S+)(.*)$/);
    if (m) {
      r.appendChild(el('span','verb', m[1]));
      r.appendChild(document.createTextNode(' ' + m[2].split('?')[0]));
      const q = (m[2].includes('?') ? '?' + m[2].split('?')[1] : '') + m[3];
      if (q) r.appendChild(el('span','q', q));
    } else r.textContent = f.request;
    box.appendChild(r);
  }
  const d = s.diff[state.flow] || {};
  const t = renderTree(s.flows[state.flow], { status:d.status, moves:d.moves });
  if (state.dim) t.classList.add('dimmed');
  if (state.animate) t.classList.add('anim');
  box.appendChild(t);
  return box;
}

function viewCompare(s){
  const box = el('div');
  const d = s.diff[state.flow];
  const prevFlows = s.index ? TIMELINE[s.index - 1].flows : {};
  const prevRoot = prevFlows[state.flow];
  if (!prevRoot) {
    box.appendChild(el('div','req','A new entry point — nothing to compare it against yet.'));
    box.appendChild(renderTree(s.flows[state.flow], { status:d.status }));
    return box;
  }
  const anchor = changeScope(s, state.flow);
  if (!anchor) {
    box.appendChild(el('div','req','This flow did not change at this stage. Try the tab marked with changes.'));
    box.appendChild(renderTree(s.flows[state.flow], { status:d.status }));
    return box;
  }
  const rev = {}; for (const k in (s.renames || {})) rev[s.renames[k]] = k;
  let beforeLabel = rev[anchor] !== undefined ? rev[anchor] : anchor;
  let beforeNode = subtree(prevRoot, beforeLabel);
  if (!beforeNode) {
    let cur = d.curIdx.get(anchor).parent;
    while (cur && !beforeNode) {
      const l = rev[cur] !== undefined ? rev[cur] : cur;
      beforeNode = subtree(prevRoot, l);
      cur = d.curIdx.get(cur).parent;
    }
    /* a brand-new root (middleware) has no counterpart: show the old tree entire */
    if (!beforeNode) beforeNode = prevRoot;
  }
  const afterNode = subtree(s.flows[state.flow], anchor);
  const removed = new Set(d.changes.filter(c => c.type === 'remove').map(c => c.node));

  const cmp = el('div','cmp');
  const L = el('div'), R = el('div');
  const lh = el('h4'); lh.appendChild(document.createTextNode('Before — stage ' + (s.index - 1) + ' '));
  lh.appendChild(el('em','', TIMELINE[s.index-1].name)); L.appendChild(lh);
  const rh = el('h4'); rh.appendChild(document.createTextNode('After — stage ' + s.index + ' '));
  rh.appendChild(el('em','', s.name)); R.appendChild(rh);
  L.appendChild(beforeNode ? renderBefore(beforeNode, removed) : el('div','tree','(new)'));
  R.appendChild(renderTree(afterNode, { status:d.status, moves:d.moves, keyPrefix:'after', foldable:false, notes:false }));
  cmp.appendChild(L); cmp.appendChild(R);
  box.appendChild(cmp);
  const help = el('div','req','Scoped to the smallest subtree containing every change. Switch to Tree for the whole picture.');
  box.appendChild(help);
  return box;
}

function viewForest(s){
  const box = el('div','forest');
  flowsAt(s).forEach(f => {
    const g = el('div','grove' + (f.id === 'cross' ? ' cross' : ''));
    const h = el('h3');
    h.appendChild(el('span','entry', f.id === 'cross' ? '◇ ' : '▸ '));
    h.appendChild(document.createTextNode(f.title));
    g.appendChild(h);
    g.appendChild(el('p','gsub', f.id === 'cross' ? 'No caller, no return value — and true of every path above.' : f.request));
    const d = s.diff[f.id] || {};
    g.appendChild(renderTree(s.flows[f.id], { status:d.status, moves:d.moves, keyPrefix:'forest-' + f.id }));
    box.appendChild(g);
  });
  return box;
}

export { viewEvolve, viewCompare, viewForest };
