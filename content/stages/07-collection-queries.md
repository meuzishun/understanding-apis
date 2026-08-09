---
slug: collection-queries
name: Collection queries
tag: a new branch
focus: list
---

## Thesis

One URL, a whole subtree. Every query parameter lands twice — once as intent, once as SQL.

## Prose

A second entry point joins the same architecture. Its shape is identical to the first: parse, use case, port, adapter — but the parsing half is now substantial, because a query string is a small language.

Follow `include=orders` down the left spine. It is read by `parseQuery()` as a request for a larger representation, bounded by `validateQuery()`, carried through the service as data, and only at `applyIncludes() → joinOrders()` does it become a JOIN. **The REST API expresses which representation is wanted; persistence decides how to fetch it.** Nothing in between needed to know.

## Kept

Reading one user is untouched — switch tabs and check. New endpoints add branches; they do not perturb existing ones.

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
    │       └── PostgresUserRepository.findMany()
    │           ├── buildUserQuery()
    │           │   ├── applyFilters()
    │           │   ├── applySorting()
    │           │   ├── applyPagination()
    │           │   ├── applyProjection()
    │           │   └── applyIncludes()
    │           │       └── joinOrders()
    │           └── queryDatabase()
    └── returnResponse()
```

## Code: infrastructure/PostgresUserRepository.js

```js
async findMany(q) {                    // q is a parsed query, not a string
  const sql = buildUserQuery(q);
  return (await this.db.query(sql)).rows.map(toUser);
}

function buildUserQuery(q) {
  let b = select(q.fields);            // applyProjection
  b = applyFilters(b, q.filters);      // status=active  -> where
  b = applySorting(b, q.sort);         // -createdAt     -> order by
  b = applyPagination(b, q.page);      // limit=20       -> limit
  b = applyIncludes(b, q.include);     // orders         -> left join
  return b.toSQL();
}
```
