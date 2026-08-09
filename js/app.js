/* Entry point: wires the pieces together, owns the one render pass,
   and binds the controls. Everything it needs is already computed. */

import { TIMELINE } from './core/timeline.js';
import { $, state, stage, setRenderer } from './ui/state.js';
import { renderRail, renderStats, renderFlowTabs } from './ui/chrome.js';
import { renderLesson } from './ui/lesson.js';
import { renderInspector } from './ui/inspector.js';
import { viewEvolve, viewCompare, viewForest } from './ui/views.js';
import { go, readHash, writeHash } from './ui/nav.js';
import { copy, text } from './ui/copy.js';

function render(){
  const s = stage();
  if (!s.flows[state.flow]) state.flow = s.focus;
  renderRail(); renderStats(); renderFlowTabs(); renderLesson(); renderInspector();
  document.querySelectorAll('.seg button').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.view === state.view ? 'true' : 'false'));
  $('#dimBtn').setAttribute('aria-pressed', state.dim ? 'true' : 'false');
  $('#prevBtn').disabled = state.i === 0;
  $('#nextBtn').disabled = state.i === TIMELINE.length - 1;
  $('#nextBtn').textContent = state.i === TIMELINE.length - 1 ? text('toolbar.end') : text('toolbar.next');
  const plot = $('#plot'); plot.textContent = '';
  plot.appendChild(state.view === 'forest' ? viewForest(s) : state.view === 'compare' ? viewCompare(s) : viewEvolve(s));
  state.animate = false;
  writeHash();
}
setRenderer(render);

/* The markup ships with readable defaults so the page is never blank;
   this replaces them with whatever content/ui.md currently says. */
document.querySelectorAll('[data-copy]').forEach(n => { n.innerHTML = copy(n.dataset.copy); });

document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { state.view = b.dataset.view; state.animate = false; render(); });
$('#dimBtn').onclick = () => { state.dim = !state.dim; state.animate = false; render(); };
$('#prevBtn').onclick = () => go(state.i - 1);
$('#nextBtn').onclick = () => go(state.i + 1);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (e.key === 'ArrowRight') { go(state.i + 1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { go(state.i - 1); e.preventDefault(); }
  else if (k === 'f') { state.view = state.view === 'forest' ? 'evolve' : 'forest'; render(); }
  else if (k === 'b' || k === 'c') { state.view = state.view === 'compare' ? 'evolve' : 'compare'; render(); }
  else if (k === 't') { state.view = 'evolve'; render(); }
  else if (k === 'd') { state.dim = !state.dim; render(); }
});

try { readHash(); render(); }
catch (err) {
  const e = document.createElement('div'); e.className = 'err';
  e.textContent = 'Render failed: ' + err.message + '\n' + err.stack;
  document.body.prepend(e);
}
