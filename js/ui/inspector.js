/* The docked panel that answers "what is this node, and why is it here". */

import { META } from '../data/content.js';
import { kindOf, KIND_LABEL } from '../data/kinds.js';
import { $, el, state } from './state.js';
import { text } from './copy.js';

function renderInspector(){
  const host = $('#insp'); host.textContent = '';
  if (!state.sel) {
    host.appendChild(el('div','hint', text('inspector.hint')));
    return;
  }
  const m = META[state.sel];
  host.appendChild(el('div','chip', KIND_LABEL[kindOf(state.sel)]));
  const body = el('div','body');
  body.appendChild(el('div','lbl', state.sel));
  body.appendChild(el('div','txt', m ? m.t : text('inspector.fallback')));
  host.appendChild(body);
}

export { renderInspector };
