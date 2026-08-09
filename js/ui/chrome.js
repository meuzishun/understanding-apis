/* The furniture around the plot: stage rail, growth counters, flow tabs. */

import { TIMELINE } from '../core/timeline.js';
import { $, el, state, stage, flowsAt, render } from './state.js';
import { go } from './nav.js';
import { text } from './copy.js';

/* Bring the active stage into view by scrolling the rail and nothing else.
   scrollIntoView walks up to the document, which drags the masthead off
   screen when the rail is not its own scroll container. */
function keepInView(box, item){
  const b = box.getBoundingClientRect(), r = item.getBoundingClientRect();
  if (box.scrollHeight > box.clientHeight) {
    if (r.top < b.top) box.scrollTop += r.top - b.top;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
  }
  if (box.scrollWidth > box.clientWidth) {
    if (r.left < b.left) box.scrollLeft += r.left - b.left;
    else if (r.right > b.right) box.scrollLeft += r.right - b.right;
  }
}

function renderRail(){
  const rail = $('#rail');
  rail.textContent = '';
  rail.appendChild(el('div','rail-h', text('rail.heading')));
  const maxNodes = Math.max(...TIMELINE.map(s => s.metrics.nodes));
  TIMELINE.forEach(s => {
    const b = el('button','stg' + (s.index < state.i ? ' done' : s.index > state.i ? ' future' : ''));
    b.setAttribute('aria-current', s.index === state.i ? 'true' : 'false');
    b.appendChild(el('span','num', String(s.index).padStart(2,'0')));
    const wrap = el('span');
    wrap.appendChild(el('span','nm', s.name));
    wrap.appendChild(el('span','tag', s.tag));
    b.appendChild(wrap);
    const bar = el('span','bar'); const fill = el('i');
    fill.style.width = Math.round(100 * s.metrics.nodes / maxNodes) + '%';
    bar.appendChild(fill); b.appendChild(bar);
    b.onclick = () => go(s.index);
    rail.appendChild(b);
    if (s.index === state.i) requestAnimationFrame(() => keepInView(rail, b));
  });
}

function renderStats(){
  const m = stage().metrics, prev = state.i ? TIMELINE[state.i-1].metrics : { nodes:0, depth:0, entries:0 };
  const host = $('#stats'); host.textContent = '';
  [[text('stats.nodes'), m.nodes, m.nodes > prev.nodes],[text('stats.depth'), m.depth, m.depth > prev.depth],[text('stats.entries'), m.entries, m.entries > prev.entries]]
    .forEach(([label, v, up]) => {
      const d = el('div','stat' + (up ? ' up' : ''));
      d.appendChild(el('b','', String(v)));
      d.appendChild(el('span','', label));
      host.appendChild(d);
    });
}

function renderFlowTabs(){
  const host = $('#flows'); host.textContent = '';
  const s = stage();
  flowsAt(s).forEach(f => {
    const b = el('button');
    b.setAttribute('role','tab');
    b.setAttribute('aria-selected', f.id === state.flow ? 'true' : 'false');
    b.appendChild(document.createTextNode(f.tab));
    const d = s.diff[f.id];
    const touched = d && (d.isNew || d.changes.length);
    if (touched && s.index > 0) b.appendChild(el('span','new', d.isNew ? text('tab.new') : text('tab.changed')));
    b.onclick = () => { state.flow = f.id; state.sel = null; state.animate = false; render(); };
    host.appendChild(b);
  });
  host.style.display = state.view === 'forest' ? 'none' : '';
}

export { renderRail, renderStats, renderFlowTabs };
