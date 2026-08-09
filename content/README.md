# Editing the content

Everything the site says lives in this directory. Nothing here is code:
`npm run content` compiles it into `js/data/content.js`, and the build
refuses to emit a broken site — a malformed tree or a node with no note
stops it with the file and line named.

```
content/
  stages/NN-slug.md   one file per stage, in order
  notes.md            what each node is, shown in the inspector
  flows.md            the entry-point tabs
  ui.md               buttons, headings, captions
```

## A stage file

```markdown
---
slug: repository          # the address prefix; changing it invalidates old feedback
name: Repository          # rail and heading
tag: name the seam        # the small caps subtitle
focus: single             # which entry point opens when you land on this stage
---

## Thesis

One sentence. Shown in the coloured rule under the heading.

## Prose

One paragraph per blank-line-separated block. `code`, *emphasis* and
**bold** work; nothing else does.

## Kept

The "what did not have to change" note. This is the payoff line — it is
where the reader learns what the boundary bought them.

## Tree: single

    GET /users/:id
    └── userController.getUser()
        ├── parseRequest()
        └── returnResponse()

## Code: repositories/userRepository.js

    export const userRepository = { ... }
```

(The trees and code go in ``` fences — indented here only so this file
can show them.)

## The trees are the diagrams

Draw the **whole** tree for any entry point the stage changes. Indentation
is four columns per level, with `├── `, `└── ` and `│   ` exactly as they
appear on the page — copy the shape of a neighbouring stage and edit it.

A stage only lists the entry points it *changes*. Anything it doesn't
mention carries forward from the stage before, so most stages have one or
two trees, not five.

The site works out what changed by comparing your drawing against the
previous stage's. Move a line deeper and it reports a re-parenting; add a
line and it reports an addition. **Nothing about the change list is
written by hand**, which is why the drawings have to be right.

## Renaming a node

If a node changes name between stages, say so:

```markdown
## Renames

- userService.getUser() → userApplication.getUser()
```

Rename it in the drawing *and* list it here. Rename it in only the drawing
and the site will report a deletion and an addition instead of a rename —
which is visible in the change list, so the mistake announces itself.

## Node notes

`notes.md` holds one note per node label, grouped under the node's kind.
The kind heading sets the node's colour and the chip in the inspector, so
move a note between headings to reclassify it. Every label used in any
drawing needs a note; the build fails and names the missing ones.

## Interface copy

`ui.md` is one section per string. `{braces}` are placeholders the code
fills in — keep them and keep their spelling, or the page will show the
literal `{n}`.

## Checking your work

```sh
npm run content    # compile and validate
npm test           # resolve all stages, check the invariants
npm start          # serve it at localhost:8080
npm run review     # regenerate the review page at dist/review.html
```
