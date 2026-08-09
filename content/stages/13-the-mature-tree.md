---
slug: the-mature-tree
name: The mature tree
tag: and stop here
focus: create
---

## Thesis

Last additions: an entity that refuses to be invalid, a mapper, a serializer, and one honest rename.

## Prose

The rename says what the layer had become anyway: it holds application use cases, one per thing your product can do. `User.create()` moves invariants into the constructor, so an invalid user cannot be built by any caller — including next year's. `mapToPersistence()` and `serializeUser()` pin down the two translations that were previously implicit: domain to rows, domain to JSON.

Now zoom out. Two entry points, one application layer, ports with adapters beneath them, a transaction that means something, and cross-cutting concerns that touch every path without appearing in any signature. Every node arrived because a specific pressure demanded it, and you can point at which one.

This is the reasonable limit for "a mature REST API". Splitting services, event sourcing, CQRS, a mesh — those are answers to different questions, and adopting them here would not make this tree better. It would make it somebody else's tree.

## Kept

Look at queryDatabase() in the read flow: same call it made in stage 0, now eight ancestors deep. It never changed. Everything above it changed around it.

## Renames

- userService.getUser() → userApplication.getUser()
- userService.listUsers() → userApplication.listUsers()
- userService.createUser() → userApplication.createUser()
- notificationService.sendWelcomeEmail() → notificationApplication.sendWelcomeEmail()
- span("service.getUser") → span("app.getUser")
- span("service.listUsers") → span("app.listUsers")
- span("service.createUser") → span("app.createUser")
- validateBody() → validateSchema()
- returnResponse() → buildResponse()
- INSERT user → postgres.insert(users)
- INSERT profile → postgres.insert(profiles)

## Tree: single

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
            └── GET /users/:id
                └── userController.getUser()
                    ├── span("http.getUser")
                    ├── parseRequest()
                    │   └── validateParams()
                    ├── userApplication.getUser()
                    │   ├── span("app.getUser")
                    │   ├── userRepository.findById()
                    │   │   └── CachedUserRepository.findById()
                    │   │       ├── cache.get()
                    │   │       │   ├── Redis
                    │   │       │   └── span("cache.get")
                    │   │       └── onCacheMiss()
                    │   │           └── PostgresUserRepository.findById()
                    │   │               ├── queryDatabase()
                    │   │               ├── span("db.query")
                    │   │               └── log: {requestId, sql, ms}
                    │   └── user.canBeViewedBy(requestingUser)
                    │       └── domain rules
                    ├── buildResponse()
                    │   └── serializeUser()
                    └── emitResponseMetrics()
                        ├── status code
                        ├── latency ms
                        └── error rate
```

## Tree: list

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
            └── GET /users
                └── userController.listUsers()
                    ├── span("http.listUsers")
                    ├── parseRequest()
                    │   ├── parseQuery()
                    │   │   ├── filters
                    │   │   ├── sorting
                    │   │   ├── pagination
                    │   │   ├── fields
                    │   │   └── includes
                    │   └── validateQuery()
                    ├── userApplication.listUsers()
                    │   ├── span("app.listUsers")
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
                    │                   ├── queryDatabase()
                    │                   └── span("db.query")
                    ├── buildResponse()
                    │   └── serializeUser()
                    └── emitResponseMetrics()
                        ├── status code
                        ├── latency ms
                        └── error rate
```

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
                    │   └── parseBody()
                    │       └── validateSchema()
                    ├── userApplication.createUser()
                    │   ├── span("app.createUser")
                    │   └── transaction()
                    │       ├── User.create()
                    │       │   └── enforceInvariants()
                    │       ├── userRepository.create()
                    │       │   └── PostgresUserRepository.create()
                    │       │       ├── mapToPersistence()
                    │       │       └── postgres.insert(users)
                    │       ├── profileRepository.create()
                    │       │   └── PostgresProfileRepository.create()
                    │       │       └── postgres.insert(profiles)
                    │       ├── eventPublisher.publish()
                    │       │   └── messageBroker.publish()
                    │       │       └── Queue: user.created
                    │       └── commit()
                    ├── buildResponse()
                    │   └── serializeUser()
                    └── emitResponseMetrics()
                        ├── status code
                        ├── latency ms
                        └── error rate
```

## Tree: worker

```
Queue: user.created
└── userCreatedWorker()
    ├── deserializeMessage()
    │   └── continueTrace()
    ├── notificationApplication.sendWelcomeEmail()
    │   ├── userRepository.findById()
    │   │   └── CachedUserRepository.findById()
    │   │       ├── cache.get()
    │   │       │   └── Redis
    │   │       └── onCacheMiss()
    │   │           └── PostgresUserRepository.findById()
    │   │               └── queryDatabase()
    │   └── EmailProviderAdapter.send()
    │       └── External Email API
    └── ack()
```

## Code: domain/user.js + infrastructure

```js
// invariants live in the constructor — no caller can skip them
class User {
  static create({ email, name }) {
    if (!isEmail(email)) throw new Invalid('email');
    if (!name?.trim())   throw new Invalid('name');
    return new User({ email, name, status: 'active' });
  }
}

// two translations, made explicit
mapToPersistence(user)  // domain -> row
serializeUser(user)     // domain -> public JSON
```
