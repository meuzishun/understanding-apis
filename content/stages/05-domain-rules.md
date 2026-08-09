---
slug: domain-rules
name: Domain rules
tag: growth by width
focus: single
---

## Thesis

The service gains a second child, so it becomes an orchestrator: fetch, then decide.

## Prose

A user exists, but may this caller see it? That is not a database question and not an HTTP question. It is a fact about users, so it lives on the user: `user.canBeViewedBy(viewer)`.

The rule sits on the entity rather than in the service for one practical reason — when the queue worker fetches a user next stage, it cannot forget to apply a rule that travels with the data. Width under the service means coordination; the two children are genuinely separate responsibilities.

## Kept

The repository does not know about visibility, and the controller does not know that a rule was applied. It sees a user or an error.

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    │   └── validateParams()
    ├── userService.getUser()
    │   ├── userRepository.findById()
    │   │   └── queryDatabase()
    │   └── user.canBeViewedBy(requestingUser)
    │       └── domain rules
    └── returnResponse()
```

## Code: domain/user.js

```js
class User {
  canBeViewedBy(viewer) {
    if (this.id === viewer.id) return true;
    if (viewer.isAdmin) return true;
    return this.status === 'active' && this.public;
  }
}

// service orchestrates: fetch, then decide
async getUser(id, viewer) {
  const user = await userRepository.findById(id);
  if (!user) throw new NotFound('user', id);
  if (!user.canBeViewedBy(viewer)) throw new Forbidden();
  return user;
}
```
