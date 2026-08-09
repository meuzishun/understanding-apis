/* Shared view state and the two DOM helpers everything else is built from.
   `render` is an indirection: every module can ask for a redraw without
   importing app.js, which would make the graph circular. */

import { TIMELINE } from '../core/timeline.js';
import { FLOWS } from '../data/content.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

const state = { i:0, view:'evolve', flow:'single', dim:false, collapsed:new Set(), sel:null, animate:true };
const stage = () => TIMELINE[state.i];
const flowsAt = s => FLOWS.filter(f => s.flows[f.id]);

let _render = () => {};
const setRenderer = fn => { _render = fn; };
const render = () => _render();

export { $, el, state, stage, flowsAt, render, setRenderer };
