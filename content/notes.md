<!-- One note per node label. The heading is the node kind,
     which decides its colour and the chip in the inspector. -->

## ctl

### getUser()

One function doing three jobs: read the request, get the data, write the response. Perfectly fine until a second caller or a second rule shows up.

### userController.getUser()

The controller owns HTTP and nothing else: what came in, what goes out, which status code. It should be boring.

### userController.listUsers()

Same job as the single-user controller, but the "read the request" half is now substantial: a query string is a small language.

### userController.createUser()

Parses and validates a body, hands one use case to the application layer, serialises the result. It does not know what a transaction is.

## data

### filters

status=active becomes a predicate object, not a SQL fragment. Deciding it is SQL happens four levels down.

### sorting

sort=-createdAt becomes {field:"createdAt", dir:"desc"} — still nothing to do with a database.

### pagination

limit and cursor/offset. Validation caps it; the repository decides how to express it.

### fields

fields=id,name is a projection: the client is describing the representation it wants, not the columns to select.

### includes

include=orders asks for a bigger representation. Whether that is a JOIN, a second query, or a cached blob is not the HTTP layer's business.

### domain rules

Ownership, role, account state, tenancy. Pure functions of data — no I/O, trivially testable.

### status code

Counted by class. A 5xx rate is a symptom worth paging on; a 4xx rate usually is not.

### latency ms

Report percentiles, never averages. p99 is the experience you are actually shipping.

### error rate

Errors per request, not errors per minute — the second one moves when traffic moves.

### structured JSON

Queryable fields, not sentences.

### request id on every line

The join key for one request across every log line it produced.

### no secrets, no PII

Logs get copied to places your database never goes.

### http.latency.p99

The slow tail, which is where users live.

### db.query.latency

Usually the first thing to move when something is wrong.

### cache.hit_ratio

A falling hit ratio explains a rising p99 before anyone opens a trace.

### queue.depth

Growing depth means consumers are losing. It is the async equivalent of latency.

### trace id propagated to worker

One trace spanning HTTP and the queue is the payoff for the async stage.

### span per boundary

Instrument the seams — controller, service, repository, adapter — not every function.

### domain errors → status codes

NotFound → 404, Forbidden → 403, invariant violation → 422. Decided once.

### one shape for every error body

Clients parse errors too. Give them a contract.

### /healthz — process alive

Answers "should you restart me". Must not touch dependencies.

### /readyz — dependencies reachable

Answers "should you send me traffic". Checks db, cache, broker.

### page on user-visible pain

If nobody outside can tell, it is a ticket, not a page.

## domain

### user.canBeViewedBy(requestingUser)

The rule lives on the entity, so it travels with the data. A second caller cannot forget to apply it.

### User.create()

A constructor that refuses to build an invalid user. Invariants enforced here cannot be bypassed by a new caller.

### enforceInvariants()

Email present and unique-shaped, name non-empty, status in a legal set. The object cannot exist in a bad state.

## entry

### GET /users/:id

A route, not code. It maps a method and a path pattern onto exactly one function. Everything below it is your application; everything above it is transport.

### GET /users

One route serves an enormous family of requests. The query string decides which member of that family you get.

### POST /users

A mutation. The interesting difference from a read is not the verb — it is that several writes must succeed or fail together.

### HTTP Request

The real root once middleware exists. The router is no longer the first thing that touches the request.

## infra

### Queue: user.created

A message on a broker. It is a second front door into the same application — not a different application.

### queryDatabase()

The actual SQL round trip. Watch this node: it never changes what it does, it just keeps sinking deeper under new names.

### PostgresUserRepository.findById()

The implementation. This is the first node that is allowed to know the word "Postgres" — everything above it is portable.

### PostgresUserRepository.findMany()

Translates the parsed query into one SQL statement. The translation table lives here and nowhere else.

### PostgresUserRepository.create()

Maps a domain object onto rows and inserts them.

### PostgresProfileRepository.create()

A separate table, a separate mapper, the same open transaction handle.

### buildUserQuery()

Where the HTTP request finally becomes SQL. Five parsed concepts, five clause builders, one statement.

### applyFilters()

predicates → WHERE.

### applySorting()

sort → ORDER BY, restricted to indexed columns.

### applyPagination()

limit → LIMIT, or a keyset predicate if you want pagination that survives inserts.

### applyProjection()

fields → the SELECT list. The client asked for a representation; here it becomes columns.

### applyIncludes()

include → JOIN, or a batched second query. This is the whole point: the client said what it wanted, persistence decided how.

### joinOrders()

include=orders arrives here as a LEFT JOIN. Nothing between the URL and this line had to know that.

### mapToPersistence()

Domain shape in, row shape out. Keeping the mapper here is what lets the entity and the schema drift apart safely.

### postgres.insert(users)

The driver call. As deep as it gets.

### postgres.insert(profiles)

Same transaction handle, second table.

### INSERT user

One statement in the open transaction.

### INSERT profile

The second write that must not survive alone if the first one fails.

### CachedUserRepository.findById()

A decorator: it implements the same interface it wraps. This is why nothing above it changed when Redis arrived.

### CachedUserRepository.findMany()

Present but honest: a filtered, sorted, paginated collection has no single stable key, so it passes through.

### cache.get()

Keyed by identity. A cache is only easy when the key is obvious — which is why single-entity reads get cached first.

### Redis

Infrastructure. Note how far it is from the controller, and how nothing between them mentions it.

### onCacheMiss()

The miss path delegates to the real repository and fills the cache. Hit and miss return the same type, so callers cannot tell which happened.

### passThrough()

Deliberately does nothing. Naming the no-op documents the decision instead of hiding it.

### messageBroker.publish()

The adapter. In production you would publish through an outbox table inside the transaction, so the event cannot survive a rollback.

### EmailProviderAdapter.send()

Exactly the shape of PostgresUserRepository: an interface above, a vendor below.

### External Email API

Someone else's uptime. Behind an adapter, so retries, timeouts and a stub for tests all live in one file.

## io

### parseRequest()

Turns an untrusted HTTP request into trusted values. This is the only place in the system that knows req/res exist.

### validateParams()

Nested under parseRequest because validating is part of parsing, not a step beside it. Parsing means "produce a value I can trust" — an unvalidated value is not parsed yet.

### validateBody()

Rejects malformed input at the edge so nothing downstream has to be defensive about shapes.

### parseBody()

Decode, then check. Splitting the two makes the schema swappable and the error messages precise.

### validateSchema()

Structural validation only: is this a well-formed user? Whether the user is *allowed* is a domain question, answered further down.

### parseQuery()

Reads the query string into a typed description of the requested representation: filters, order, page, projection, expansions.

### validateQuery()

Bounds the request: cap the limit, reject unknown sort fields, allow-list includes. This is where you stop clients from writing arbitrary queries against your database.

### returnResponse()

Status code, headers, body. The other half of the controller's only real job.

### buildResponse()

Once responses have shape rules — envelopes, links, field selection — building one is worth its own function.

### serializeUser()

The domain object and the JSON body are different things. Keeping a serializer means a rename in the entity does not change your public API by accident.

### deserializeMessage()

The worker's parseRequest(). Same job, different transport.

## mw

### middleware()

A chain that runs before and after the router, for every route. It wraps the tree — it is not another layer inside it.

### requestId()

Mints one id and attaches it to the request. It will surface in a log line eleven levels down.

### authenticate()

Who is calling? Turns a token into a principal. Cheap to do once, per request, for every route.

### authorize()

Coarse gate: may this principal touch this route at all? Fine-grained "may they see *this record*" stays in the domain.

### rateLimit()

Protects everything below it. Runs before the router, so a flood never reaches your database.

### next()

The hinge. Everything that was the whole application in stage 0 now hangs off this one call.

### router()

Matches method plus path and dispatches. Pure lookup — no business logic ever belongs here.

## obs

### Cross-cutting concerns

Drawn apart from the call trees on purpose. These are not steps in a call; they are properties every call must have.

### startTrace()

Opens the root span. Every span below inherits the trace id, including the one in the worker on another machine.

### startRequestTimer()

Latency is measured at the outermost point a user would recognise as "the request".

### span("http.getUser")

A span is a bracket around a call, not a call of its own. Drawn dashed because it returns nothing to its parent.

### span("http.listUsers")

Where the time went, split by layer — usually the answer is "the database", and usually people guess wrong.

### span("http.createUser")

The write path deserves the same instrumentation as the read path, and gets it for free from the same middleware.

### span("service.getUser")

Service-level timing separates "our logic is slow" from "the query is slow".

### span("service.listUsers")

If this span is much wider than the db span underneath, the problem is in your code, not your database.

### span("service.createUser")

Wraps the transaction, so you can see lock time as well as query time.

### span("app.getUser")

Renamed with its layer. Span names are an API too — changing them retires your dashboards.

### span("app.listUsers")

If this span is much wider than the db span underneath, the problem is in your code, not your database.

### span("app.createUser")

Wraps the transaction, so you can see lock time as well as query time.

### span("cache.get")

Carries hit/miss as an attribute. Hit ratio is a property of this span, not a separate counter you maintain by hand.

### span("db.query")

The deepest span. Its width is the honest answer to "why is the endpoint slow".

### log: {requestId, sql, ms}

Structured, not prose. The request id minted in middleware appears here — that single fact is what makes a log searchable.

### emitResponseMetrics()

Status code, latency, error flag. Emitted once per request at the edge, which is the only place that knows the final outcome.

### continueTrace()

The worker adopts the trace id from the message, so the email is visibly caused by the POST that created the user.

### logging()

One structured line per request, plus lines for anything surprising. Same fields every time.

### metrics()

Cheap aggregates you can alert on. Metrics tell you something is wrong; traces tell you where.

### tracing()

Causality across process boundaries. The only tool that survives the jump from HTTP to queue.

### errorHandling()

One place that maps domain errors onto status codes and one body shape. Controllers stay free of try/catch pyramids.

### healthChecks()

Two different questions, deliberately separated below.

### alerts()

Alert on symptoms users feel. Alerting on causes produces pages nobody can act on.

## repo

### userRepository.findById()

An interface, not an implementation. It says "users can be found by id" and deliberately says nothing about where they live.

### userRepository.findMany()

Takes the parsed query object and returns users. The signature is domain language; the SQL is below the line.

### userRepository.create()

Persists a user inside whatever transaction the caller opened. Repositories join transactions; they do not start them.

### profileRepository.create()

A second repository in the same transaction. This is exactly why the boundary sits above the repositories.

## svc

### userService.getUser()

The use case, stated once: fetch this user, then decide whether the caller may see it. Callable from HTTP, a worker, a test, or a CLI.

### userService.listUsers()

Takes the parsed query, applies rules the client does not control, and asks persistence for a page of results.

### userService.createUser()

Owns the transaction boundary, because "create a user" is one atomic business operation — not because Postgres has a BEGIN statement.

### userApplication.getUser()

Same function, clearer name: this layer holds application use cases. One name per thing your product can do.

### userApplication.listUsers()

The use-case layer. It orchestrates; it does not know SQL, HTTP, or Redis.

### userApplication.createUser()

The use case owns the transaction, the invariants and the event. Those three together are what "create a user" means.

### applyBusinessRules()

Rules the client cannot override: soft-deleted rows are invisible, non-admins never see other tenants. Applied here so every caller gets them.

### eventPublisher.publish()

An interface again. The use case announces a fact; it does not know which broker carries it.

### notificationService.sendWelcomeEmail()

A use case that HTTP never calls. It sits in the same application layer, at the same altitude.

### notificationApplication.sendWelcomeEmail()

Same altitude as userApplication. Which transport woke it up is not visible from in here.

## tx

### transaction()

A boundary, not a database feature. It says: these writes are one business fact, and the fact is not true until all of them are.

### commit()

The single point where the outside world learns that the operation happened.

## worker

### userCreatedWorker()

A second entry point, structurally identical to a controller: decode input, call one use case, acknowledge.

### ack()

Acknowledge only after the work succeeded, or you have built a message shredder.
