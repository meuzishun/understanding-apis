/* The fourteen stages. Each one either states its trees outright or
   builds them from the previous stage's trees — the same edit a
   refactor would make. Unlisted flows are inherited untouched. */

import { T, dup, at, into } from '../core/tree.js';

const STAGES = [
{
  name:'One function', tag:'the seed', focus:'single',
  thesis:'The whole API is one function: request in, response out.',
  prose:[
    'Three siblings under one parent means three responsibilities held by one function. Nothing here is wrong. At this size the call tree <em>is</em> the file, and you can hold all of it in your head.',
    'Everything that follows is a response to a specific pressure — a second caller who needs the same query, a rule that must hold everywhere, a database you want to swap. Watch where each new node comes from. None of them are added for their own sake.'
  ],
  kept:'Read the shape, not the labels. Depth will mean "this is the same job, described in more detail". Width will mean "this function coordinates several jobs".',
  code:{label:'routes/users.js',text:
`app.get('/users/:id', async (req, res) => {\n  const id = Number(req.params.id);          // parseRequest\n  const { rows } = await db.query(           // queryDatabase\n    'select * from users where id = $1', [id]\n  );\n  res.json(rows[0]);                         // returnResponse\n});`},
  trees:{ single:
    T('GET /users/:id',
      T('getUser()',
        T('parseRequest()'),
        T('queryDatabase()'),
        T('returnResponse()'))) }
},
{
  name:'Controller', tag:'give it a home', focus:'single',
  renames:{'getUser()':'userController.getUser()'},
  thesis:'The route stops being the code. It becomes a dispatch table entry.',
  prose:[
    'The cheapest change on this whole list, and the only one that alters nothing about the call structure. The handler moves out of the routing file and gets a surname.',
    'What you buy is a rule you can state in one sentence: <em>the controller is where HTTP lives.</em> Above it, transport wiring. Inside it, request and response. That rule is what makes every later extraction obvious — anything in the controller that is not about HTTP is now visibly out of place.'
  ],
  kept:'The tree shape is identical. A refactor that changes where code lives without changing who calls whom is exactly as valuable — and exactly as risky — as it looks.',
  code:{label:'controllers/userController.js',text:
`// routes/users.js\napp.get('/users/:id', userController.getUser);\n\n// controllers/userController.js\nexport const userController = {\n  async getUser(req, res) {\n    const id = Number(req.params.id);\n    const { rows } = await db.query(\n      'select * from users where id = $1', [id]\n    );\n    res.json(rows[0]);\n  }\n};`},
  trees:{ single:
    T('GET /users/:id',
      T('userController.getUser()',
        T('parseRequest()'),
        T('queryDatabase()'),
        T('returnResponse()'))) }
},
{
  name:'Service', tag:'the first re-parenting', focus:'single',
  thesis:'The work stops being HTTP-shaped. queryDatabase() moves underneath a use case.',
  prose:[
    'This is the transformation the whole site is about, and it is easy to mis-draw. <code>userService.getUser()</code> is not a third step between the controller and the database. It is a new parent: the database call went <em>down a level</em>, and the controller no longer talks to the database at all.',
    'The test is a question — who calls <code>queryDatabase()</code>? In stage 1, the controller did. Now the service does. The number of nodes barely changed; the topology changed completely.'
  ],
  kept:'parseRequest() and returnResponse() did not move. HTTP work stayed in the HTTP layer, which is how you know the cut was made in the right place.',
  code:{label:'services/userService.js',text:
`export const userService = {\n  async getUser(id) {                    // no req, no res\n    const { rows } = await db.query(\n      'select * from users where id = $1', [id]\n    );\n    return rows[0];\n  }\n};\n\n// controller shrinks to transport work\nasync getUser(req, res) {\n  const id = Number(req.params.id);\n  const user = await userService.getUser(id);\n  res.json(user);\n}`},
  trees:{ single:
    T('GET /users/:id',
      T('userController.getUser()',
        T('parseRequest()'),
        T('userService.getUser()',
          T('queryDatabase()')),
        T('returnResponse()'))) }
},
{
  name:'Repository', tag:'name the seam', focus:'single',
  thesis:'The service asks for a user by id — not for rows from a table.',
  prose:[
    'Same move as before, one level deeper: <code>queryDatabase()</code> sinks under a repository. Watch that node across stages. It never changes what it does; it just keeps acquiring ancestors.',
    'The service now depends on a sentence — <em>users can be found by id</em> — instead of on SQL. That sentence is a seam. Three stages from now you will slide a cache into it and a Postgres adapter under it without the service noticing either.'
  ],
  kept:'The controller has now been untouched for two consecutive stages, despite the persistence code being rewritten twice. That is the return on drawing boundaries.',
  code:{label:'repositories/userRepository.js',text:
`export const userRepository = {\n  async findById(id) {\n    const { rows } = await db.query(\n      'select * from users where id = $1', [id]\n    );\n    return rows[0] ? toUser(rows[0]) : null;   // rows out, users in\n  }\n};\n\n// service speaks domain language now\nasync getUser(id) {\n  return userRepository.findById(id);\n}`},
  trees:{ single:
    T('GET /users/:id',
      T('userController.getUser()',
        T('parseRequest()'),
        T('userService.getUser()',
          T('userRepository.findById()',
            T('queryDatabase()'))),
        T('returnResponse()'))) }
},
{
  name:'Validation', tag:'growth by depth', focus:'single',
  thesis:'Validation nests under parsing instead of standing beside it.',
  prose:[
    'The obvious drawing puts <code>validateParams()</code> as a new sibling — first parse, then validate. That drawing is wrong, and the reason matters: parsing means <em>produce a value I can trust</em>, and an unchecked value has not been produced yet. Validation is the inside of parsing.',
    'This is the second way an architecture grows. Not a new branch — an existing node acquiring an interior. Every caller of <code>parseRequest()</code> got stricter without a single call site changing.'
  ],
  kept:'Nothing below parseRequest() moved. Depth here is a statement about detail, not about sequence.',
  code:{label:'http/parse.js',text:
`function parseRequest(req) {\n  const params = validateParams(req.params, {\n    id: z.coerce.number().int().positive()\n  });                                    // throws 400 on bad input\n  return { id: params.id, viewer: req.user };\n}\n\n// everything downstream may now assume id is a positive int`},
  trees:{ single:
    T('GET /users/:id',
      T('userController.getUser()',
        T('parseRequest()',
          T('validateParams()')),
        T('userService.getUser()',
          T('userRepository.findById()',
            T('queryDatabase()'))),
        T('returnResponse()'))) }
},
{
  name:'Domain rules', tag:'growth by width', focus:'single',
  thesis:'The service gains a second child, so it becomes an orchestrator: fetch, then decide.',
  prose:[
    'A user exists, but may this caller see it? That is not a database question and not an HTTP question. It is a fact about users, so it lives on the user: <code>user.canBeViewedBy(viewer)</code>.',
    'The rule sits on the entity rather than in the service for one practical reason — when the queue worker fetches a user next stage, it cannot forget to apply a rule that travels with the data. Width under the service means coordination; the two children are genuinely separate responsibilities.'
  ],
  kept:'The repository does not know about visibility, and the controller does not know that a rule was applied. It sees a user or an error.',
  code:{label:'domain/user.js',text:
`class User {\n  canBeViewedBy(viewer) {\n    if (this.id === viewer.id) return true;\n    if (viewer.isAdmin) return true;\n    return this.status === 'active' && this.public;\n  }\n}\n\n// service orchestrates: fetch, then decide\nasync getUser(id, viewer) {\n  const user = await userRepository.findById(id);\n  if (!user) throw new NotFound('user', id);\n  if (!user.canBeViewedBy(viewer)) throw new Forbidden();\n  return user;\n}`},
  trees:{ single:
    T('GET /users/:id',
      T('userController.getUser()',
        T('parseRequest()',
          T('validateParams()')),
        T('userService.getUser()',
          T('userRepository.findById()',
            T('queryDatabase()')),
          T('user.canBeViewedBy(requestingUser)',
            T('domain rules'))),
        T('returnResponse()'))) }
},
{
  name:'Port and adapter', tag:'draw the line', focus:'single',
  thesis:'The repository stops querying and starts delegating. Above the line, an interface; below it, Postgres.',
  prose:[
    '<code>userRepository.findById()</code> is now a name with no body — an interface the application depends on. <code>PostgresUserRepository.findById()</code> is one implementation of it, and the first node in the tree permitted to know the word "Postgres".',
    'You have not made the code do anything new. You have made a specific promise: everything above that line can be understood, tested and reused without a database running. The next two stages spend that promise.'
  ],
  kept:'Four levels of ancestors, none of which changed. The service still calls exactly the same method with exactly the same arguments.',
  code:{label:'infrastructure/PostgresUserRepository.js',text:
`// the port — what the application depends on\n// interface UserRepository { findById(id): Promise<User|null> }\n\nexport class PostgresUserRepository {          // an adapter\n  constructor(db) { this.db = db; }\n  async findById(id) {\n    const { rows } = await this.db.query(\n      'select * from users where id = $1', [id]\n    );\n    return rows[0] ? toUser(rows[0]) : null;\n  }\n}\n\n// wiring, once, at startup\nconst userRepository = new PostgresUserRepository(db);`},
  trees:{ single:
    T('GET /users/:id',
      T('userController.getUser()',
        T('parseRequest()',
          T('validateParams()')),
        T('userService.getUser()',
          T('userRepository.findById()',
            T('PostgresUserRepository.findById()',
              T('queryDatabase()'))),
          T('user.canBeViewedBy(requestingUser)',
            T('domain rules'))),
        T('returnResponse()'))) }
},
{
  name:'Collection queries', tag:'a new branch', focus:'list',
  thesis:'One URL, a whole subtree. Every query parameter lands twice — once as intent, once as SQL.',
  prose:[
    'A second entry point joins the same architecture. Its shape is identical to the first: parse, use case, port, adapter — but the parsing half is now substantial, because a query string is a small language.',
    'Follow <code>include=orders</code> down the left spine. It is read by <code>parseQuery()</code> as a request for a larger representation, bounded by <code>validateQuery()</code>, carried through the service as data, and only at <code>applyIncludes() → joinOrders()</code> does it become a JOIN. <strong>The REST API expresses which representation is wanted; persistence decides how to fetch it.</strong> Nothing in between needed to know.'
  ],
  kept:'Reading one user is untouched — switch tabs and check. New endpoints add branches; they do not perturb existing ones.',
  code:{label:'infrastructure/PostgresUserRepository.js',text:
`async findMany(q) {                    // q is a parsed query, not a string\n  const sql = buildUserQuery(q);\n  return (await this.db.query(sql)).rows.map(toUser);\n}\n\nfunction buildUserQuery(q) {\n  let b = select(q.fields);            // applyProjection\n  b = applyFilters(b, q.filters);      // status=active  -> where\n  b = applySorting(b, q.sort);         // -createdAt     -> order by\n  b = applyPagination(b, q.page);      // limit=20       -> limit\n  b = applyIncludes(b, q.include);     // orders         -> left join\n  return b.toSQL();\n}`},
  trees:{ list:
    T('GET /users',
      T('userController.listUsers()',
        T('parseRequest()',
          T('parseQuery()',
            T('filters'), T('sorting'), T('pagination'), T('fields'), T('includes')),
          T('validateQuery()')),
        T('userService.listUsers()',
          T('applyBusinessRules()'),
          T('userRepository.findMany()',
            T('PostgresUserRepository.findMany()',
              T('buildUserQuery()',
                T('applyFilters()'), T('applySorting()'), T('applyPagination()'),
                T('applyProjection()'),
                T('applyIncludes()', T('joinOrders()'))),
              T('queryDatabase()')))),
        T('returnResponse()'))) }
},
{
  name:'Caching', tag:'cash the promise', focus:'single',
  thesis:'Redis slots in between the port and the adapter. Nothing above the port changes at all.',
  prose:[
    '<code>CachedUserRepository</code> implements the same interface it wraps, so it can stand exactly where the Postgres adapter stood — and hold the Postgres adapter as its miss path. The service\'s call site is byte-for-byte identical.',
    'This is the moment the repository boundary pays for itself. Two stages ago it looked like ceremony; now a whole caching tier, a network dependency and a failure mode arrived without touching a controller, a service, or a domain rule. Note also what the collection flow does: it passes straight through, because a filtered, sorted, paginated query has no obvious key — and a cache you cannot invalidate is a bug with good latency.'
  ],
  kept:'Controller, service and domain are unchanged. The only files edited were the composition root and one new adapter.',
  code:{label:'infrastructure/CachedUserRepository.js',text:
`export class CachedUserRepository {          // same interface it wraps\n  constructor(inner, redis) { this.inner = inner; this.redis = redis; }\n\n  async findById(id) {\n    const hit = await this.redis.get('user:' + id);\n    if (hit) return toUser(JSON.parse(hit));       // cache.get\n    const user = await this.inner.findById(id);    // onCacheMiss\n    if (user) await this.redis.set('user:' + id, JSON.stringify(user), 'EX', 60);\n    return user;\n  }\n\n  findMany(q) { return this.inner.findMany(q); }   // passThrough\n}\n\nconst userRepository = new CachedUserRepository(\n  new PostgresUserRepository(db), redis\n);                                            // wiring — the only line that changed`},
  trees:(p)=>{
    const single = dup(p.single);
    at(single,'userRepository.findById()').children = [
      T('CachedUserRepository.findById()',
        T('cache.get()', T('Redis')),
        T('onCacheMiss()',
          T('PostgresUserRepository.findById()',
            T('queryDatabase()'))))];
    const list = dup(p.list);
    const pg = dup(at(list,'PostgresUserRepository.findMany()'));
    at(list,'userRepository.findMany()').children = [
      T('CachedUserRepository.findMany()', T('passThrough()', pg))];
    return { single, list };
  }
},
{
  name:'Middleware', tag:'grow a hat', focus:'single',
  thesis:'Everything that used to be the root now hangs off next().',
  prose:[
    'Middleware is drawn differently because it <em>is</em> different. It does not implement part of the use case; it runs before and after the router for every route that exists, including the ones you have not written yet.',
    'The whole application therefore moves down and to the right, under <code>next()</code>. Rate limiting above the router is not a stylistic choice — it means a flood is rejected before it can reach a controller, let alone a connection pool.'
  ],
  kept:'Both HTTP flows got the same hat from one registration. Cross-cutting behaviour that you add per-controller is behaviour you will eventually forget to add.',
  code:{label:'app.js',text:
`app.use(requestId());        // mint an id, attach to req\napp.use(authenticate());     // token  -> principal\napp.use(authorize());        // may this principal touch this route\napp.use(rateLimit());        // shed load before it costs anything\napp.use(router);             // ...and only now, your application\n\n// each middleware decides whether to call next()\nfunction requestId() {\n  return (req, res, next) => {\n    req.id = req.get('x-request-id') ?? randomUUID();\n    res.set('x-request-id', req.id);\n    next();\n  };\n}`},
  trees:(p)=>{
    const hat = root => T('HTTP Request',
      T('middleware()',
        T('requestId()'), T('authenticate()'), T('authorize()'), T('rateLimit()'),
        T('next()', T('router()', dup(root)))));
    return { single: hat(p.single), list: hat(p.list) };
  }
},
{
  name:'Observability', tag:'across the grain', focus:'single',
  thesis:'Spans and metrics bracket calls instead of being called. They are drawn dashed because they return nothing.',
  prose:[
    'A span is not a step. <code>span("db.query")</code> does not compute anything for its parent — it wraps a call so you can later ask how long it took and what it was doing. Instrument the seams you already drew: controller, service, cache, database. Not every function.',
    'The request id minted in middleware reappears eleven levels down in a log line inside the repository. That is what cross-cutting means, and it is why observability gets its own root: <code>logging</code>, <code>metrics</code>, <code>tracing</code>, <code>errorHandling</code> and <code>healthChecks</code> have no single call site. They are properties every path must have.'
  ],
  kept:'Not one business function changed signature. If adding a metric means editing a service, the metric is in the wrong place.',
  code:{label:'observability/withSpan.js',text:
`const withSpan = (name, fn) => async (...args) => {\n  const span = tracer.startSpan(name);\n  try { return await fn(...args); }\n  catch (e) { span.recordException(e); throw e; }\n  finally { span.end(); }                     // duration, always\n};\n\n// wrap at the seams, not inside the logic\nrepo.findById = withSpan('db.query', repo.findById);\n\nlogger.info({ requestId: ctx.id, sql, ms });  // structured, joinable`},
  trees:(p)=>{
    const single = dup(p.single), list = dup(p.list);
    const weave = (r, ctl, ctlSpan, svc, svcSpan) => {
      into(at(r,'middleware()'), 1, T('startTrace()'), T('startRequestTimer()'));
      const c = at(r, ctl);
      into(c, 0, T(ctlSpan));
      c.children.push(T('emitResponseMetrics()', T('status code'), T('latency ms'), T('error rate')));
      into(at(r, svc), 0, T(svcSpan));
    };
    weave(single,'userController.getUser()','span("http.getUser")','userService.getUser()','span("service.getUser")');
    weave(list,'userController.listUsers()','span("http.listUsers")','userService.listUsers()','span("service.listUsers")');
    at(single,'cache.get()').children.push(T('span("cache.get")'));
    at(single,'PostgresUserRepository.findById()').children.push(T('span("db.query")'), T('log: {requestId, sql, ms}'));
    at(list,'PostgresUserRepository.findMany()').children.push(T('span("db.query")'));
    const cross = T('Cross-cutting concerns',
      T('logging()', T('structured JSON'), T('request id on every line'), T('no secrets, no PII')),
      T('metrics()', T('http.latency.p99'), T('db.query.latency'), T('cache.hit_ratio'), T('error rate')),
      T('tracing()', T('trace id propagated to worker'), T('span per boundary')),
      T('errorHandling()', T('domain errors → status codes'), T('one shape for every error body')),
      T('healthChecks()', T('/healthz — process alive'), T('/readyz — dependencies reachable')),
      T('alerts()', T('page on user-visible pain')));
    return { single, list, cross };
  }
},
{
  name:'Transactions', tag:'one atomic fact', focus:'create',
  thesis:'The use case owns the transaction, because the transaction is one business operation.',
  prose:[
    'Creating a user writes two tables. Either both writes happen or neither did — a profile with no user is not a smaller success, it is corruption. So the boundary has to sit above both repositories, and the only node above both is the service.',
    'Repositories deliberately do not open transactions; they join the one they are handed. Put the boundary lower and you cannot express "these two writes are one fact". Put it higher — in the controller — and HTTP starts deciding database semantics.'
  ],
  kept:'A new endpoint arrived with middleware, tracing, metrics, validation and a port/adapter split already in place. That is what an architecture is for.',
  code:{label:'services/userService.js',text:
`async createUser(input) {\n  return db.transaction(async (tx) => {          // one boundary\n    const user    = await userRepository.create(input, tx);\n    const profile = await profileRepository.create(user.id, tx);\n    return { user, profile };\n  });                                           // commit, or roll back both\n}\n\n// the repository joins a transaction, it never starts one\nasync create(input, tx) {\n  const { rows } = await (tx ?? this.db).query(\n    'insert into users (email, name) values ($1,$2) returning *',\n    [input.email, input.name]\n  );\n  return toUser(rows[0]);\n}`},
  trees:{ create:
    T('HTTP Request',
      T('middleware()',
        T('requestId()'), T('startTrace()'), T('startRequestTimer()'),
        T('authenticate()'), T('authorize()'), T('rateLimit()'),
        T('next()',
          T('router()',
            T('POST /users',
              T('userController.createUser()',
                T('span("http.createUser")'),
                T('parseRequest()',
                  T('validateBody()')),
                T('userService.createUser()',
                  T('span("service.createUser")'),
                  T('transaction()',
                    T('userRepository.create()',
                      T('PostgresUserRepository.create()',
                        T('INSERT user'))),
                    T('profileRepository.create()',
                      T('PostgresProfileRepository.create()',
                        T('INSERT profile'))),
                    T('commit()'))),
                T('returnResponse()'),
                T('emitResponseMetrics()', T('status code'), T('latency ms'), T('error rate')))))))) }
},
{
  name:'Async work', tag:'a second front door', focus:'worker',
  thesis:'The use case announces a fact. A worker enters the same application from the other side.',
  prose:[
    'Sending a welcome email is not part of creating a user — it must not fail the request, and it must not hold the transaction open while a third party is slow. So the use case publishes an event and returns.',
    'The worker that consumes it is structurally a controller: decode the input, call one use case, acknowledge. It calls into the same application layer, reuses the same repository — cache and all — and reaches the outside world through <code>EmailProviderAdapter</code>, which has exactly the shape of the Postgres adapter. Two front doors, one architecture.'
  ],
  kept:'The controller neither knows nor cares that an email is sent. In production you would publish through an outbox row inside the transaction, so the event cannot outlive a rollback.',
  code:{label:'workers/userCreated.js',text:
`// inside the transaction: announce a fact\nawait eventPublisher.publish('user.created', {\n  userId: user.id, traceId: ctx.traceId\n});\n\n// a separate process, the same application layer\nexport async function userCreatedWorker(message) {\n  const { userId, traceId } = deserializeMessage(message);\n  await withTrace(traceId, () =>\n    notificationService.sendWelcomeEmail(userId)\n  );\n  await message.ack();          // only after it worked\n}`},
  trees:(p)=>{
    const create = dup(p.create);
    const tx = at(create,'transaction()');
    into(tx, tx.children.length - 1,
      T('eventPublisher.publish()',
        T('messageBroker.publish()',
          T('Queue: user.created'))));
    const worker = T('Queue: user.created',
      T('userCreatedWorker()',
        T('deserializeMessage()', T('continueTrace()')),
        T('notificationService.sendWelcomeEmail()',
          T('userRepository.findById()',
            T('CachedUserRepository.findById()',
              T('cache.get()', T('Redis')),
              T('onCacheMiss()',
                T('PostgresUserRepository.findById()',
                  T('queryDatabase()'))))),
          T('EmailProviderAdapter.send()',
            T('External Email API'))),
        T('ack()')));
    return { create, worker };
  }
},
{
  name:'The mature tree', tag:'and stop here', focus:'create',
  renames:{
    'userService.getUser()':'userApplication.getUser()',
    'userService.listUsers()':'userApplication.listUsers()',
    'userService.createUser()':'userApplication.createUser()',
    'notificationService.sendWelcomeEmail()':'notificationApplication.sendWelcomeEmail()',
    'span("service.getUser")':'span("app.getUser")',
    'span("service.listUsers")':'span("app.listUsers")',
    'span("service.createUser")':'span("app.createUser")',
    'validateBody()':'validateSchema()',
    'returnResponse()':'buildResponse()',
    'INSERT user':'postgres.insert(users)',
    'INSERT profile':'postgres.insert(profiles)'
  },
  thesis:'Last additions: an entity that refuses to be invalid, a mapper, a serializer, and one honest rename.',
  prose:[
    'The rename says what the layer had become anyway: it holds application use cases, one per thing your product can do. <code>User.create()</code> moves invariants into the constructor, so an invalid user cannot be built by any caller — including next year\'s. <code>mapToPersistence()</code> and <code>serializeUser()</code> pin down the two translations that were previously implicit: domain to rows, domain to JSON.',
    'Now zoom out. Two entry points, one application layer, ports with adapters beneath them, a transaction that means something, and cross-cutting concerns that touch every path without appearing in any signature. Every node arrived because a specific pressure demanded it, and you can point at which one.',
    'This is the reasonable limit for "a mature REST API". Splitting services, event sourcing, CQRS, a mesh — those are answers to different questions, and adopting them here would not make this tree better. It would make it somebody else\'s tree.'
  ],
  kept:'Look at queryDatabase() in the read flow: same call it made in stage 0, now eight ancestors deep. It never changed. Everything above it changed around it.',
  code:{label:'domain/user.js + infrastructure',text:
`// invariants live in the constructor — no caller can skip them\nclass User {\n  static create({ email, name }) {\n    if (!isEmail(email)) throw new Invalid('email');\n    if (!name?.trim())   throw new Invalid('name');\n    return new User({ email, name, status: 'active' });\n  }\n}\n\n// two translations, made explicit\nmapToPersistence(user)  // domain -> row\nserializeUser(user)     // domain -> public JSON`},
  trees:(p)=>{
    /* built with pre-rename labels — resolveStages applies `renames` afterwards */
    const single = dup(p.single), list = dup(p.list), create = dup(p.create), worker = dup(p.worker);
    [single, list, create].forEach(f => at(f,'returnResponse()').children.push(T('serializeUser()')));
    at(create,'parseRequest()').children = [T('parseBody()', T('validateBody()'))];
    into(at(create,'transaction()'), 0, T('User.create()', T('enforceInvariants()')));
    into(at(create,'PostgresUserRepository.create()'), 0, T('mapToPersistence()'));
    return { single, list, create, worker };
  }
}
];

export { STAGES };
