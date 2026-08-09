---
slug: transactions
name: Transactions
tag: one atomic fact
focus: create
---

## Thesis

The use case owns the transaction, because the transaction is one business operation.

## Prose

Creating a user writes two tables. Either both writes happen or neither did — a profile with no user is not a smaller success, it is corruption. So the boundary has to sit above both repositories, and the only node above both is the service.

Repositories deliberately do not open transactions; they join the one they are handed. Put the boundary lower and you cannot express "these two writes are one fact". Put it higher — in the controller — and HTTP starts deciding database semantics.

## Kept

A new endpoint arrived with middleware, tracing, metrics, validation and a port/adapter split already in place. That is what an architecture is for.

## Tree: create

```
HTTP Request
└── middleware()
    ├── requestId()
    ├── startTrace()
    ├── startRequestTimer()
    ├── authenticate()
    ├── authorize()
    ├── rateLimit()
    └── next()
        └── router()
            └── POST /users
                └── userController.createUser()
                    ├── span("http.createUser")
                    ├── parseRequest()
                    │   └── validateBody()
                    ├── userService.createUser()
                    │   ├── span("service.createUser")
                    │   └── transaction()
                    │       ├── userRepository.create()
                    │       │   └── PostgresUserRepository.create()
                    │       │       └── INSERT user
                    │       ├── profileRepository.create()
                    │       │   └── PostgresProfileRepository.create()
                    │       │       └── INSERT profile
                    │       └── commit()
                    ├── returnResponse()
                    └── emitResponseMetrics()
                        ├── status code
                        ├── latency ms
                        └── error rate
```

## Code: services/userService.js

```js
async createUser(input) {
  return db.transaction(async (tx) => {          // one boundary
    const user    = await userRepository.create(input, tx);
    const profile = await profileRepository.create(user.id, tx);
    return { user, profile };
  });                                           // commit, or roll back both
}

// the repository joins a transaction, it never starts one
async create(input, tx) {
  const { rows } = await (tx ?? this.db).query(
    'insert into users (email, name) values ($1,$2) returning *',
    [input.email, input.name]
  );
  return toUser(rows[0]);
}
```
