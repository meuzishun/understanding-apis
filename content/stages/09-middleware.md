---
slug: middleware
name: Middleware
tag: grow a hat
focus: single
---

## Thesis

Everything that used to be the root now hangs off next().

## Prose

Middleware is drawn differently because it *is* different. It does not implement part of the use case; it runs before and after the router for every route that exists, including the ones you have not written yet.

The whole application therefore moves down and to the right, under `next()`. Rate limiting above the router is not a stylistic choice — it means a flood is rejected before it can reach a controller, let alone a connection pool.

## Kept

Both HTTP flows got the same hat from one registration. Cross-cutting behaviour that you add per-controller is behaviour you will eventually forget to add.

## Tree: single

```
HTTP Request
└── middleware()
    ├── requestId()
    ├── authenticate()
    ├── authorize()
    ├── rateLimit()
    └── next()
        └── router()
            └── GET /users/:id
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
HTTP Request
└── middleware()
    ├── requestId()
    ├── authenticate()
    ├── authorize()
    ├── rateLimit()
    └── next()
        └── router()
            └── GET /users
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

## Code: app.js

```js
app.use(requestId());        // mint an id, attach to req
app.use(authenticate());     // token  -> principal
app.use(authorize());        // may this principal touch this route
app.use(rateLimit());        // shed load before it costs anything
app.use(router);             // ...and only now, your application

// each middleware decides whether to call next()
function requestId() {
  return (req, res, next) => {
    req.id = req.get('x-request-id') ?? randomUUID();
    res.set('x-request-id', req.id);
    next();
  };
}
```
