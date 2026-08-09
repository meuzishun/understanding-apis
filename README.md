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
npm start          # compiles content, serves at localhost:8080
npm test           # resolves all 14 stages and checks the invariants
npm run build      # dist/index.html (the site) + dist/review.html (the content)
```

`dist/index.html` is the shipping form: CSS inlined, JS bundled to a single IIFE,
no external requests at all. It opens straight from the filesystem.

## Editing the content

**All prose, node notes, call trees and interface copy live in `content/` as
Markdown.** See [content/README.md](content/README.md) — that is the file to hand
to anyone reviewing or rewriting the material. `npm run content` compiles it into
`js/data/content.js`, which is generated and not committed.

`dist/review.html` is the review copy: every word the site can say, in reading
order, with a stable address beside each block (`repository.p2`,
`note.queryDatabase()`, `caching.tree.single`). Addresses are built from stage
slugs rather than numbers, so reordering or inserting a stage never invalidates
feedback already given.

## Layout

```
content/              the source of truth for everything the site says
  stages/NN-slug.md     one file per stage: prose, trees, code snippet
  notes.md              what each node is, keyed by label
  flows.md              the entry points
  ui.md                 buttons, headings, captions
tools/
  ascii.js              call tree ⇄ the drawing of it
  inline.js             inline markdown ⇄ the three tags the prose uses
  content.js            content/*.md → js/data/content.js, with validation
  review.js             content → dist/review.html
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
    tree.js             node lookup and renaming
    diff.js             structural diff, and the scope of a change
    timeline.js         stage inheritance, diffing, metrics → TIMELINE
  data/
    content.js          GENERATED from content/
    kinds.js            node classification vocabulary
  ui/                 things that only know about the DOM
    state.js            view state, DOM helpers, the render indirection
    copy.js             every interface string, from content/ui.md
    tree-view.js        draws one call tree
    views.js            tree / before-after / forest
    inspector.js        the node panel
    lesson.js           essay column and change list
    chrome.js           rail, counters, flow tabs
    nav.js              stage navigation and deep links
  app.js              wiring, the render pass, key bindings
test/timeline.test.js  smoke test over the compiled content
build.js               the bundler
```

## How a stage works

A stage declares only the entry points it changes; the rest carry forward. Its
trees are drawings, parsed back into `{ label, children }` at build time:

```
## Tree: single

GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    ├── userService.getUser()
    │   └── userRepository.findById()
    │       └── CachedUserRepository.findById()
    │           ├── cache.get()
    │           │   └── Redis
    │           └── onCacheMiss()
    │               └── PostgresUserRepository.findById()
    └── returnResponse()
```

Because the tree is *declared* rather than derived from the previous stage, no
stage depends on another's shape and stages can be reordered freely. The diff
engine compares consecutive resolved trees, so it still reports that
`PostgresUserRepository.findById()` moved from `userRepository.findById()` to
`onCacheMiss()` — which is the lesson that stage exists to teach.

Nodes are bare `{ label, children }`. Everything a node *means* lives in
`content/notes.md` under the same label, so a tree stays a tree.
