/* Smoke test for the DOM-free half: every stage must resolve, the tree
   must keep growing, every change must be locatable, and every node
   drawn must have something to say about itself. Run: node test/timeline.test.js */

import { TIMELINE } from '../js/core/timeline.js';
import { changeScope } from '../js/core/diff.js';
import { FLOWS } from '../js/data/flows.js';
import { META } from '../js/data/meta.js';

let failures = 0;
const check = (ok, msg) => { if (!ok) { failures++; console.error('FAIL  ' + msg); } };

console.log('stage  nodes  depth  entries  name');
let prev = { nodes:0, depth:0, entries:0 };
TIMELINE.forEach(s => {
  const m = s.metrics;
  console.log(
    String(s.index).padStart(4) + '  ' + String(m.nodes).padStart(6) +
    String(m.depth).padStart(7) + String(m.entries).padStart(9) + '  ' + s.name);
  check(m.nodes >= prev.nodes, 'stage ' + s.index + ': node count shrank');
  check(m.depth >= prev.depth, 'stage ' + s.index + ': depth shrank');
  check(!!s.thesis && !!s.kept && s.prose.length, 'stage ' + s.index + ': missing prose');
  prev = m;
});

/* the before/after view needs a scope for every stage that changed something */
TIMELINE.slice(1).forEach(s => {
  FLOWS.forEach(f => {
    const d = s.diff[f.id];
    if (!d || d.isNew || !d.changes.length) return;
    check(changeScope(s, f.id) !== null, 'stage ' + s.index + '/' + f.id + ': no change scope');
  });
});

/* every label the site can draw should have an inspector note */
const gaps = new Set();
TIMELINE.forEach(s => Object.values(s.flows).forEach(function walk(n){
  if (!META[n.label]) gaps.add(n.label);
  n.children.forEach(walk);
}));
check(gaps.size === 0, 'nodes with no META note: ' + [...gaps].join(', '));

const last = TIMELINE[TIMELINE.length - 1];
console.log('\nfinal: ' + last.metrics.nodes + ' nodes, depth ' + last.metrics.depth +
  ', ' + last.metrics.entries + ' entry points');
console.log(failures ? failures + ' failure(s)' : 'all checks passed');
process.exit(failures ? 1 : 0);
