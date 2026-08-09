/* The docked panel that answers "what is this node, and why is it here". */

import { META, kindOf, KIND_LABEL } from '../data/meta.js';
import { $, el, state } from './state.js';

function renderInspector(){
  const host = $('#insp'); host.textContent = '';
  if (!state.sel) {
    host.appendChild(el('div','hint','Click any node to read what it is and why it exists. Use the carets to fold a branch away.'));
    return;
  }
  const m = META[state.sel];
  host.appendChild(el('div','chip', KIND_LABEL[kindOf(state.sel)]));
  const body = el('div','body');
  body.appendChild(el('div','lbl', state.sel));
  body.appendChild(el('div','txt', m ? m.t : 'Part of the call tree at this stage.'));
  host.appendChild(body);
}

export { renderInspector };
