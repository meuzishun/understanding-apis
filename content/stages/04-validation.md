---
slug: validation
name: Validation
tag: growth by depth
focus: single
---

## Thesis

Validation nests under parsing instead of standing beside it.

## Prose

The obvious drawing puts `validateParams()` as a new sibling — first parse, then validate. That drawing is wrong, and the reason matters: parsing means *produce a value I can trust*, and an unchecked value has not been produced yet. Validation is the inside of parsing.

This is the second way an architecture grows. Not a new branch — an existing node acquiring an interior. Every caller of `parseRequest()` got stricter without a single call site changing.

## Kept

Nothing below parseRequest() moved. Depth here is a statement about detail, not about sequence.

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    │   └── validateParams()
    ├── userService.getUser()
    │   └── userRepository.findById()
    │       └── queryDatabase()
    └── returnResponse()
```

## Code: http/parse.js

```js
function parseRequest(req) {
  const params = validateParams(req.params, {
    id: z.coerce.number().int().positive()
  });                                    // throws 400 on bad input
  return { id: params.id, viewer: req.user };
}

// everything downstream may now assume id is a positive int
```
