---
slug: one-function
name: One function
tag: the seed
focus: single
---

## Thesis

The whole API is one function: request in, response out.

## Prose

Three siblings under one parent means three responsibilities held by one function. Nothing here is wrong. At this size the call tree *is* the file, and you can hold all of it in your head.

Everything that follows is a response to a specific pressure — a second caller who needs the same query, a rule that must hold everywhere, a database you want to swap. Watch where each new node comes from. None of them are added for their own sake.

## Kept

Read the shape, not the labels. Depth will mean "this is the same job, described in more detail". Width will mean "this function coordinates several jobs".

## Tree: single

```
GET /users/:id
└── getUser()
    ├── parseRequest()
    ├── queryDatabase()
    └── returnResponse()
```

## Code: routes/users.js

```js
app.get('/users/:id', async (req, res) => {
  const id = Number(req.params.id);          // parseRequest
  const { rows } = await db.query(           // queryDatabase
    'select * from users where id = $1', [id]
  );
  res.json(rows[0]);                         // returnResponse
});
```
