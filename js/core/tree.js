/* Tree algebra. A node is { label, children[] } and nothing else —
   everything a node "is" lives in data/meta.js, keyed by label. */

/* tree constructor: T(label, ...children) */
const T = (label, ...kids) => ({ label, children: kids.flat().filter(Boolean) });
const dup = n => ({ label: n.label, children: n.children.map(dup) });
function at(root, label){
  const stack = [root];
  while(stack.length){
    const n = stack.pop();
    if(n.label === label) return n;
    for(const c of n.children) stack.push(c);
  }
  throw new Error('node not found: ' + label);
}
/* insert `nodes` into parent's children at index i */
const into = (parent, i, ...nodes) => { parent.children.splice(i, 0, ...nodes); return parent; };
/* a rename is a real tree operation; the diff reads it from the same map */
const relabel = (n, map) => ({ label: map[n.label] !== undefined ? map[n.label] : n.label,
                               children: n.children.map(c => relabel(c, map)) });

export { T, dup, at, into, relabel };
