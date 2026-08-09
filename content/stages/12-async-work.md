---
slug: async-work
name: Async work
tag: a second front door
focus: worker
---

## Thesis

The use case announces a fact. A worker enters the same application from the other side.

## Prose

Sending a welcome email is not part of creating a user — it must not fail the request, and it must not hold the transaction open while a third party is slow. So the use case publishes an event and returns.

The worker that consumes it is structurally a controller: decode the input, call one use case, acknowledge. It calls into the same application layer, reuses the same repository — cache and all — and reaches the outside world through `EmailProviderAdapter`, which has exactly the shape of the Postgres adapter. Two front doors, one architecture.

## Kept

The controller neither knows nor cares that an email is sent. In production you would publish through an outbox row inside the transaction, so the event cannot outlive a rollback.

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
                    │   └── validateBody()
                    ├── userService.createUser()
                    │   ├── span("service.createUser")
                    │   └── transaction()
                    │       ├── userRepository.create()
                    │       │   └── PostgresUserRepository.create()
                    │       │       └── INSERT user
                    │       ├── profileRepository.create()
                    │       │   └── PostgresProfileRepository.create()
                    │       │       └── INSERT profile
                    │       ├── eventPublisher.publish()
                    │       │   └── messageBroker.publish()
                    │       │       └── Queue: user.created
                    │       └── commit()
                    ├── returnResponse()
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
    ├── notificationService.sendWelcomeEmail()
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

## Code: workers/userCreated.js

```js
// inside the transaction: announce a fact
await eventPublisher.publish('user.created', {
  userId: user.id, traceId: ctx.traceId
});

// a separate process, the same application layer
export async function userCreatedWorker(message) {
  const { userId, traceId } = deserializeMessage(message);
  await withTrace(traceId, () =>
    notificationService.sendWelcomeEmail(userId)
  );
  await message.ack();          // only after it worked
}
```
