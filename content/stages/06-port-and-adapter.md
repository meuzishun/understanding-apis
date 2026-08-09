---
slug: port-and-adapter
name: Port and adapter
tag: draw the line
focus: single
---

## Thesis

The repository stops querying and starts delegating. Above the line, an interface; below it, Postgres.

## Prose

`userRepository.findById()` is now a name with no body — an interface the application depends on. `PostgresUserRepository.findById()` is one implementation of it, and the first node in the tree permitted to know the word "Postgres".

You have not made the code do anything new. You have made a specific promise: everything above that line can be understood, tested and reused without a database running. The next two stages spend that promise.

## Kept

Four levels of ancestors, none of which changed. The service still calls exactly the same method with exactly the same arguments.

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    │   └── validateParams()
    ├── userService.getUser()
    │   ├── userRepository.findById()
    │   │   └── PostgresUserRepository.findById()
    │   │       └── queryDatabase()
    │   └── user.canBeViewedBy(requestingUser)
    │       └── domain rules
    └── returnResponse()
```

## Code: infrastructure/PostgresUserRepository.js

```js
// the port — what the application depends on
// interface UserRepository { findById(id): Promise<User|null> }

export class PostgresUserRepository {          // an adapter
  constructor(db) { this.db = db; }
  async findById(id) {
    const { rows } = await this.db.query(
      'select * from users where id = $1', [id]
    );
    return rows[0] ? toUser(rows[0]) : null;
  }
}

// wiring, once, at startup
const userRepository = new PostgresUserRepository(db);
```
