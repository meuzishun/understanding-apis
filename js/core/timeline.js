/* Resolve stage inheritance, diff each stage against the last, and
   measure it. TIMELINE is the fully-computed spine of the whole site. */

import { relabel } from './tree.js';
import { indexTree, diffFlow } from './diff.js';
import { STAGES } from '../data/stages.js';
import { FLOWS } from '../data/flows.js';

/* Resolve inheritance: every stage gets a full flow map */
function resolveStages(){
  const out = []; let prev = {};
  STAGES.forEach((s, i) => {
    let changed;
    try {
      changed = typeof s.trees === 'function' ? s.trees(prev) : s.trees;
    } catch (e) { throw new Error('stage ' + i + ' (' + s.name + '): ' + e.message); }
    const flows = Object.assign({}, prev);
    for (const k in changed) flows[k] = changed[k];
    if (s.renames) for (const k in flows) flows[k] = relabel(flows[k], s.renames);
    out.push(Object.assign({}, s, { index:i, flows, changedFlows:Object.keys(changed) }));
    prev = flows;
  });
  return out;
}

function buildTimeline(){
  const stages = resolveStages();
  stages.forEach((s, i) => {
    const prev = i ? stages[i-1].flows : {};
    s.diff = {};
    FLOWS.forEach(f => {
      if (!s.flows[f.id]) return;
      s.diff[f.id] = diffFlow(prev[f.id], s.flows[f.id], s.renames);
    });
    let nodes = 0, depth = 0;
    FLOWS.forEach(f => {
      const r = s.flows[f.id]; if (!r) return;
      indexTree(r).forEach(info => { nodes++; depth = Math.max(depth, info.depth + 1); });
    });
    s.metrics = { nodes, depth, entries: Object.keys(s.flows).filter(k => k !== 'cross').length };
  });
  return stages;
}
const TIMELINE = buildTimeline();

export { resolveStages, buildTimeline, TIMELINE };
