/* A node is { label, children[] } and nothing else — everything a node
   "is" lives in the notes, keyed by label. Trees are built by the
   content compiler from the drawings in content/stages/*.md, so the
   only operations left at runtime are lookup and renaming. */

function at(root, label){
  const stack = [root];
  while(stack.length){
    const n = stack.pop();
    if(n.label === label) return n;
    for(const c of n.children) stack.push(c);
  }
  throw new Error('node not found: ' + label);
}

/* a rename is a real tree operation; the diff reads it from the same map */
const relabel = (n, map) => ({ label: map[n.label] !== undefined ? map[n.label] : n.label,
                               children: n.children.map(c => relabel(c, map)) });

export { at, relabel };
