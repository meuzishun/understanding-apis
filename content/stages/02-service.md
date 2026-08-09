---
slug: service
name: Service
tag: the first re-parenting
focus: single
---

## Thesis

The work stops being HTTP-shaped. queryDatabase() moves underneath a use case.

## Prose

This is the transformation the whole site is about, and it is easy to mis-draw. `userService.getUser()` is not a third step between the controller and the database. It is a new parent: the database call went *down a level*, and the controller no longer talks to the database at all.

The test is a question — who calls `queryDatabase()`? In stage 1, the controller did. Now the service does. The number of nodes barely changed; the topology changed completely.

## Kept

parseRequest() and returnResponse() did not move. HTTP work stayed in the HTTP layer, which is how you know the cut was made in the right place.

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    ├── userService.getUser()
    │   └── queryDatabase()
    └── returnResponse()
```

## Code: services/userService.js

```js
export const userService = {
  async getUser(id) {                    // no req, no res
    const { rows } = await db.query(
      'select * from users where id = $1', [id]
    );
    return rows[0];
  }
};

// controller shrinks to transport work
async getUser(req, res) {
  const id = Number(req.params.id);
  const user = await userService.getUser(id);
  res.json(user);
}
```
