/* Moving between stages, and the deep link that names where you are. */

import { TIMELINE } from '../core/timeline.js';
import { $, state, render } from './state.js';

function go(i, view){
  if (i < 0 || i >= TIMELINE.length) return;
  const s = TIMELINE[i];
  state.i = i; state.sel = null; state.animate = true;
  state.flow = s.focus && s.flows[s.focus] ? s.focus : Object.keys(s.flows)[0];
  if (view) state.view = view;
  render();
  $('#plot').scrollTop = 0;
}

/* deep links: #s=8&v=forest&f=list */
function readHash(){
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const i = parseInt(h.get('s'), 10);
  if (!isNaN(i) && i >= 0 && i < TIMELINE.length) state.i = i;
  const v = h.get('v'); if (['evolve','compare','forest'].includes(v)) state.view = v;
  const s = TIMELINE[state.i];
  const f = h.get('f');
  state.flow = f && s.flows[f] ? f : (s.flows[s.focus] ? s.focus : Object.keys(s.flows)[0]);
  if (h.get('d') === '1') state.dim = true;
}

function writeHash(){
  const h = 's=' + state.i + '&v=' + state.view + '&f=' + state.flow + (state.dim ? '&d=1' : '');
  history.replaceState(null, '', '#' + h);
}

export { go, readHash, writeHash };
