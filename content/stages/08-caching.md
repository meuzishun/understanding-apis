---
slug: caching
name: Caching
tag: cash the promise
focus: single
---

## Thesis

Redis slots in between the port and the adapter. Nothing above the port changes at all.

## Prose

`CachedUserRepository` implements the same interface it wraps, so it can stand exactly where the Postgres adapter stood — and hold the Postgres adapter as its miss path. The service's call site is byte-for-byte identical.

This is the moment the repository boundary pays for itself. Two stages ago it looked like ceremony; now a whole caching tier, a network dependency and a failure mode arrived without touching a controller, a service, or a domain rule. Note also what the collection flow does: it passes straight through, because a filtered, sorted, paginated query has no obvious key — and a cache you cannot invalidate is a bug with good latency.

## Kept

Controller, service and domain are unchanged. The only files edited were the composition root and one new adapter.

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    │   └── validateParams()
    ├── userService.getUser()
    │   ├── userRepository.findById()
    │   │   └── CachedUserRepository.findById()
    │   │       ├── cache.get()
    │   │       │   └── Redis
    │   │       └── onCacheMiss()
    │   │           └── PostgresUserRepository.findById()
    │   │               └── queryDatabase()
    │   └── user.canBeViewedBy(requestingUser)
    │       └── domain rules
    └── returnResponse()
```

## Tree: list

```
GET /users
└── userController.listUsers()
    ├── parseRequest()
    │   ├── parseQuery()
    │   │   ├── filters
    │   │   ├── sorting
    │   │   ├── pagination
    │   │   ├── fields
    │   │   └── includes
    │   └── validateQuery()
    ├── userService.listUsers()
    │   ├── applyBusinessRules()
    │   └── userRepository.findMany()
    │       └── CachedUserRepository.findMany()
    │           └── passThrough()
    │               └── PostgresUserRepository.findMany()
    │                   ├── buildUserQuery()
    │                   │   ├── applyFilters()
    │                   │   ├── applySorting()
    │                   │   ├── applyPagination()
    │                   │   ├── applyProjection()
    │                   │   └── applyIncludes()
    │                   │       └── joinOrders()
    │                   └── queryDatabase()
    └── returnResponse()
```

## Code: infrastructure/CachedUserRepository.js

```js
export class CachedUserRepository {          // same interface it wraps
  constructor(inner, redis) { this.inner = inner; this.redis = redis; }

  async findById(id) {
    const hit = await this.redis.get('user:' + id);
    if (hit) return toUser(JSON.parse(hit));       // cache.get
    const user = await this.inner.findById(id);    // onCacheMiss
    if (user) await this.redis.set('user:' + id, JSON.stringify(user), 'EX', 60);
    return user;
  }

  findMany(q) { return this.inner.findMany(q); }   // passThrough
}

const userRepository = new CachedUserRepository(
  new PostgresUserRepository(db), redis
);                                            // wiring — the only line that changed
```
