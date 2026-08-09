# Growing a REST API

An interactive walk through fourteen stages of one REST API's architecture. Each
stage redraws the **whole** call tree, and the difference from the previous stage
is computed from the trees themselves rather than written by hand.

Indentation means *calls*. Siblings mean *separate responsibilities of the same
parent*. A refactor therefore shows up as a node **moving down**, not as a new box
appearing beside the old ones — that re-parenting is the thing the site exists to
show.

## Running it

```sh
npm start          # python3 -m http.server 8080 — ES modules need a server
npm test           # resolves all 14 stages and checks the invariants
npm run build      # folds everything into dist/index.html, one self-contained file
```

`dist/index.html` is the shipping form: CSS inlined, JS bundled to a single IIFE,
no external requests at all. It opens straight from the filesystem.

## Layout

```
index.html            markup only — the page shell
styles/               one file per region of that shell
  tokens.css            palette, both themes, base elements
  layout.css            masthead and the three-column grid
  rail.css              stage rail
  canvas.css            toolbar, flow tabs, request line, plot
  tree.css              the call trees, compare panes, forest
  inspector.css         the docked node panel
  lesson.css            the essay column and change list
  responsive.css        the two breakpoints
js/
  core/               things that know nothing about the DOM
    tree.js             tree algebra: T, dup, at, into, relabel
    diff.js             structural diff, and the scope of a change
    timeline.js         stage inheritance, diffing, metrics → TIMELINE
  data/               the content
    flows.js            the entry points
    meta.js             what each node is and why it exists, keyed by label
    stages.js           the fourteen stages
  ui/                 things that only know about the DOM
    state.js            view state, DOM helpers, the render indirection
    tree-view.js        draws one call tree
    views.js            tree / before-after / forest
    inspector.js        the node panel
    lesson.js           essay column and change list
    chrome.js           rail, counters, flow tabs
    nav.js              stage navigation and deep links
  app.js              wiring, the render pass, key bindings
test/timeline.test.js  smoke test over core + data
build.js               the bundler
```

## How the content is written

A stage names only what it changes. `data/stages.js` entries carry a `trees`
function that receives the previous stage's trees and returns the ones that
differ — the same edit the refactor itself would make:

```js
trees: (p) => {
  const single = dup(p.single);
  at(single, 'userRepository.findById()').children = [
    T('CachedUserRepository.findById()',
      T('cache.get()', T('Redis')),
      T('onCacheMiss()', T('PostgresUserRepository.findById()', T('queryDatabase()'))))];
  return { single };
}
```

Flows the stage does not mention are inherited untouched. Because the cache was
*slotted in* rather than described, the diff can report that
`PostgresUserRepository.findById()` moved from `userRepository.findById()` to
`onCacheMiss()` — which is the lesson.

Nodes are bare `{ label, children }`. Everything a node *means* lives in
`data/meta.js` under the same label, so a tree stays a tree.
