---
slug: controller
name: Controller
tag: give it a home
focus: single
---

## Thesis

The route stops being the code. It becomes a dispatch table entry.

## Prose

The cheapest change on this whole list, and the only one that alters nothing about the call structure. The handler moves out of the routing file and gets a surname.

What you buy is a rule you can state in one sentence: *the controller is where HTTP lives.* Above it, transport wiring. Inside it, request and response. That rule is what makes every later extraction obvious — anything in the controller that is not about HTTP is now visibly out of place.

## Kept

The tree shape is identical. A refactor that changes where code lives without changing who calls whom is exactly as valuable — and exactly as risky — as it looks.

## Renames

- getUser() → userController.getUser()

## Tree: single

```
GET /users/:id
└── userController.getUser()
    ├── parseRequest()
    ├── queryDatabase()
    └── returnResponse()
```

## Code: controllers/userController.js

```js
// routes/users.js
app.get('/users/:id', userController.getUser);

// controllers/userController.js
export const userController = {
  async getUser(req, res) {
    const id = Number(req.params.id);
    const { rows } = await db.query(
      'select * from users where id = $1', [id]
    );
    res.json(rows[0]);
  }
};
```
