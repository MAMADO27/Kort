# Architecture

## Components

```mermaid
flowchart LR
  Web["React app"] -->|"/api (same origin)"| API["Express API"]
  Visitor["Visitor"] -->|"GET /:code"| API
  API -->|"cache, limits, idempotency, denylist"| Redis[("Redis")]
  API -->|"users, links, sessions, API keys"| PG[("PostgreSQL")]
  API -->|"click event"| Queue[["BullMQ queue (in Redis)"]]
  Queue --> Worker["Click worker"]
  Worker -->|"clicks"| PG
```

The API and the click worker are separate processes. PostgreSQL is the source of truth.

## Redirect

```mermaid
sequenceDiagram
  participant V as Visitor
  participant A as API
  participant R as Redis
  participant D as PostgreSQL
  participant W as Worker
  V->>A: GET /:code
  A->>R: rate limit, then cache lookup
  alt cache miss
    A->>D: find link by code or alias
    A->>R: cache the result
  end
  A-)R: queue the click (not awaited)
  A-->>V: 302 Location
  R-->>W: next job
  W->>D: insert click
```

- Unknown codes are cached for 30 seconds.
- A cached link lives about one hour and never past its expiry date.
- Disabled or expired links answer 410.

## Sessions

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as PostgreSQL
  B->>A: POST /api/auth/login
  A->>D: verify password, store refresh token hash
  A-->>B: access token (body) and refresh token (HttpOnly cookie)
  B->>A: request with Authorization: Bearer
  B->>A: POST /api/auth/refresh (cookie)
  A->>D: revoke old token, store new one
  A-->>B: new access token and new cookie
```

Using a revoked refresh token again revokes every token of that session.

## Code layout (backend)

| Folder | Responsibility |
|---|---|
| `routes`, `controllers` | HTTP in and out |
| `middleware` | Auth, limits, validation wiring, idempotency |
| `validation` | Input rules |
| `services` | Business rules |
| `cache` | Redis key names, lifetimes |
| `modules` | Database queries |
| `workers` | Queue consumers |
| `utils`, `errors`, `config` | Helpers, error types, connections |