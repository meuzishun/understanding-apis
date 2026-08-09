/* A call tree ⇄ the drawing of it.
   The drawing is the authoring format, so this pair must be exactly
   inverse: parse(draw(t)) deep-equals t for every tree in the site.
   The connector glyphs match js/ui/tree-view.js so what a reviewer
   edits looks like what the page renders. */

const BRANCH = '├── ', LAST = '└── ', PIPE = '│   ', GAP = '    ';

function draw(root){
  const out = [];
  (function walk(node, prefix, isLast, isRoot){
    out.push(isRoot ? node.label : prefix + (isLast ? LAST : BRANCH) + node.label);
    const childPrefix = isRoot ? '' : prefix + (isLast ? GAP : PIPE);
    node.children.forEach((c, i) => walk(c, childPrefix, i === node.children.length - 1, false));
  })(root, '', true, true);
  return out.join('\n');
}

function parse(text, where){
  const lines = text.split('\n').filter(l => l.trim().length);
  if (!lines.length) throw new Error((where || 'tree') + ': empty');

  const root = { label: lines[0].trim(), children: [] };
  /* stack[d] is the node most recently seen at depth d */
  const stack = [root];

  lines.slice(1).forEach((line, n) => {
    const at = Math.max(line.indexOf(BRANCH), line.indexOf(LAST));
    if (at < 0) throw new Error((where || 'tree') + ' line ' + (n + 2) + ': no ├── or └── connector: ' + JSON.stringify(line));
    const prefix = line.slice(0, at);
    if (prefix.length % 4) throw new Error((where || 'tree') + ' line ' + (n + 2) + ': indent of ' + prefix.length + ' is not a multiple of 4');
    const depth = prefix.length / 4 + 1;
    const parent = stack[depth - 1];
    if (!parent) throw new Error((where || 'tree') + ' line ' + (n + 2) + ': indented past its parent');
    const node = { label: line.slice(at + 4).trim(), children: [] };
    parent.children.push(node);
    stack[depth] = node;
    stack.length = depth + 1;
  });
  return root;
}

export { draw, parse };
