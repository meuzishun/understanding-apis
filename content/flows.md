<!-- The entry points, in the order their tabs appear. -->

## single

- tab: GET /users/:id
- title: Read one user
- request: GET /users/42

## list

- tab: GET /users?…
- title: Read a collection
- request: GET /users?status=active&sort=-createdAt&limit=20&fields=id,name&include=orders

## create

- tab: POST /users
- title: Create a user
- request: POST /users   {"email":"ada@example.com","name":"Ada"}

## worker

- tab: Queue worker
- title: The other front door
- request: MESSAGE user.created   {"userId":42,"traceId":"c1f9…"}

## cross

- tab: Cross-cutting
- title: Things with no single call site
- request: (no request — these hold for every request)
