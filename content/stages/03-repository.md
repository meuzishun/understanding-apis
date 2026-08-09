---
slug: repository
name: Repository
tag: name the seam
focus: single
---

## Thesis

The service asks for a user by id — not for rows from a table.

## Prose

Same move as before, one level deeper: `queryDatabase()` sinks under a repository. Watch that node across stages. It never changes what it does; it just keeps acquiring ancestors.

The service now depends on a sentence — *users can be found by id* — instead of on SQL. That sentence is a seam. Three stages from now you will slide a cache into it and a Postgres adapter under it without the service noticing either.

## Kept

The controller has now been untouched for two consecutive stages, despite the persistence code being rewritten twice. That is the return on drawing boundaries.

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    ├── userService.getUser()
    │   └── userRepository.findById()
    │       └── queryDatabase()
    └── returnResponse()
```

## Code: repositories/userRepository.js

```js
export const userRepository = {
  async findById(id) {
    const { rows } = await db.query(
      'select * from users where id = $1', [id]
    );
    return rows[0] ? toUser(rows[0]) : null;   // rows out, users in
  }
};

// service speaks domain language now
async getUser(id) {
  return userRepository.findById(id);
}
```
