---
slug: observability
name: Observability
tag: across the grain
focus: single
---

## Thesis

Spans and metrics bracket calls instead of being called. They are drawn dashed because they return nothing.

## Prose

A span is not a step. `span("db.query")` does not compute anything for its parent — it wraps a call so you can later ask how long it took and what it was doing. Instrument the seams you already drew: controller, service, cache, database. Not every function.

The request id minted in middleware reappears eleven levels down in a log line inside the repository. That is what cross-cutting means, and it is why observability gets its own root: `logging`, `metrics`, `tracing`, `errorHandling` and `healthChecks` have no single call site. They are properties every path must have.

## Kept

Not one business function changed signature. If adding a metric means editing a service, the metric is in the wrong place.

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
                    ├── userService.getUser()
                    │   ├── span("service.getUser")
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
                    ├── returnResponse()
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
                    ├── userService.listUsers()
                    │   ├── span("service.listUsers")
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
                    ├── returnResponse()
                    └── emitResponseMetrics()
                        ├── status code
                        ├── latency ms
                        └── error rate
```

## Tree: cross

```
Cross-cutting concerns
├── logging()
│   ├── structured JSON
│   ├── request id on every line
│   └── no secrets, no PII
├── metrics()
│   ├── http.latency.p99
│   ├── db.query.latency
│   ├── cache.hit_ratio
│   └── error rate
├── tracing()
│   ├── trace id propagated to worker
│   └── span per boundary
├── errorHandling()
│   ├── domain errors → status codes
│   └── one shape for every error body
├── healthChecks()
│   ├── /healthz — process alive
│   └── /readyz — dependencies reachable
└── alerts()
    └── page on user-visible pain
```

## Code: observability/withSpan.js

```js
const withSpan = (name, fn) => async (...args) => {
  const span = tracer.startSpan(name);
  try { return await fn(...args); }
  catch (e) { span.recordException(e); throw e; }
  finally { span.end(); }                     // duration, always
};

// wrap at the seams, not inside the logic
repo.findById = withSpan('db.query', repo.findById);

logger.info({ requestId: ctx.id, sql, ms });  // structured, joinable
```
